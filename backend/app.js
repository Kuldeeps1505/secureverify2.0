const express = require("express");
const fileUpload = require("express-fileupload");
const crypto = require("crypto");
const { ethers } = require("ethers");
const { ThirdwebStorage } = require("@thirdweb-dev/storage");
const abi = require("./api/CertificateValidator.json");
require("dotenv").config();
const cors = require("cors");

const app = express();
// allow requests from frontend (set FRONTEND_ORIGIN in .env) or allow all
app.use(cors({ origin: process.env.FRONTEND_ORIGIN || "*" }));
app.use(fileUpload());
app.use(express.json());
// simple health check / logger
app.get("/", (req, res) =>
  res.json({ ok: true, message: "Backend running" })
);
app.use((req, res, next) => {
  console.log(new Date().toISOString(), req.method, req.path);
  next();
});

const storage = new ThirdwebStorage({
  secretKey: process.env.THIRDWEB_SECRET_KEY,
});

// Connect to blockchain
const provider = new ethers.JsonRpcProvider(process.env.SEPOLIA_RPC_URL);
const wallet = new ethers.Wallet(process.env.PRIVATE_KEY, provider);
const contract = new ethers.Contract(
  process.env.CONTRACT_ADDRESS,
  abi, // CertificateValidator.json exports the ABI array directly
  wallet
);

// Upload certificate
app.post("/upload", async (req, res) => {
  try {
    if (!req.files || !req.files.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    if (!req.body || !req.body.recipient) {
      return res
        .status(400)
        .json({ error: "recipient (address) required in request body" });
    }

    const recipient = req.body.recipient;
    const file = req.files.file;
    const buffer = file.data;

    const docHash = crypto.createHash("sha256").update(buffer).digest("hex");

    // Upload to IPFS using Thirdweb
    const cid = await storage.upload(file);

    // contract.issueCertificate(recipient, metadataHash)
    // choose metadataHash you want to store (docHash or cid) — here we store docHash
    const tx = await contract.issueCertificate(recipient, docHash);
    const receipt = await tx.wait();

    // Extract certificate ID from the event logs
    let certificateId = null;
    if (receipt.logs && receipt.logs.length > 0) {
      try {
        // Parse the CertificateIssued event
        const event = receipt.logs.find(log => {
          try {
            const parsed = contract.interface.parseLog(log);
            return parsed && parsed.name === 'CertificateIssued';
          } catch {
            return false;
          }
        });
        
        if (event) {
          const parsedEvent = contract.interface.parseLog(event);
          certificateId = parsedEvent.args.id.toString();
        }
      } catch (err) {
        console.error("Error parsing event:", err);
      }
    }

    res.json({
      success: true,
      message: "Certificate uploaded to blockchain",
      certificateId,
      docHash,
      cid,
      txHash: tx.hash,
      receipt,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// Verify certificate by id or hash
app.get("/verify/:identifier", async (req, res) => {
  try {
    const identifier = req.params.identifier;

    // Check if it's a numeric ID or a hash
    const isNumeric = /^\d+$/.test(identifier);

    if (isNumeric) {
      // Verify by numeric ID
      const id = BigInt(identifier);

      const valid = await contract.isValidCertificate(id);
      if (!valid) {
        return res.json({ valid: false, message: "Certificate not found or invalid" });
      }

      // getCertificate(uint256) returns: issuer, recipient, metadataHash, issuedAt, isValid
      const cert = await contract.getCertificate(id);

      res.json({
        valid: true,
        certificateId: identifier,
        issuer: cert[0],
        recipient: cert[1],
        metadataHash: cert[2],
        issuedAt: cert[3].toString ? cert[3].toString() : cert[3],
        isValid: cert[4],
      });
    } else {
      // Verify by document hash - search through certificates using events
      console.log("Searching for hash:", identifier);
      
      try {
        // Query CertificateIssued events from the contract
        const filter = contract.filters.CertificateIssued();
        const events = await contract.queryFilter(filter, 0, 'latest');
        
        console.log(`Found ${events.length} certificate events`);
        
        let found = false;
        let certificateData = null;
        
        // Search through events for matching hash
        for (const event of events) {
          const certId = event.args.id;
          const metadataHash = event.args.metadataHash;
          
          console.log(`Event ID ${certId}: ${metadataHash}`);
          
          if (metadataHash.toLowerCase() === identifier.toLowerCase()) {
            // Found matching hash, get full certificate details
            const cert = await contract.getCertificate(certId);
            
            certificateData = {
              valid: true,
              certificateId: certId.toString(),
              issuer: cert[0],
              recipient: cert[1],
              metadataHash: cert[2],
              issuedAt: cert[3].toString ? cert[3].toString() : cert[3],
              isValid: cert[4],
            };
            found = true;
            console.log("Match found at ID:", certId.toString());
            break;
          }
        }
        
        if (found) {
          res.json(certificateData);
        } else {
          res.json({ 
            valid: false, 
            message: `Certificate not found with this hash. Searched ${events.length} certificates.` 
          });
        }
      } catch (err) {
        console.error("Error querying events:", err);
        // Fallback to sequential search if events don't work
        let found = false;
        let certificateData = null;
        
        for (let i = 1; i <= 50; i++) {
          try {
            const cert = await contract.getCertificate(i);
            console.log(`Certificate ${i} hash:`, cert[2]);
            
            if (cert[2].toLowerCase() === identifier.toLowerCase()) {
              found = true;
              certificateData = {
                valid: true,
                certificateId: i.toString(),
                issuer: cert[0],
                recipient: cert[1],
                metadataHash: cert[2],
                issuedAt: cert[3].toString ? cert[3].toString() : cert[3],
                isValid: cert[4],
              };
              console.log("Match found at ID:", i);
              break;
            }
          } catch (certErr) {
            // Certificate doesn't exist, stop searching
            console.log(`No certificate at ID ${i}`);
            break;
          }
        }
        
        if (found) {
          res.json(certificateData);
        } else {
          res.json({ 
            valid: false, 
            message: "Certificate not found with this hash" 
          });
        }
      }
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

app.listen(3000, () => console.log("Backend running on port 3000"));

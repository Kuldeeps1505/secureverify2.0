import { useState } from "react";
import "./App.css";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:3000";

function App() {
  const [activeTab, setActiveTab] = useState("upload");
  const [file, setFile] = useState(null);
  const [recipient, setRecipient] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const [uploadError, setUploadError] = useState("");

  const [verifyId, setVerifyId] = useState("");
  const [verifyFile, setVerifyFile] = useState(null);
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState(null);
  const [verifyError, setVerifyError] = useState("");

  async function handleUpload(e) {
    e.preventDefault();
    setUploadError("");
    setUploadResult(null);

    if (!file) {
      setUploadError("Please select a file to upload.");
      return;
    }
    if (!recipient) {
      setUploadError("Recipient wallet address is required.");
      return;
    }

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("recipient", recipient);

      const res = await fetch(`${API_BASE}/upload`, {
        method: "POST",
        body: fd,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || JSON.stringify(data));
      }
      setUploadResult(data);
    } catch (err) {
      setUploadError(err.message || String(err));
    } finally {
      setUploading(false);
    }
  }

  async function handleVerify(e) {
    e.preventDefault();
    setVerifyError("");
    setVerifyResult(null);

    if (!verifyId && !verifyFile) {
      setVerifyError("Please enter a certificate ID/hash or upload a file.");
      return;
    }

    setVerifying(true);
    try {
      let identifier = verifyId;

      // If a file is uploaded, calculate its hash
      if (verifyFile) {
        const arrayBuffer = await verifyFile.arrayBuffer();
        const hashBuffer = await crypto.subtle.digest('SHA-256', arrayBuffer);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        identifier = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
      }

      const id = encodeURIComponent(String(identifier));
      const res = await fetch(`${API_BASE}/verify/${id}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || JSON.stringify(data));
      }
      setVerifyResult(data);
    } catch (err) {
      setVerifyError(err.message || String(err));
    } finally {
      setVerifying(false);
    }
  }

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <div className="header-content">
          <div className="logo">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
              <rect width="32" height="32" rx="8" fill="url(#gradient)" />
              <path d="M16 8L22 12V20L16 24L10 20V12L16 8Z" stroke="white" strokeWidth="2" fill="none" />
              <circle cx="16" cy="16" r="3" fill="white" />
              <defs>
                <linearGradient id="gradient" x1="0" y1="0" x2="32" y2="32">
                  <stop offset="0%" stopColor="#3b82f6" />
                  <stop offset="100%" stopColor="#8b5cf6" />
                </linearGradient>
              </defs>
            </svg>
            <span className="logo-text">SecureVerify</span>
          </div>
          <nav className="nav">
            <a href="#features" className="nav-link">Features</a>
            <a href="#about" className="nav-link">About</a>
            <button className="btn-secondary">Connect Wallet</button>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="hero">
        <div className="hero-content">
          <div className="badge">Blockchain Powered</div>
          <h1 className="hero-title">
            Secure Certificate
            <span className="gradient-text"> Verification</span>
          </h1>
          <p className="hero-subtitle">
            Issue and verify certificates on the blockchain with cryptographic proof.
            Immutable, transparent, and tamper-proof authentication.
          </p>
          <div className="hero-stats">
            <div className="stat">
              <div className="stat-value">100%</div>
              <div className="stat-label">Secure</div>
            </div>
            <div className="stat">
              <div className="stat-value">∞</div>
              <div className="stat-label">Immutable</div>
            </div>
            <div className="stat">
              <div className="stat-value">⚡</div>
              <div className="stat-label">Instant</div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="main-content">
        <div className="container">
          {/* Tab Navigation */}
          <div className="tabs">
            <button
              className={`tab ${activeTab === "upload" ? "active" : ""}`}
              onClick={() => setActiveTab("upload")}
            >
              <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
                <path d="M10 3L3 10h4v7h6v-7h4l-7-7z" />
              </svg>
              Upload Certificate
            </button>
            <button
              className={`tab ${activeTab === "verify" ? "active" : ""}`}
              onClick={() => setActiveTab("verify")}
            >
              <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
                <path d="M10 2L3 6v6c0 4.5 3 8 7 8s7-3.5 7-8V6l-7-4zm-1 12l-3-3 1.5-1.5L9 11l4.5-4.5L15 8l-6 6z" />
              </svg>
              Verify Certificate
            </button>
          </div>

          {/* Upload Tab */}
          {activeTab === "upload" && (
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Issue New Certificate</h2>
                <p className="card-description">
                  Upload a certificate file and assign it to a recipient's wallet address
                </p>
              </div>

              <form onSubmit={handleUpload} className="form">
                <div className="form-group">
                  <label className="label">
                    <span>Recipient Wallet Address</span>
                    <span className="required">*</span>
                  </label>
                  <input
                    type="text"
                    className="input"
                    value={recipient}
                    onChange={(e) => setRecipient(e.target.value)}
                    placeholder="0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb"
                  />
                  <span className="input-hint">Enter the Ethereum address of the certificate recipient</span>
                </div>

                <div className="form-group">
                  <label className="label">
                    <span>Certificate File</span>
                    <span className="required">*</span>
                  </label>
                  <div className="file-upload">
                    <input
                      type="file"
                      id="file-input"
                      className="file-input"
                      onChange={(e) => {
                        setFile(e.target.files?.[0] ?? null);
                      }}
                    />
                    <label htmlFor="file-input" className="file-label">
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                        <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      <span>{file ? file.name : "Choose file or drag here"}</span>
                      <span className="file-size">{file ? `${(file.size / 1024).toFixed(2)} KB` : "PDF, PNG, JPG up to 10MB"}</span>
                    </label>
                  </div>
                </div>

                <button type="submit" className="btn-primary" disabled={uploading}>
                  {uploading ? (
                    <>
                      <span className="spinner"></span>
                      Processing...
                    </>
                  ) : (
                    <>
                      <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M10 3L3 10h4v7h6v-7h4l-7-7z" />
                      </svg>
                      Upload & Issue Certificate
                    </>
                  )}
                </button>
              </form>

              {uploadError && (
                <div className="alert alert-error">
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M10 18a8 8 0 100-16 8 8 0 000 16zM9 9V5h2v4H9zm0 4v-2h2v2H9z"/>
                  </svg>
                  {uploadError}
                </div>
              )}

              {uploadResult && (
                <div className="alert alert-success">
                  <div className="alert-header">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                    </svg>
                    <h3>Certificate Issued Successfully!</h3>
                  </div>
                  {uploadResult.certificateId && (
                    <div className="certificate-id-highlight">
                      <span className="certificate-id-label">Certificate ID</span>
                      <span className="certificate-id-value">{uploadResult.certificateId}</span>
                      <button 
                        className="btn-copy"
                        onClick={() => {
                          navigator.clipboard.writeText(uploadResult.certificateId);
                        }}
                      >
                        Copy ID
                      </button>
                    </div>
                  )}
                  <div className="result-grid">
                    <div className="result-item">
                      <span className="result-label">Document Hash</span>
                      <span className="result-value">{uploadResult.docHash}</span>
                    </div>
                    <div className="result-item">
                      <span className="result-label">IPFS CID</span>
                      <span className="result-value">{uploadResult.cid}</span>
                    </div>
                    <div className="result-item">
                      <span className="result-label">Transaction Hash</span>
                      <a 
                        href={`https://sepolia.etherscan.io/tx/${uploadResult.txHash}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="result-link"
                      >
                        {uploadResult.txHash}
                      </a>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Verify Tab */}
          {activeTab === "verify" && (
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Verify Certificate</h2>
                <p className="card-description">
                  Enter a certificate ID to verify its authenticity on the blockchain
                </p>
              </div>

              <form onSubmit={handleVerify} className="form">
                <div className="form-group">
                  <label className="label">
                    <span>Certificate ID or Document Hash</span>
                  </label>
                  <input
                    type="text"
                    className="input"
                    value={verifyId}
                    onChange={(e) => {
                      setVerifyId(e.target.value);
                      if (e.target.value) setVerifyFile(null);
                    }}
                    placeholder="Enter ID (e.g., 1) or hash (e.g., 074b90e3...)"
                    disabled={verifyFile !== null}
                  />
                  <span className="input-hint">Enter the numeric certificate ID or the document hash</span>
                </div>

                <div className="divider">
                  <span>OR</span>
                </div>

                <div className="form-group">
                  <label className="label">
                    <span>Upload Document to Verify</span>
                  </label>
                  <div className="file-upload">
                    <input
                      type="file"
                      id="verify-file-input"
                      className="file-input"
                      onChange={(e) => {
                        const file = e.target.files?.[0] ?? null;
                        setVerifyFile(file);
                        if (file) setVerifyId("");
                      }}
                      disabled={verifyId !== ""}
                    />
                    <label htmlFor="verify-file-input" className="file-label">
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                        <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      <span>{verifyFile ? verifyFile.name : "Choose document to verify"}</span>
                      <span className="file-size">{verifyFile ? `${(verifyFile.size / 1024).toFixed(2)} KB` : "Upload the original certificate file"}</span>
                    </label>
                  </div>
                  {verifyFile && (
                    <button 
                      type="button"
                      className="btn-clear"
                      onClick={() => setVerifyFile(null)}
                    >
                      Clear File
                    </button>
                  )}
                </div>

                <button type="submit" className="btn-primary" disabled={verifying}>
                  {verifying ? (
                    <>
                      <span className="spinner"></span>
                      Verifying...
                    </>
                  ) : (
                    <>
                      <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M10 2L3 6v6c0 4.5 3 8 7 8s7-3.5 7-8V6l-7-4zm-1 12l-3-3 1.5-1.5L9 11l4.5-4.5L15 8l-6 6z" />
                      </svg>
                      Verify Certificate
                    </>
                  )}
                </button>
              </form>

              {verifyError && (
                <div className="alert alert-error">
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M10 18a8 8 0 100-16 8 8 0 000 16zM9 9V5h2v4H9zm0 4v-2h2v2H9z"/>
                  </svg>
                  {verifyError}
                </div>
              )}

              {verifyResult && (
                <div className={`alert ${verifyResult.valid ? "alert-success" : "alert-error"}`}>
                  <div className="alert-header">
                    {verifyResult.valid ? (
                      <>
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                        </svg>
                        <h3>Certificate is Valid ✓</h3>
                      </>
                    ) : (
                      <>
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
                        </svg>
                        <h3>Certificate Not Found</h3>
                      </>
                    )}
                  </div>
                  {verifyResult.valid && (
                    <div className="result-grid">
                      {verifyResult.certificateId && (
                        <div className="result-item">
                          <span className="result-label">Certificate ID</span>
                          <span className="result-value certificate-id-badge">{verifyResult.certificateId}</span>
                        </div>
                      )}
                      <div className="result-item">
                        <span className="result-label">Status</span>
                        <span className="badge-success">
                          {verifyResult.isValid ? "Active" : "Revoked"}
                        </span>
                      </div>
                      <div className="result-item">
                        <span className="result-label">Issuer</span>
                        <span className="result-value">{verifyResult.issuer}</span>
                      </div>
                      <div className="result-item">
                        <span className="result-label">Recipient</span>
                        <span className="result-value">{verifyResult.recipient}</span>
                      </div>
                      <div className="result-item">
                        <span className="result-label">Metadata Hash</span>
                        <span className="result-value">{verifyResult.metadataHash}</span>
                      </div>
                      <div className="result-item">
                        <span className="result-label">Issued At</span>
                        <span className="result-value">
                          {new Date(Number(verifyResult.issuedAt) * 1000).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="footer">
        <div className="footer-content">
          <div className="footer-section">
            <div className="footer-logo">
              <svg width="24" height="24" viewBox="0 0 32 32" fill="none">
                <rect width="32" height="32" rx="8" fill="url(#gradient2)" />
                <path d="M16 8L22 12V20L16 24L10 20V12L16 8Z" stroke="white" strokeWidth="2" fill="none" />
                <circle cx="16" cy="16" r="3" fill="white" />
                <defs>
                  <linearGradient id="gradient2" x1="0" y1="0" x2="32" y2="32">
                    <stop offset="0%" stopColor="#3b82f6" />
                    <stop offset="100%" stopColor="#8b5cf6" />
                  </linearGradient>
                </defs>
              </svg>
              <span>SecureVerify</span>
            </div>
            <p className="footer-description">
              Blockchain-powered certificate verification system built on Ethereum.
            </p>
          </div>
          <div className="footer-links">
            <div className="footer-column">
              <h4>Product</h4>
              <a href="#features">Features</a>
              <a href="#pricing">Pricing</a>
              <a href="#docs">Documentation</a>
            </div>
            <div className="footer-column">
              <h4>Company</h4>
              <a href="#about">About</a>
              <a href="#blog">Blog</a>
              <a href="#contact">Contact</a>
            </div>
            <div className="footer-column">
              <h4>Legal</h4>
              <a href="#privacy">Privacy</a>
              <a href="#terms">Terms</a>
              <a href="#security">Security</a>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <p>© 2025 SecureVerify. All rights reserved.</p>
          <div className="footer-social">
            <a href="#" aria-label="Twitter">𝕏</a>
            <a href="#" aria-label="GitHub">GitHub</a>
            <a href="#" aria-label="Discord">Discord</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;

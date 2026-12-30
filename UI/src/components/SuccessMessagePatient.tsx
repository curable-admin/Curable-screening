import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { copyToClipboard } from '../utils/copyToClipboard';
import './SuccessMessage.css';

const SuccessMessagePatient = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { clickId, hideNextEnrollment } = location.state || {};
  const registrationId = clickId?.registraionId || '';
  const [copied, setCopied] = useState(false);

  const handleCopyId = async () => {
    if (!registrationId) return;
    const ok = await copyToClipboard(String(registrationId));
    setCopied(ok);
    if (ok) {
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="container5">
      <main className="content">
        <div className="success-badge-ring" aria-hidden="true">
          <span className="success-badge-circle">
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none">
              <path
                d="M5 12.5L9.5 17L19 7"
                stroke="currentColor"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        </div>

        <h1>Patient has been Tagged Successfully!</h1>
        <p className="success-subtitle">
          The participant record has been saved and tagged under this outreach clinic.
        </p>

        {registrationId && (
          <div className="success-id-card">
            <div className="success-id-meta">
              <span className="success-id-label">Patient Registration ID</span>
              <span className="success-id-value">{registrationId}</span>
            </div>
            <button
              type="button"
              className={`success-copy-btn ${copied ? 'is-copied' : ''}`}
              onClick={handleCopyId}
              aria-label="Copy Patient Registration ID"
            >
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        )}

        <div className="success-actions">
          {!hideNextEnrollment && (
            <button
              type="button"
              className="primary-button"
              onClick={() => navigate('/NewScreeningEnrollment')}
            >
              Begin Next Enrollment
            </button>
          )}
          <button
            type="button"
            className="secondary-button"
            onClick={() => navigate('/responsive-cancer-institute')}
          >
            Back To Home
          </button>
        </div>
      </main>
    </div>
  );
};

export default SuccessMessagePatient;

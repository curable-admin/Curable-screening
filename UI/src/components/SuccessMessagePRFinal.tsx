import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { copyToClipboard } from '../utils/copyToClipboard';
import './SuccessMessage.css';

const SuccessMessagePRFinal = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { hideNextEnrollment, searchNameFromBox, searchflow } = location.state || {};

  const [registraionId, setRegistraionId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const id = localStorage.getItem('registraionId');
    if (id) {
      setRegistraionId(id);
    }
  }, []);

  const handleCopyId = async () => {
    if (!registraionId) return;
    const ok = await copyToClipboard(String(registraionId));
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

        <h1>Registration has been completed successfully!</h1>
        <p className="success-subtitle">
          All details of the participant have been saved and the participant is ready for screening.
        </p>

        {registraionId && (
          <div className="success-id-card">
            <div className="success-id-meta">
              <span className="success-id-label">Registration ID</span>
              <span className="success-id-value">{registraionId}</span>
            </div>
            <button
              type="button"
              className={`success-copy-btn ${copied ? 'is-copied' : ''}`}
              onClick={handleCopyId}
              aria-label="Copy Registration ID"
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
              onClick={() => {
                if (searchflow) {
                  navigate('/PatientSearchPage', {
                    state: {
                      searchName: searchNameFromBox,
                      searchflow: true,
                      registrationId: registraionId,
                      finalsearch: true,
                    },
                  });
                } else {
                  navigate('/NewScreeningEnrollment');
                }
              }}
            >
              {searchflow ? 'Go to screening' : 'Begin Next Enrollment'}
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

export default SuccessMessagePRFinal;

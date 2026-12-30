import React from 'react';

interface ParticipantBannerProps {
  participant: string | null | undefined;
  registrationId: string | null | undefined;
}

const ParticipantBanner: React.FC<ParticipantBannerProps> = ({
  participant,
  registrationId,
}) => {
  const rawParticipant = (participant || '').trim();
  const slashIndex = rawParticipant.lastIndexOf('/');
  const beforeSlash = slashIndex !== -1 ? rawParticipant.slice(0, slashIndex).trim() : rawParticipant;
  const gender = slashIndex !== -1 ? rawParticipant.slice(slashIndex + 1).trim() : '';

  const tokens = beforeSlash.split(/\s+/).filter(Boolean);
  const possibleAge = tokens.length > 1 && /^\d+$/.test(tokens[tokens.length - 1])
    ? tokens[tokens.length - 1]
    : '';
  const displayName = (possibleAge ? tokens.slice(0, -1).join(' ') : beforeSlash).replace(/,+$/, '').trim();

  const metaParts: string[] = [];
  if (possibleAge) metaParts.push(`${possibleAge} yrs`);
  if (gender) metaParts.push(gender.charAt(0).toUpperCase() + gender.slice(1).toLowerCase());
  const metaText = metaParts.join(' · ');

  return (
    <div className="pb-banner" role="region" aria-label="Participant summary">
      <div className="pb-left">
        <span className="pb-avatar" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="1.9" />
            <path
              d="M4.5 19.5C5.6 15.8 8.5 14 12 14C15.5 14 18.4 15.8 19.5 19.5"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
            />
          </svg>
        </span>
        <div className="pb-info">
          <span className="pb-eyebrow">Participant</span>
          <div className="pb-name-row">
            <span className="pb-name">{displayName || '—'}</span>
            {metaText && <span className="pb-meta-pill">{metaText}</span>}
            {registrationId && (
              <span className="pb-id-inline">{registrationId}</span>
            )}
          </div>
        </div>
      </div>

      {registrationId && (
        <div className="pb-id-chip">
          <span className="pb-id-label">Registration ID</span>
          <span className="pb-id-value">{registrationId}</span>
        </div>
      )}
    </div>
  );
};

export default ParticipantBanner;

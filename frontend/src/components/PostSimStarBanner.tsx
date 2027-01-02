import { useState } from 'react';
import { track } from '@vercel/analytics';
import { Star, X } from 'lucide-react';
import { isStarNudgeDismissed, persistStarNudgeDismissal } from '../utils/starNudge';

interface PostSimStarBannerProps {
  show: boolean;
}

export function PostSimStarBanner({ show }: PostSimStarBannerProps) {
  const [dismissed, setDismissed] = useState<boolean>(() => isStarNudgeDismissed());

  if (!show || dismissed) return null;

  const handleDismiss = () => {
    persistStarNudgeDismissal();
    setDismissed(true);
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="sim-floating-banner sim-floating-banner--top"
      style={{
        display: 'flex',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '10px',
        padding: '7px 14px',
        background: 'linear-gradient(90deg, rgba(15, 23, 42, 0.95), rgba(6, 78, 59, 0.95))',
        border: '1px solid rgba(74, 222, 128, 0.4)',
        color: '#e2e8f0',
        fontSize: '12.5px',
      }}
    >
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#bbf7d0', fontWeight: 600 }}>
        <Star size={13} fill="#facc15" color="#facc15" aria-hidden="true" />
        Running free ngspice in your browser — support NodeSim!
      </span>
      <a
        href="https://github.com/SiD4422/multisimLive"
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => {
          track('GitHub_Star_Nudge_Clicked');
          handleDismiss();
        }}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 5,
          background: '#16a34a',
          color: '#ffffff',
          borderRadius: 6,
          padding: '4px 10px',
          fontSize: '12px',
          fontWeight: 700,
          textDecoration: 'none',
          cursor: 'pointer',
        }}
      >
        Star on GitHub →
      </a>
      <button
        type="button"
        aria-label="Dismiss GitHub star prompt"
        onClick={handleDismiss}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'transparent',
          border: 'none',
          color: '#94a3b8',
          cursor: 'pointer',
          padding: 3,
          borderRadius: 4,
          lineHeight: 1,
        }}
      >
        <X size={14} />
      </button>
    </div>
  );
}

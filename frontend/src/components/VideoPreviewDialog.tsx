import React from 'react';

interface VideoPreviewDialogProps {
  videoSrc: string | null;
  onClose: () => void;
}

/**
 * Memoizes static showcase HTML so opening/closing dialogs never replaces or
 * wipes revealed `.rv.in` classes or active category filter states.
 */
export const StaticHtmlContent = React.memo(function StaticHtmlContent({ html }: { html: string }) {
  return <div dangerouslySetInnerHTML={{ __html: html }} />;
});

export function VideoPreviewDialog({ videoSrc, onClose }: VideoPreviewDialogProps) {
  if (!videoSrc) return null;

  return (
    <dialog
      open
      aria-label="Video player"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        margin: 'auto',
        background: 'rgba(0,0,0,0.9)',
        width: '100vw',
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        border: 'none',
      }}
    >
      <div style={{ position: 'relative', width: '90%', maxWidth: '1200px', aspectRatio: '16/9' }}>
        <button
          type="button"
          onClick={onClose}
          style={{
            position: 'absolute',
            top: '-40px',
            right: 0,
            background: 'none',
            border: 'none',
            color: '#fff',
            fontSize: '18px',
            cursor: 'pointer',
          }}
        >
          Close ✕
        </button>
        <iframe
          title="NodeSim video showcase player"
          src={videoSrc}
          style={{ width: '100%', height: '100%', border: 'none', borderRadius: '8px' }}
          allow="autoplay"
          sandbox="allow-scripts allow-same-origin"
        />
      </div>
    </dialog>
  );
}

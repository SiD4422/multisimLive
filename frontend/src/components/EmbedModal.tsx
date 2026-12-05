import React, { useEffect, useState } from 'react';
import { X, Copy, CheckCircle2, ExternalLink, Eye, EyeOff } from 'lucide-react';

interface EmbedModalProps {
  isOpen: boolean;
  onClose: () => void;
  circuitData: string; // compressed state
}

export function EmbedModal({ isOpen, onClose, circuitData }: EmbedModalProps) {
  const [copied, setCopied] = useState(false);
  const [showLivePreview, setShowLivePreview] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const url = `${window.location.origin}/simulator?embed=true#circuit=${circuitData}`;
  const embedCode = `<iframe src="${url}" width="100%" height="600" frameBorder="0" style="border: 1px solid #e5e7eb; border-radius: 8px;"></iframe>`;

  const handleCopy = () => {
    void navigator.clipboard?.writeText(embedCode).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      style={{ position: 'fixed', inset: 0, zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="embed-modal-title"
        style={{ background: '#fff', borderRadius: 16, width: '100%', maxWidth: 640, maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)' }}
      >
        
        {/* Header */}
        <div style={{ padding: '20px 24px', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f9fafb' }}>
          <h2 id="embed-modal-title" style={{ fontSize: '1.25rem', fontWeight: 700, color: '#111827', margin: 0 }}>Embed Circuit</h2>
          <button type="button" aria-label="Close embed dialog" onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280', padding: 4, borderRadius: 4 }}><X size={20} /></button>
        </div>

        {/* Content */}
        <div style={{ padding: 24 }}>
          <p style={{ color: '#4b5563', fontSize: '0.95rem', marginBottom: 20, lineHeight: 1.5 }}>
            Copy this HTML code to embed your interactive circuit directly into a website, blog post, or learning management system (like Canvas/Blackboard).
          </p>

          <div style={{ position: 'relative' }}>
            <label htmlFor="embed-html-code" style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 6 }}>
              Iframe Embed HTML
            </label>
            <div style={{ position: 'relative' }}>
              <textarea
                id="embed-html-code"
                readOnly
                value={embedCode}
                style={{ width: '100%', height: 100, padding: 16, background: '#1f2937', color: '#e5e7eb', fontFamily: 'monospace', fontSize: '0.85rem', borderRadius: 8, border: '1px solid #374151', resize: 'none', boxSizing: 'border-box' }}
              />
              <button
                type="button"
                onClick={handleCopy}
                style={{ position: 'absolute', top: 12, right: 12, display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', background: copied ? '#10b981' : '#374151', color: '#fff', border: 'none', borderRadius: 6, fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s' }}
              >
                {copied ? <CheckCircle2 size={14} /> : <Copy size={14} />}
                {copied ? 'Copied!' : 'Copy Code'}
              </button>
            </div>
          </div>

          <div style={{ marginTop: 20, padding: 16, background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
              <h4 style={{ fontSize: '0.9rem', fontWeight: 700, color: '#166534', margin: 0 }}>Live Embed Preview</h4>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => setShowLivePreview((prev) => !prev)}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '5px 10px', borderRadius: 6, border: '1px solid #86efac', background: '#ffffff', color: '#15803d', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}
                >
                  {showLivePreview ? <EyeOff size={13} /> : <Eye size={13} />}
                  {showLivePreview ? 'Hide Preview' : 'Preview Here'}
                </button>
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '5px 10px', borderRadius: 6, border: 'none', background: '#16a34a', color: '#ffffff', fontSize: '0.78rem', fontWeight: 700, textDecoration: 'none' }}
                >
                  Open in New Tab <ExternalLink size={12} />
                </a>
              </div>
            </div>
            <p style={{ color: '#15803d', fontSize: '0.85rem', margin: 0 }}>The embedded simulator hides standard navigation and runs client-side inside the host page.</p>
            {showLivePreview && (
              <div style={{ marginTop: 12, borderRadius: 8, overflow: 'hidden', border: '1px solid #cbd5e1', background: '#0f172a' }}>
                <iframe
                  title="Embedded NodeSim preview"
                  src={url}
                  style={{ width: '100%', height: 320, border: 'none', display: 'block' }}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

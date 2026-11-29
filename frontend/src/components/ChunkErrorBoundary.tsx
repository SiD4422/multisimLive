import React from 'react';
import { isChunkLoadError, triggerChunkReload } from '../utils/lazyWithRetry';

interface ChunkErrorBoundaryProps {
  children: React.ReactNode;
  title?: string;
  compact?: boolean;
  onDismiss?: () => void;
}

interface ChunkErrorBoundaryState {
  hasError: boolean;
  isChunkError: boolean;
}

export class ChunkErrorBoundary extends React.Component<
  ChunkErrorBoundaryProps,
  ChunkErrorBoundaryState
> {
  constructor(props: ChunkErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, isChunkError: false };
  }

  static getDerivedStateFromError(error: unknown): ChunkErrorBoundaryState {
    return {
      hasError: true,
      isChunkError: isChunkLoadError(error),
    };
  }

  componentDidCatch(error: unknown) {
    if (isChunkLoadError(error)) {
      triggerChunkReload();
    }
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const { title, compact, onDismiss } = this.props;
    return (
      <div
        role="alert"
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
          padding: compact ? 16 : 28,
          minHeight: compact ? 160 : '40vh',
          textAlign: 'center',
          background: compact ? '#f8fafc' : '#0f172a',
          color: compact ? '#0f172a' : '#f8fafc',
          borderRadius: compact ? 8 : 0,
        }}
      >
        <p style={{ margin: 0, fontWeight: 700, fontSize: compact ? 13 : 16 }}>
          {title || (this.state.isChunkError ? 'A newer version of NodeSim was deployed' : 'Unable to load this panel')}
        </p>
        <p style={{ margin: 0, fontSize: 12, color: compact ? '#475569' : '#94a3b8', maxWidth: 340 }}>
          Reload to sync the latest cached modules and restore your workspace.
        </p>
        <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
          <button
            type="button"
            onClick={() => {
              if (typeof window !== 'undefined') window.location.reload();
            }}
            style={{
              background: '#16a34a',
              color: '#ffffff',
              border: 'none',
              borderRadius: 6,
              padding: '7px 14px',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Reload Page
          </button>
          {onDismiss && (
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, isChunkError: false });
                onDismiss();
              }}
              style={{
                background: 'transparent',
                color: compact ? '#475569' : '#cbd5e1',
                border: '1px solid rgba(148,163,184,0.35)',
                borderRadius: 6,
                padding: '7px 12px',
                fontSize: 12,
                cursor: 'pointer',
              }}
            >
              Close
            </button>
          )}
        </div>
      </div>
    );
  }
}

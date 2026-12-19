import LZString from 'lz-string';
import { EXAMPLES } from '../data/circuitExamples';

export interface CircuitArticlePalette {
  pageText: string;
  heading: string;
  body: string;
  muted: string;
  divider: string;
  codeBg: string;
  codeBorder: string;
  codeText: string;
  tableHeadBg: string;
  tableRowBorder: string;
  pillBg: string;
  pillText: string;
  pillBorder: string;
  ctaBg: string;
  ctaBorder: string;
  ctaHeading: string;
  ctaSub: string;
  inputBg: string;
}

/** Light/dark theme palette matching `<Layout />` for standalone `/circuits/*` guides. */
export function getCircuitArticlePalette(isDark: boolean): CircuitArticlePalette {
  if (isDark) {
    return {
      pageText: '#e2e8f0',
      heading: '#f8fafc',
      body: '#cbd5e1',
      muted: '#94a3b8',
      divider: 'rgba(148,163,184,0.22)',
      codeBg: '#0f172a',
      codeBorder: 'rgba(52,211,153,0.32)',
      codeText: '#a7f3d0',
      tableHeadBg: '#0f172a',
      tableRowBorder: 'rgba(148,163,184,0.2)',
      pillBg: 'rgba(255,255,255,0.06)',
      pillText: '#e2e8f0',
      pillBorder: 'rgba(148,163,184,0.25)',
      ctaBg: 'rgba(16,185,129,0.12)',
      ctaBorder: 'rgba(52,211,153,0.38)',
      ctaHeading: '#4ade80',
      ctaSub: '#cbd5e1',
      inputBg: '#020617',
    };
  }
  return {
    pageText: '#1e293b',
    heading: '#0f172a',
    body: '#334155',
    muted: '#475569',
    divider: '#e2e8f0',
    codeBg: '#f8fafc',
    codeBorder: '#e2e8f0',
    codeText: '#1e293b',
    tableHeadBg: '#f1f5f9',
    tableRowBorder: '#e2e8f0',
    pillBg: '#f1f5f9',
    pillText: '#475569',
    pillBorder: '#e2e8f0',
    ctaBg: 'linear-gradient(135deg, #f0fdf4, #dcfce7)',
    ctaBorder: '#86efac',
    ctaHeading: '#15803d',
    ctaSub: '#4b5563',
    inputBg: '#ffffff',
  };
}

/** Builds a deep-linked `/simulator#circuit=...` URL for a built-in example ID when available. */
export function getCircuitSimulatorHref(exampleId?: string): string {
  if (!exampleId) return '/simulator';
  const example = EXAMPLES.find((ex) => ex.id === exampleId);
  if (!example) return '/simulator';
  return `/simulator#circuit=${LZString.compressToEncodedURIComponent(JSON.stringify(example.data))}`;
}

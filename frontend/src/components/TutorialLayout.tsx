import React from 'react';
import { Link } from 'react-router-dom';
import SEO from './SEO';
import { TutorialDiagram } from './TutorialDiagrams';
import { getTutorialSimulatorHref, type TutorialSlug } from '../data/tutorialSimLinks';
import { useTheme } from '../contexts/useTheme';

function htmlLen(str: string): number {
  return str.replace(/&/g, '&amp;').length;
}

function formatTutorialTitle(raw: string): string {
  let t = raw.trim();
  if (htmlLen(t) <= 68) return t;
  t = t
    .replace(/\s+Simulator\s+Online\s+\|/i, ' Guide |')
    .replace(/\s+Circuit\s+Simulator\s+\|/i, ' Guide |')
    .replace(/\s+Simulator\s+\|/i, ' Guide |')
    .replace(/\s+Circuit\s+Tutorial/i, ' Tutorial')
    .replace(/\s+\|\s+/g, ' — ');
  if (htmlLen(t) <= 68) return t;
  const suffix = ' | NodeSim';
  const rawCore = t.replace(/\s+[|—-]\s+NodeSim$/i, '');
  let shortCore = rawCore.replace(/\s+[—|]\s+.*$/, '');
  if (shortCore.length < 18) {
    shortCore = /tutorial|guide|simulation/i.test(shortCore) ? shortCore.replace(/\bGuide\b/i, 'Circuit Tutorial') : `${shortCore} Circuit Tutorial`;
  } else if (!/tutorial|guide|simulation/i.test(shortCore) && htmlLen(`${shortCore} Tutorial${suffix}`) <= 68) {
    shortCore = `${shortCore} Tutorial`;
  }
  const candidate = `${shortCore}${suffix}`;
  if (htmlLen(candidate) <= 68) return candidate;
  const shortened = shortCore.slice(0, 62 - suffix.length).replace(/\s+\S*$/, '') + suffix;
  return shortened;
}

function formatTutorialDescription(raw: string): string {
  const clean = raw.replace(/\s+/g, ' ').trim();
  if (clean.length <= 158) return clean;
  const slice = clean.slice(0, 154);
  const lastBoundary = Math.max(slice.lastIndexOf('. '), slice.lastIndexOf('; '));
  let cut = lastBoundary >= 115 ? slice.slice(0, lastBoundary) : slice.replace(/\s+\S*$/, '');
  cut = cut.replace(/[\s,;:=+\-*/&(]+$/g, '').replace(/\s+(?:and|or|with|from|using|for|to|of|via|the|a|an|in|on)$/i, '').trim();
  if (cut.length > 143) {
    return cut.endsWith('.') ? cut : `${cut}.`;
  }
  return `${cut} in NodeSim.`;
}

export interface TutorialSection {
  heading: string;
  paragraphs: readonly string[];
  formulaBlock?: string;
  formulaNote?: string;
  bullets?: readonly { lead: string; body: string }[];
}

export interface TutorialComponentRow {
  part: string;
  value: string;
  role: string;
}

export interface TutorialWaveformRow {
  probeNode: string;
  analysis: string;
  expected: string;
  meaning: string;
}

export interface TutorialLinkItem {
  to: string;
  label: string;
}

export interface TutorialPageSpec {
  slug: TutorialSlug;
  title: string;
  description: string;
  h1: string;
  category: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  readTime: string;
  updatedLabel: string;
  leadSummary: string;
  diagramCaption: string;
  keywords: readonly string[];
  sections: readonly TutorialSection[];
  bomRows: readonly TutorialComponentRow[];
  waveformRows: readonly TutorialWaveformRow[];
  troubleshootingTips: readonly { symptom: string; fix: string }[];
  exercises: readonly string[];
  relatedLinks: readonly TutorialLinkItem[];
}

/**
 * Shared responsive light/dark tutorial shell rendering educational SPICE theory,
 * inline vector schematic/waveform diagrams, worked equations, component tables,
 * troubleshooting steps, and a pre-loaded `/simulator#circuit=...` simulation link.
 */
export const TutorialLayout: React.FC<{ spec: TutorialPageSpec }> = ({ spec }) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const simulatorHref = getTutorialSimulatorHref(spec.slug);
  const canonicalUrl = `https://www.nodesimapp.com/tutorials/${spec.slug}`;

  const palette = isDark
    ? {
        heading: '#f8fafc',
        body: '#cbd5e1',
        muted: '#94a3b8',
        border: 'rgba(148,163,184,0.2)',
        cardBg: 'rgba(15,23,42,0.7)',
        formulaBg: '#0b1220',
        formulaBorder: 'rgba(52,211,153,0.35)',
        formulaText: '#a7f3d0',
        ctaBg: 'rgba(16,185,129,0.1)',
        ctaBorder: 'rgba(16,185,129,0.35)',
        ctaTitle: '#4ade80',
        tableHeadBg: '#0f172a',
        tableAltBg: 'rgba(255,255,255,0.03)',
        pillBg: 'rgba(16,185,129,0.14)',
        pillText: '#34d399',
        tipBg: 'rgba(245,158,11,0.08)',
        tipBorder: 'rgba(245,158,11,0.28)',
        tipLead: '#fbbf24',
        linkColor: '#4ade80',
      }
    : {
        heading: '#0f172a',
        body: '#334155',
        muted: '#64748b',
        border: '#e2e8f0',
        cardBg: '#f8fafc',
        formulaBg: '#f8fafc',
        formulaBorder: '#cbd5e1',
        formulaText: '#0f172a',
        ctaBg: 'linear-gradient(135deg, #f0fdf4, #dcfce7)',
        ctaBorder: '#86efac',
        ctaTitle: '#15803d',
        tableHeadBg: '#0f172a',
        tableAltBg: '#f8fafc',
        pillBg: '#dcfce7',
        pillText: '#15803d',
        tipBg: '#fffbeb',
        tipBorder: '#fde68a',
        tipLead: '#b45309',
        linkColor: '#15803d',
      };

  const seoTitle = formatTutorialTitle(spec.title);
  const seoDescription = formatTutorialDescription(spec.description);
  const primarySection = spec.sections[0];
  const formulaNote = spec.sections.find((s) => s.formulaBlock)?.formulaBlock?.split('\n')[0]?.trim();

  const tutorialFaqs = [
    {
      question: `How can I simulate ${spec.h1.split(':')[0]} online for free?`,
      answer: `Click Open Pre-Loaded Circuit on this page to launch the ${spec.h1.split(':')[0]} schematic directly in NodeSim using client-side @o.z/ngspice-wasm—no downloads, signup gates, or component caps.`,
    },
    {
      question: `What are the expected waveforms and equations for ${spec.h1.split(':')[0]}?`,
      answer: `${primarySection?.paragraphs[0] ?? spec.leadSummary}${formulaNote ? ` Key relation: ${formulaNote}.` : ''}`.slice(0, 320),
    },
  ];

  const articleLd = {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: spec.h1,
    description: seoDescription,
    url: canonicalUrl,
    proficiencyLevel: spec.difficulty,
    author: { '@type': 'Organization', name: 'NodeSim', url: 'https://www.nodesimapp.com' },
  };

  return (
    <article
      style={{
        padding: '2.75rem 1.5rem 4.5rem',
        maxWidth: '880px',
        margin: '0 auto',
        color: palette.body,
        lineHeight: 1.78,
        fontFamily: 'Inter, system-ui, sans-serif',
      }}
    >
      <SEO
        title={seoTitle}
        description={seoDescription}
        url={canonicalUrl}
        canonical={canonicalUrl}
        type="article"
        keywords={[...spec.keywords]}
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Tutorials', path: '/tutorials' },
          { name: spec.h1, path: `/tutorials/${spec.slug}` },
        ]}
        faqs={tutorialFaqs}
        schema={articleLd}
      />

      <nav style={{ fontSize: 13, color: palette.muted, marginBottom: '1.25rem' }}>
        <Link to="/" style={{ color: palette.muted, textDecoration: 'none' }}>Home</Link>
        {' › '}
        <Link to="/tutorials" style={{ color: palette.muted, textDecoration: 'none' }}>Tutorials</Link>
        {' › '}
        <span>{spec.h1}</span>
      </nav>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: '0.9rem' }}>
        <span style={{ padding: '4px 10px', borderRadius: 999, fontSize: 12, fontWeight: 700, background: palette.pillBg, color: palette.pillText }}>
          {spec.category}
        </span>
        <span style={{ padding: '4px 10px', borderRadius: 999, fontSize: 12, fontWeight: 600, background: palette.cardBg, border: `1px solid ${palette.border}`, color: palette.muted }}>
          {spec.difficulty}
        </span>
        <span style={{ padding: '4px 10px', borderRadius: 999, fontSize: 12, fontWeight: 600, background: palette.cardBg, border: `1px solid ${palette.border}`, color: palette.muted }}>
          {spec.readTime} · {spec.updatedLabel}
        </span>
      </div>

      <h1 style={{ fontSize: 'clamp(1.85rem, 4vw, 2.5rem)', marginBottom: '1rem', color: '#10b981', fontWeight: 800, lineHeight: 1.2 }}>
        {spec.h1}
      </h1>

      <p style={{ fontSize: '1.08rem', color: palette.body, marginBottom: '1.75rem' }}>
        {spec.leadSummary}
      </p>

      {/* Pre-loaded simulator CTA */}
      <div
        style={{
          background: palette.ctaBg,
          border: `1px solid ${palette.ctaBorder}`,
          borderRadius: 14,
          padding: '20px 24px',
          marginBottom: '2rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <div style={{ fontWeight: 700, fontSize: 17, color: palette.ctaTitle, marginBottom: 4 }}>
            Launch This Pre-Wired Circuit in NodeSim
          </div>
          <div style={{ fontSize: 13.5, color: palette.muted }}>
            Opens directly inside the ngspice WebAssembly workbench with sources and probes attached — zero signup required.
          </div>
        </div>
        <a
          href={simulatorHref}
          style={{
            display: 'inline-block',
            background: '#16a34a',
            color: '#ffffff',
            padding: '11px 22px',
            borderRadius: 10,
            fontWeight: 700,
            fontSize: 14.5,
            textDecoration: 'none',
            whiteSpace: 'nowrap',
          }}
        >
          Simulate Live Circuit →
        </a>
      </div>

      <TutorialDiagram slug={spec.slug} caption={spec.diagramCaption} />

      {spec.sections.map((section) => (
        <section key={section.heading} style={{ marginBottom: '2.25rem' }}>
          <h2
            style={{
              fontSize: '1.45rem',
              color: palette.heading,
              fontWeight: 700,
              borderBottom: `1px solid ${palette.border}`,
              paddingBottom: '0.45rem',
              marginBottom: '1rem',
            }}
          >
            {section.heading}
          </h2>
          {section.paragraphs.map((paragraph, idx) => (
            <p key={idx} style={{ color: palette.body, marginBottom: '0.9rem' }}>
              {paragraph}
            </p>
          ))}
          {section.formulaBlock && (
            <pre
              style={{
                background: palette.formulaBg,
                border: `1px solid ${palette.formulaBorder}`,
                borderRadius: 10,
                padding: '14px 18px',
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                fontSize: 14.5,
                color: palette.formulaText,
                overflowX: 'auto',
                lineHeight: 1.65,
                margin: '1rem 0',
              }}
            >
              {section.formulaBlock}
            </pre>
          )}
          {section.formulaNote && (
            <p style={{ fontSize: 14, color: palette.muted, marginBottom: '1rem' }}>
              {section.formulaNote}
            </p>
          )}
          {section.bullets && (
            <ul style={{ paddingLeft: '1.35rem', color: palette.body, marginTop: '0.5rem' }}>
              {section.bullets.map((bullet, idx) => (
                <li key={idx} style={{ marginBottom: '0.55rem' }}>
                  <strong style={{ color: palette.heading }}>{bullet.lead}</strong>
                  {bullet.body}
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}

      <section style={{ marginBottom: '2.25rem' }}>
        <h2
          style={{
            fontSize: '1.45rem',
            color: palette.heading,
            fontWeight: 700,
            borderBottom: `1px solid ${palette.border}`,
            paddingBottom: '0.45rem',
            marginBottom: '1rem',
          }}
        >
          Reference Component Values & Bill of Materials
        </h2>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead>
              <tr style={{ background: palette.tableHeadBg, color: '#ffffff', textAlign: 'left' }}>
                <th style={{ padding: '0.7rem 0.9rem', border: `1px solid ${palette.border}` }}>Part / Designator</th>
                <th style={{ padding: '0.7rem 0.9rem', border: `1px solid ${palette.border}` }}>Nominal Value</th>
                <th style={{ padding: '0.7rem 0.9rem', border: `1px solid ${palette.border}` }}>Role in Circuit</th>
              </tr>
            </thead>
            <tbody>
              {spec.bomRows.map((row, idx) => (
                <tr key={row.part} style={{ background: idx % 2 === 1 ? palette.tableAltBg : 'transparent' }}>
                  <td style={{ padding: '0.68rem 0.9rem', border: `1px solid ${palette.border}`, fontWeight: 600, color: palette.heading }}>
                    {row.part}
                  </td>
                  <td style={{ padding: '0.68rem 0.9rem', border: `1px solid ${palette.border}`, fontFamily: 'monospace', color: '#10b981' }}>
                    {row.value}
                  </td>
                  <td style={{ padding: '0.68rem 0.9rem', border: `1px solid ${palette.border}`, color: palette.body }}>
                    {row.role}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section style={{ marginBottom: '2.25rem' }}>
        <h2
          style={{
            fontSize: '1.45rem',
            color: palette.heading,
            fontWeight: 700,
            borderBottom: `1px solid ${palette.border}`,
            paddingBottom: '0.45rem',
            marginBottom: '1rem',
          }}
        >
          Expected Waveforms & Simulation Verification
        </h2>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead>
              <tr style={{ background: palette.tableHeadBg, color: '#ffffff', textAlign: 'left' }}>
                <th style={{ padding: '0.7rem 0.9rem', border: `1px solid ${palette.border}` }}>Probe / Node</th>
                <th style={{ padding: '0.7rem 0.9rem', border: `1px solid ${palette.border}` }}>Analysis Type</th>
                <th style={{ padding: '0.7rem 0.9rem', border: `1px solid ${palette.border}` }}>Expected Waveform</th>
                <th style={{ padding: '0.7rem 0.9rem', border: `1px solid ${palette.border}` }}>Engineering Check</th>
              </tr>
            </thead>
            <tbody>
              {spec.waveformRows.map((row, idx) => (
                <tr key={row.probeNode} style={{ background: idx % 2 === 1 ? palette.tableAltBg : 'transparent' }}>
                  <td style={{ padding: '0.68rem 0.9rem', border: `1px solid ${palette.border}`, fontWeight: 600, color: palette.heading }}>
                    {row.probeNode}
                  </td>
                  <td style={{ padding: '0.68rem 0.9rem', border: `1px solid ${palette.border}`, color: palette.muted }}>
                    {row.analysis}
                  </td>
                  <td style={{ padding: '0.68rem 0.9rem', border: `1px solid ${palette.border}`, color: palette.body }}>
                    {row.expected}
                  </td>
                  <td style={{ padding: '0.68rem 0.9rem', border: `1px solid ${palette.border}`, color: palette.body }}>
                    {row.meaning}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section style={{ marginBottom: '2.25rem' }}>
        <h2
          style={{
            fontSize: '1.45rem',
            color: palette.heading,
            fontWeight: 700,
            borderBottom: `1px solid ${palette.border}`,
            paddingBottom: '0.45rem',
            marginBottom: '1rem',
          }}
        >
          Troubleshooting Common SPICE & Bench Mistakes
        </h2>
        <div style={{ display: 'grid', gap: 12 }}>
          {spec.troubleshootingTips.map((tip) => (
            <div
              key={tip.symptom}
              style={{
                background: palette.tipBg,
                border: `1px solid ${palette.tipBorder}`,
                borderRadius: 10,
                padding: '12px 16px',
              }}
            >
              <div style={{ fontWeight: 700, color: palette.tipLead, marginBottom: 4 }}>{tip.symptom}</div>
              <div style={{ fontSize: 14, color: palette.body }}>{tip.fix}</div>
            </div>
          ))}
        </div>
      </section>

      <section style={{ marginBottom: '2.5rem' }}>
        <h2
          style={{
            fontSize: '1.45rem',
            color: palette.heading,
            fontWeight: 700,
            borderBottom: `1px solid ${palette.border}`,
            paddingBottom: '0.45rem',
            marginBottom: '1rem',
          }}
        >
          Hands-On Lab Exercises in NodeSim
        </h2>
        <ol style={{ paddingLeft: '1.35rem', color: palette.body }}>
          {spec.exercises.map((exercise, idx) => (
            <li key={idx} style={{ marginBottom: '0.65rem' }}>
              {exercise}
            </li>
          ))}
        </ol>
      </section>

      <div
        style={{
          padding: '24px',
          borderRadius: 14,
          background: palette.cardBg,
          border: `1px solid ${palette.border}`,
          marginBottom: '2rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <div style={{ fontWeight: 700, fontSize: 16, color: palette.heading }}>Ready to run your own numbers?</div>
          <div style={{ fontSize: 13.5, color: palette.muted }}>Open this schematic live in NodeSim or export an IEEE PDF lab report.</div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <a
            href={simulatorHref}
            style={{
              background: '#16a34a',
              color: '#ffffff',
              padding: '10px 20px',
              borderRadius: 8,
              fontWeight: 700,
              fontSize: 14,
              textDecoration: 'none',
            }}
          >
            Open Pre-Loaded Circuit →
          </a>
          <Link
            to="/tutorials"
            style={{
              border: `1px solid ${palette.border}`,
              color: palette.heading,
              padding: '10px 16px',
              borderRadius: 8,
              fontWeight: 600,
              fontSize: 14,
              textDecoration: 'none',
            }}
          >
            All 21 Tutorials
          </Link>
        </div>
      </div>

      <section style={{ marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: palette.heading, marginBottom: '0.85rem' }}>
          Frequently Asked Questions
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {tutorialFaqs.map((faq, idx) => (
            <details
              key={faq.question}
              open={idx === 0}
              style={{
                background: palette.cardBg,
                border: `1px solid ${palette.border}`,
                borderRadius: 12,
                overflow: 'hidden',
              }}
            >
              <summary style={{ padding: '12px 16px', fontWeight: 700, fontSize: 14.5, cursor: 'pointer', color: palette.heading, listStylePosition: 'inside' }}>
                {faq.question}
              </summary>
              <p style={{ margin: 0, padding: '0 16px 12px', fontSize: 14, lineHeight: 1.6, color: palette.body }}>
                {faq.answer}
              </p>
            </details>
          ))}
        </div>
      </section>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 10,
          padding: '18px 20px',
          background: palette.cardBg,
          border: `1px solid ${palette.border}`,
          borderRadius: 12,
        }}
      >
        <span style={{ color: palette.muted, fontSize: 12, fontWeight: 700, alignSelf: 'center', marginRight: 4 }}>
          Related Guides:
        </span>
        {spec.relatedLinks.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            style={{
              color: palette.linkColor,
              fontSize: 13,
              fontWeight: 600,
              textDecoration: 'none',
              padding: '4px 12px',
              borderRadius: 999,
              border: `1px solid ${palette.border}`,
            }}
          >
            {item.label}
          </Link>
        ))}
      </div>
    </article>
  );
};

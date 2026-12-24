import React from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import SEO from './SEO';

export interface CompareFeatureRow {
  feature: string;
  nodesim: string;
  competitor: string;
  nodesimTone?: 'good' | 'neutral' | 'warn';
  competitorTone?: 'good' | 'neutral' | 'warn';
}

export interface CompareSectionBlock {
  heading: string;
  paragraphs: readonly string[];
  bullets?: readonly { lead: string; body: string }[];
}

export interface CompareFaqItem {
  question: string;
  answer: string;
}

export interface ComparePageSpec {
  competitorName: string;
  slug: string;
  canonicalPath?: string;
  title: string;
  description: string;
  h1: string;
  updatedLabel: string;
  introParagraph: string;
  quickVerdictTitle: string;
  quickVerdictBody: string;
  warningBanner?: { lead: string; body: string };
  keywords: readonly string[];
  rows: readonly CompareFeatureRow[];
  sections: readonly CompareSectionBlock[];
  faqs: readonly CompareFaqItem[];
  ctaText: string;
}

const COMPARE_CROSS_LINKS = [
  { to: '/compare/multisim', label: 'NodeSim vs Multisim' },
  { to: '/compare/ltspice', label: 'NodeSim vs LTspice' },
  { to: '/compare/circuitlab', label: 'NodeSim vs CircuitLab' },
  { to: '/compare/easyeda', label: 'NodeSim vs EasyEDA' },
  { to: '/compare/tinkercad', label: 'NodeSim vs Tinkercad' },
  { to: '/compare/falstad', label: 'NodeSim vs Falstad' },
  { to: '/compare/wokwi', label: 'NodeSim vs Wokwi' },
];

const FEATURED_LAB_LINKS = [
  { to: '/circuits/555-timer-astable', label: '555 Timer Astable' },
  { to: '/circuits/inverting-op-amp', label: 'Inverting Op-Amp' },
  { to: '/circuits/buck-converter', label: 'PWM Buck Converter' },
  { to: '/circuits/rc-low-pass-filter', label: 'RC Low-Pass Filter' },
];

function toneColor(tone?: 'good' | 'neutral' | 'warn'): string {
  if (tone === 'good') return '#4ade80';
  if (tone === 'warn') return '#f87171';
  return '#e2e8f0';
}

/**
 * Shared long-form SEO layout for competitor comparison pages with verified screenshots,
 * structured comparison tables, transparent tradeoffs, and FAQPage JSON-LD markup.
 */
export const CompareLayout: React.FC<{ spec: ComparePageSpec }> = ({ spec }) => {
  const canonicalUrl = `https://www.nodesimapp.com/compare/${spec.canonicalPath ?? spec.slug}`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: spec.faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };

  return (
    <div style={{ background: '#0b0e14', minHeight: '100vh' }}>
      <div style={{ padding: '3rem 2rem', maxWidth: '860px', margin: '0 auto', color: '#e2e8f0', lineHeight: '1.75', fontFamily: 'Inter, system-ui, sans-serif' }}>
      <SEO
        title={spec.title}
        description={spec.description}
        url={canonicalUrl}
        canonical={canonicalUrl}
        keywords={[...spec.keywords]}
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Compare', path: '/compare' },
          { name: `NodeSim vs ${spec.competitorName}`, path: `/compare/${spec.canonicalPath ?? spec.slug}` },
        ]}
      />
      <Helmet>
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      </Helmet>

      <h1 style={{ fontSize: 'clamp(1.9rem, 4vw, 2.55rem)', marginBottom: '0.5rem', color: '#10b981', lineHeight: 1.2 }}>
        {spec.h1}
      </h1>
      <p style={{ fontSize: '0.9rem', color: '#94a3b8', marginBottom: '1.75rem' }}>{spec.updatedLabel}</p>

      <p style={{ fontSize: '1.1rem', marginBottom: '1.75rem', color: '#f1f5f9' }}>{spec.introParagraph}</p>

      {spec.warningBanner && (
        <div style={{ background: 'rgba(234,88,12,0.1)', border: '1px solid rgba(234,88,12,0.35)', borderRadius: 12, padding: '1rem 1.4rem', marginBottom: '1.75rem' }}>
          <strong style={{ color: '#fb923c' }}>{spec.warningBanner.lead}</strong>{' '}
          <span style={{ color: '#fdba74' }}>{spec.warningBanner.body}</span>
        </div>
      )}

      {/* Quick Launch Interactive CTA */}
      <div style={{ background: 'linear-gradient(135deg, rgba(16,185,129,0.12), rgba(15,23,42,0.65))', border: '1px solid rgba(16,185,129,0.3)', borderRadius: '12px', padding: '1.5rem', marginBottom: '2.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
          <div>
            <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#34d399', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Instant In-Browser ngspice Simulation
            </div>
            <h2 style={{ fontSize: '1.25rem', color: '#f8fafc', margin: '4px 0 0', border: 'none' }}>
              {spec.quickVerdictTitle}
            </h2>
          </div>
          <Link
            to="/simulator"
            style={{
              backgroundColor: '#10b981',
              color: '#0f172a',
              padding: '0.75rem 1.5rem',
              borderRadius: '8px',
              fontWeight: 700,
              textDecoration: 'none',
              fontSize: '1rem',
              whiteSpace: 'nowrap',
            }}
          >
            Launch Free Simulator →
          </Link>
        </div>
        <p style={{ fontSize: '0.96rem', color: '#cbd5e1', margin: '0 0 1rem' }}>{spec.quickVerdictBody}</p>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', fontSize: '0.85rem', color: '#94a3b8' }}>
          <span>Try ready-to-run labs:</span>
          {FEATURED_LAB_LINKS.map((lab) => (
            <Link
              key={lab.to}
              to={lab.to}
              style={{ color: '#38bdf8', textDecoration: 'none', background: 'rgba(255,255,255,0.06)', padding: '3px 9px', borderRadius: '4px' }}
            >
              {lab.label}
            </Link>
          ))}
        </div>
      </div>

      {/* Feature Matrix */}
      <h2 style={{ fontSize: '1.5rem', borderBottom: '1px solid rgba(255,255,255,0.12)', paddingBottom: '0.5rem', marginBottom: '1rem' }}>
        Side-by-Side Feature Comparison
      </h2>
      <div style={{ overflowX: 'auto', marginBottom: '2.5rem' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ backgroundColor: '#0f172a', textAlign: 'left', color: '#ffffff' }}>
              <th style={{ padding: '0.75rem', border: '1px solid rgba(255,255,255,0.12)' }}>Capability</th>
              <th style={{ padding: '0.75rem', border: '1px solid rgba(255,255,255,0.12)' }}>NodeSim</th>
              <th style={{ padding: '0.75rem', border: '1px solid rgba(255,255,255,0.12)' }}>{spec.competitorName}</th>
            </tr>
          </thead>
          <tbody>
            {spec.rows.map((row, idx) => (
              <tr key={row.feature} style={{ backgroundColor: idx % 2 === 1 ? 'rgba(255,255,255,0.03)' : 'transparent' }}>
                <td style={{ padding: '0.75rem', border: '1px solid rgba(255,255,255,0.1)', fontWeight: 600 }}>{row.feature}</td>
                <td style={{ padding: '0.75rem', border: '1px solid rgba(255,255,255,0.1)', color: toneColor(row.nodesimTone) }}>{row.nodesim}</td>
                <td style={{ padding: '0.75rem', border: '1px solid rgba(255,255,255,0.1)', color: toneColor(row.competitorTone) }}>{row.competitor}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Product Screenshots Showcase */}
      <section style={{ marginBottom: '2.5rem' }}>
        <h2 style={{ fontSize: '1.5rem', borderBottom: '1px solid rgba(255,255,255,0.12)', paddingBottom: '0.5rem', marginBottom: '1rem' }}>
          Inside the NodeSim Browser Workspace
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
          <figure style={{ margin: 0, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, overflow: 'hidden' }}>
            <img
              src="/docs/step2_canvas.png"
              alt="NodeSim interactive HTML5 schematic canvas editor with wired electronic components"
              width={1024}
              height={1024}
              style={{ width: '100%', height: 'auto', display: 'block' }}
              loading="lazy"
            />
            <figcaption style={{ padding: '0.75rem 1rem', fontSize: '0.86rem', color: '#94a3b8' }}>
              Snap-to-grid schematic capture canvas with orthogonal auto-wiring, 250+ SPICE components, and keyboard shortcuts.
            </figcaption>
          </figure>
          <figure style={{ margin: 0, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, overflow: 'hidden' }}>
            <img
              src="/docs/step4_grapher.png"
              alt="NodeSim ngspice WebAssembly waveform grapher showing real-time simulation traces"
              width={1280}
              height={800}
              style={{ width: '100%', height: 'auto', display: 'block' }}
              loading="lazy"
            />
            <figcaption style={{ padding: '0.75rem 1rem', fontSize: '0.86rem', color: '#94a3b8' }}>
              Multi-probe ngspice waveform grapher supporting Transient oscilloscopes, AC Bode magnitude/phase, DC sweeps, and .step parametric traces.
            </figcaption>
          </figure>
        </div>
      </section>

      {/* Deep-dive sections */}
      {spec.sections.map((section) => (
        <section key={section.heading} style={{ marginBottom: '2.25rem' }}>
          <h2 style={{ fontSize: '1.5rem', borderBottom: '1px solid rgba(255,255,255,0.12)', paddingBottom: '0.5rem', marginBottom: '1rem', color: '#f8fafc' }}>
            {section.heading}
          </h2>
          {section.paragraphs.map((p, idx) => (
            <p key={idx} style={{ marginBottom: '0.95rem', color: '#cbd5e1' }}>
              {p}
            </p>
          ))}
          {section.bullets && section.bullets.length > 0 && (
            <ul style={{ paddingLeft: '1.4rem', display: 'flex', flexDirection: 'column', gap: '0.6rem', marginTop: '0.5rem' }}>
              {section.bullets.map((b) => (
                <li key={b.lead} style={{ color: '#cbd5e1' }}>
                  <strong style={{ color: '#f8fafc' }}>{b.lead}:</strong> {b.body}
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}

      {/* Visible FAQs matching FAQPage JSON-LD */}
      <section style={{ marginBottom: '2.5rem' }}>
        <h2 style={{ fontSize: '1.5rem', borderBottom: '1px solid rgba(255,255,255,0.12)', paddingBottom: '0.5rem', marginBottom: '1.25rem' }}>
          Frequently Asked Questions
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
          {spec.faqs.map((faq) => (
            <div key={faq.question} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 10, padding: '1rem 1.25rem' }}>
              <h3 style={{ margin: '0 0 0.45rem', fontSize: '1.05rem', color: '#f8fafc' }}>{faq.question}</h3>
              <p style={{ margin: 0, color: '#cbd5e1', fontSize: '0.96rem' }}>{faq.answer}</p>
            </div>
          ))}
        </div>
      </section>

      <div style={{ textAlign: 'center', marginTop: '2.5rem', marginBottom: '2.25rem' }}>
        <Link
          to="/simulator"
          style={{
            display: 'inline-block',
            backgroundColor: '#10b981',
            color: '#0f172a',
            padding: '1rem 2.5rem',
            borderRadius: '0.5rem',
            fontWeight: 'bold',
            textDecoration: 'none',
            fontSize: '1.1rem',
          }}
        >
          {spec.ctaText}
        </Link>
        <p style={{ marginTop: '0.75rem', color: '#94a3b8', fontSize: '0.9rem' }}>
          Runs 100% locally in your browser via WebAssembly — zero account walls, zero downloads.
        </p>
      </div>

      {/* Cross-links for SEO & discovery */}
      <div className="tutorial-crosslinks">
        <span style={{ color: '#94a3b8', fontSize: 12, alignSelf: 'center', marginRight: 4 }}>More comparisons:</span>
        {COMPARE_CROSS_LINKS.filter((link) => !link.to.endsWith(`/${spec.canonicalPath ?? spec.slug}`)).map((link) => (
          <Link key={link.to} to={link.to}>
            {link.label}
          </Link>
        ))}
        <span style={{ color: '#94a3b8', fontSize: 12, alignSelf: 'center', marginLeft: 8, marginRight: 4 }}>Proof &amp; Tutorials:</span>
        <Link to="/benchmarks">Verified SPICE Benchmarks</Link>
        <Link to="/tutorials/rc-circuit">RC Circuit</Link>
        <Link to="/tutorials/op-amp">Op-Amp</Link>
        <Link to="/tutorials/555-timer">555 Timer</Link>
        <Link to="/tutorials/buck-converter">Buck Converter</Link>
        <span style={{ color: '#94a3b8', fontSize: 12, alignSelf: 'center', marginLeft: 8, marginRight: 4 }}>Circuits:</span>
        <Link to="/circuits">All Templates</Link>
        <Link to="/circuits/rc-low-pass-filter">RC Low-Pass</Link>
        <Link to="/circuits/inverting-op-amp">Inverting Op-Amp</Link>
        <Link to="/circuits/555-timer-astable">555 Astable</Link>
        <Link to="/circuits/common-emitter-amplifier">Common-Emitter Amp</Link>
        <Link to="/circuits/buck-converter">Buck Converter</Link>
      </div>
      </div>
    </div>
  );
};

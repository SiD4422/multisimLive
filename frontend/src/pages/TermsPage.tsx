import React from 'react';
import SEO from '../components/SEO';
import { useTheme } from '../contexts/useTheme';

export default function TermsPage() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const C = {
    pageBg: isDark ? '#060a08' : '#ffffff',
    text: isDark ? '#e2e8f0' : '#1e293b',
    heading: isDark ? '#f8fafc' : '#0f172a',
    muted: isDark ? '#94a3b8' : '#64748b',
    link: isDark ? '#4ade80' : '#16a34a',
  };

  return (
    <div style={{ background: C.pageBg, minHeight: '100vh' }}>
      <div style={{ maxWidth: 800, margin: '0 auto', padding: '3rem 2rem', color: C.text, fontFamily: 'Inter, system-ui, sans-serif', lineHeight: 1.7 }}>
        <SEO
          title="Terms of Service — MIT Open Source Circuit Simulator | NodeSim"
          description="Read the NodeSim Terms of Service covering educational SPICE usage, MIT open-source licensing, Community Gallery rules, and AI lab report disclaimers."
          url="https://www.nodesimapp.com/terms"
          canonical="https://www.nodesimapp.com/terms"
          breadcrumbs={[
            { name: 'Home', path: '/' },
            { name: 'Terms of Service', path: '/terms' },
          ]}
        />
        <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '0.5rem', color: C.heading }}>Terms of Service</h1>
        <p style={{ color: C.muted, marginBottom: '2rem' }}>Effective: October 2026</p>

        <section style={{ marginBottom: '2rem' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.75rem', color: C.heading }}>1. Acceptance</h2>
          <p>By using NodeSim (nodesimapp.com), you agree to these terms. If you do not agree, do not use the service.</p>
        </section>

        <section style={{ marginBottom: '2rem' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.75rem', color: C.heading }}>2. Description of Service</h2>
          <p>NodeSim is a free browser-based circuit simulation platform for educational and personal use. The core simulator is free. AI-powered features may have monthly usage limits on the free plan.</p>
        </section>

        <section style={{ marginBottom: '2rem' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.75rem', color: C.heading }}>3. Acceptable Use</h2>
          <ul style={{ paddingLeft: '1.5rem' }}>
            <li>Do not use NodeSim for illegal purposes.</li>
            <li>Do not abuse or scrape AI API endpoints.</li>
            <li>Do not publish harmful or offensive content to the Community Gallery.</li>
            <li>Do not attempt to automate requests to circumvent rate limits.</li>
          </ul>
        </section>

        <section style={{ marginBottom: '2rem' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.75rem', color: C.heading }}>4. AI-Generated Content</h2>
          <p>The AI Lab Report Generator uses Google Gemini to produce educational content. NodeSim does not guarantee accuracy of AI output. Users are responsible for verifying content before academic submission. NodeSim is not liable for academic consequences resulting from AI-generated reports.</p>
        </section>

        <section style={{ marginBottom: '2rem' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.75rem', color: C.heading }}>5. Intellectual Property</h2>
          <p>Circuits you create are your own. By publishing to the Community Gallery, you grant NodeSim a non-exclusive license to display your circuit to other users. NodeSim source code is on GitHub under the MIT License.</p>
        </section>

        <section style={{ marginBottom: '2rem' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.75rem', color: C.heading }}>6. Disclaimer</h2>
          <p>NodeSim is provided &quot;as is&quot; without warranties. Simulation results are for educational use only and should not be used for safety-critical engineering without independent verification.</p>
        </section>

        <section style={{ marginBottom: '2rem' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.75rem', color: C.heading }}>7. Contact</h2>
          <p><a href="mailto:siddharth@nodesimapp.com" style={{ color: C.link }}>siddharth@nodesimapp.com</a></p>
        </section>
      </div>
    </div>
  );
}

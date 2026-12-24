import React from 'react';
import SEO from '../components/SEO';
import { useTheme } from '../contexts/useTheme';

export default function PrivacyPage() {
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
          title="Privacy Policy — Local SPICE Execution & Data Security | NodeSim"
          description="NodeSim runs SPICE simulations locally in your browser with optional Firebase cloud sync, BYOK Gemini keys, clear deletion rights, and zero data sales."
          url="https://www.nodesimapp.com/privacy"
          canonical="https://www.nodesimapp.com/privacy"
          breadcrumbs={[
            { name: 'Home', path: '/' },
            { name: 'Privacy Policy', path: '/privacy' },
          ]}
        />
        <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '0.5rem', color: C.heading }}>Privacy Policy</h1>
        <p style={{ color: C.muted, marginBottom: '2rem' }}>Effective: December 2026</p>

        <section style={{ marginBottom: '2rem' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.75rem', color: C.heading }}>1. What We Collect</h2>
          <ul style={{ paddingLeft: '1.5rem' }}>
            <li><strong>Anonymous analytics &amp; UX diagnostics:</strong> Vercel Analytics records aggregate page views, browser metadata, and anonymized feature counters (for example simulation analysis mode or component count without circuit contents). Microsoft Clarity records pseudonymous interaction heatmaps and session replays (without access to local schematic files unless rendered cleanly in standard DOM views) to help fix UI usability issues.</li>
            <li><strong>Optional Cloud Sign-In &amp; Sync:</strong> You can simulate without any account. If you choose to sign in via Google or GitHub (Firebase Authentication), your Firebase user ID, display name, and saved private cloud circuits (<code>users/&#123;uid&#125;/circuits</code>) are stored in Google Firebase Firestore so you can access them across devices.</li>
            <li><strong>Community Circuits &amp; Short Share Links:</strong> If you explicitly publish a circuit to the Community Gallery or generate a short share URL (<code>/c/&lt;id&gt;</code>), the circuit payload and metadata you submit are stored publicly in Firebase Firestore so the link works across devices.</li>
            <li><strong>Local Storage:</strong> Unsaved circuits stay in your browser&apos;s localStorage. Optional user-supplied Gemini API keys (BYOK) are stored strictly in browser localStorage with a 24-hour expiration and sent only directly from your browser to Google&apos;s API.</li>
            <li><strong>Hosted AI Features &amp; Lab Reports:</strong> When using hosted AI Circuit Tutor or Lab Report generation (without BYOK), your prompt, component list, or circuit netlist summary is forwarded to Google Gemini via our stateless edge proxy (<code>/api/gemini</code>) and is not retained by NodeSim after the response.</li>
          </ul>
        </section>

        <section style={{ marginBottom: '2rem' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.75rem', color: C.heading }}>2. What We Don&apos;t Collect</h2>
          <ul style={{ paddingLeft: '1.5rem' }}>
            <li>We do not require account creation or login for simulation or <code>#circuit=</code> link sharing.</li>
            <li>We do not collect names or emails from guest users unless you sign in voluntarily or submit feedback.</li>
            <li>We do not sell data to third parties or use your circuits for advertising.</li>
          </ul>
        </section>

        <section style={{ marginBottom: '2rem' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.75rem', color: C.heading }}>3. Third-Party Services</h2>
          <ul style={{ paddingLeft: '1.5rem' }}>
            <li><strong>Vercel</strong> — Hosting, edge functions, and aggregate analytics. <a href="https://vercel.com/legal/privacy-policy" target="_blank" rel="noopener noreferrer" style={{ color: C.link }}>Vercel Privacy Policy</a></li>
            <li><strong>Microsoft Clarity</strong> — Pseudonymous interaction heatmaps and UX diagnostics. <a href="https://www.microsoft.com/en-us/privacy/privacystatement" target="_blank" rel="noopener noreferrer" style={{ color: C.link }}>Microsoft Privacy Statement</a></li>
            <li><strong>Google Firebase/Firestore &amp; Auth</strong> — Optional OAuth login, private cloud saves, community gallery, and short share links. <a href="https://firebase.google.com/support/privacy" target="_blank" rel="noopener noreferrer" style={{ color: C.link }}>Firebase Privacy</a></li>
            <li><strong>Google Gemini API</strong> — AI Circuit Tutor and Lab Report generation. <a href="https://ai.google.dev/terms" target="_blank" rel="noopener noreferrer" style={{ color: C.link }}>Google AI Terms</a></li>
          </ul>
        </section>

        <section style={{ marginBottom: '2rem' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.75rem', color: C.heading }}>4. Data Deletion, Security &amp; Contact</h2>
          <p>You can delete any published or cloud-saved circuit directly in the UI, or clear browser local storage at any time. For account/data deletion requests or private security vulnerability disclosures (see <a href="/.well-known/security.txt" style={{ color: C.link }}>security.txt</a>), email <a href="mailto:siddharth@nodesimapp.com" style={{ color: C.link }}>siddharth@nodesimapp.com</a>.</p>
        </section>
      </div>
    </div>
  );
}

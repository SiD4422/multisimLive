import React from 'react';
import type { TutorialSlug } from '../data/tutorialSimLinks';

const SVG_BASE: React.SVGProps<SVGSVGElement> = {
  viewBox: '0 0 640 230',
  width: 640,
  height: 230,
  role: 'img',
  style: {
    width: '100%',
    height: 'auto',
    aspectRatio: '640 / 230',
    display: 'block',
    background: '#08101c',
    borderRadius: 10,
  },
};

function DiagramDefs() {
  return (
    <defs>
      <pattern id="tut-grid" width="20" height="20" patternUnits="userSpaceOnUse">
        <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(148,163,184,0.12)" strokeWidth="0.8" />
      </pattern>
    </defs>
  );
}

/**
 * Renders an inline vector schematic + characteristic waveform diagram tailored to
 * each tutorial topic so SSR pages carry rich educational visuals cleanly.
 */
export const TutorialDiagram: React.FC<{ slug: TutorialSlug; caption: string }> = ({ slug, caption }) => {
  const renderScene = () => {
    switch (slug) {
      case 'rc-circuit':
      case 'active-filter':
        return (
          <>
            <text x="24" y="28" fill="#4ade80" fontSize="13" fontWeight="700">RC Low-Pass Step & Frequency Topology</text>
            <circle cx="80" cy="115" r="22" fill="none" stroke="#60a5fa" strokeWidth="2.2" />
            <text x="66" y="120" fill="#93c5fd" fontSize="12" fontWeight="700">Vin</text>
            <line x1="80" y1="93" x2="80" y2="65" stroke="#94a3b8" strokeWidth="2" />
            <line x1="80" y1="65" x2="155" y2="65" stroke="#94a3b8" strokeWidth="2" />
            <rect x="155" y="53" width="66" height="24" rx="4" fill="#1e293b" stroke="#4ade80" strokeWidth="2.2" />
            <text x="179" y="69" fill="#f8fafc" fontSize="12" fontWeight="700">R</text>
            <line x1="221" y1="65" x2="295" y2="65" stroke="#94a3b8" strokeWidth="2" />
            <circle cx="295" cy="65" r="4.5" fill="#4ade80" />
            <text x="306" y="61" fill="#4ade80" fontSize="12" fontWeight="700">Vout</text>
            <line x1="295" y1="65" x2="295" y2="108" stroke="#94a3b8" strokeWidth="2" />
            <line x1="274" y1="108" x2="316" y2="108" stroke="#fbbf24" strokeWidth="3" />
            <line x1="274" y1="120" x2="316" y2="120" stroke="#fbbf24" strokeWidth="3" />
            <text x="323" y="118" fill="#fcd34d" fontSize="12" fontWeight="700">C</text>
            <line x1="295" y1="120" x2="295" y2="175" stroke="#94a3b8" strokeWidth="2" />
            <line x1="80" y1="137" x2="80" y2="175" stroke="#94a3b8" strokeWidth="2" />
            <line x1="80" y1="175" x2="295" y2="175" stroke="#94a3b8" strokeWidth="2" />
            <line x1="178" y1="175" x2="178" y2="195" stroke="#94a3b8" strokeWidth="2" />
            <line x1="163" y1="195" x2="193" y2="195" stroke="#94a3b8" strokeWidth="2.2" />
            <line x1="169" y1="201" x2="187" y2="201" stroke="#94a3b8" strokeWidth="2" />
            {/* Right waveform plot */}
            <rect x="375" y="36" width="235" height="162" rx="8" fill="#0f172a" stroke="rgba(148,163,184,0.28)" />
            <line x1="400" y1="170" x2="590" y2="170" stroke="#475569" strokeWidth="1.5" />
            <line x1="400" y1="54" x2="400" y2="170" stroke="#475569" strokeWidth="1.5" />
            <path d="M 400 72 L 585 72" stroke="#60a5fa" strokeDasharray="5 4" strokeWidth="1.6" />
            <path d="M 400 170 Q 435 88 585 74" fill="none" stroke="#4ade80" strokeWidth="2.8" />
            <circle cx="442" cy="108" r="4" fill="#fbbf24" />
            <text x="448" y="106" fill="#fcd34d" fontSize="11">τ = RC (63.2%)</text>
            <text x="408" y="187" fill="#94a3b8" fontSize="11">t / f → fc = 1 / (2πRC)</text>
          </>
        );
      case 'voltage-divider':
      case 'wheatstone-bridge':
        return (
          <>
            <text x="24" y="28" fill="#4ade80" fontSize="13" fontWeight="700">Resistive Divider & Bridge Ratio Geometry</text>
            <circle cx="95" cy="115" r="22" fill="none" stroke="#60a5fa" strokeWidth="2.2" />
            <text x="82" y="120" fill="#93c5fd" fontSize="12" fontWeight="700">Vin</text>
            <line x1="95" y1="93" x2="95" y2="48" stroke="#94a3b8" strokeWidth="2" />
            <line x1="95" y1="48" x2="230" y2="48" stroke="#94a3b8" strokeWidth="2" />
            <line x1="230" y1="48" x2="230" y2="66" stroke="#94a3b8" strokeWidth="2" />
            <rect x="216" y="66" width="28" height="44" rx="4" fill="#1e293b" stroke="#4ade80" strokeWidth="2" />
            <text x="252" y="92" fill="#e2e8f0" fontSize="12" fontWeight="700">R1</text>
            <line x1="230" y1="110" x2="230" y2="132" stroke="#94a3b8" strokeWidth="2" />
            <circle cx="230" cy="121" r="4.5" fill="#fbbf24" />
            <line x1="230" y1="121" x2="298" y2="121" stroke="#fbbf24" strokeWidth="2" />
            <text x="304" y="125" fill="#fcd34d" fontSize="12" fontWeight="700">Vout = Vin·R2/(R1+R2)</text>
            <rect x="216" y="132" width="28" height="44" rx="4" fill="#1e293b" stroke="#60a5fa" strokeWidth="2" />
            <text x="252" y="158" fill="#e2e8f0" fontSize="12" fontWeight="700">R2</text>
            <line x1="95" y1="137" x2="95" y2="195" stroke="#94a3b8" strokeWidth="2" />
            <line x1="230" y1="176" x2="230" y2="195" stroke="#94a3b8" strokeWidth="2" />
            <line x1="95" y1="195" x2="230" y2="195" stroke="#94a3b8" strokeWidth="2" />
            <rect x="440" y="45" width="175" height="145" rx="8" fill="#0f172a" stroke="rgba(148,163,184,0.28)" />
            <text x="456" y="75" fill="#4ade80" fontSize="12" fontWeight="700">Thevenin Equivalent</text>
            <text x="456" y="102" fill="#e2e8f0" fontSize="12" fontFamily="monospace">Vth = Vin · R2/(R1+R2)</text>
            <text x="456" y="128" fill="#93c5fd" fontSize="12" fontFamily="monospace">Rth = R1 || R2</text>
            <text x="456" y="156" fill="#fcd34d" fontSize="11">RL &gt;&gt; 10·Rth avoids sag</text>
          </>
        );
      case 'op-amp':
      case 'inverting-op-amp':
      case 'voltage-follower':
      case 'differential-amplifier':
      case 'schmitt-trigger':
      case 'wien-bridge-oscillator':
        return (
          <>
            <text x="24" y="28" fill="#4ade80" fontSize="13" fontWeight="700">Operational Amplifier Feedback & Transfer Curve</text>
            <polygon points="180,68 180,162 282,115" fill="#1e293b" stroke="#4ade80" strokeWidth="2.4" />
            <text x="192" y="96" fill="#f87171" fontSize="14" fontWeight="700">−</text>
            <text x="192" y="140" fill="#60a5fa" fontSize="14" fontWeight="700">+</text>
            <line x1="75" y1="92" x2="105" y2="92" stroke="#94a3b8" strokeWidth="2" />
            <rect x="105" y="81" width="46" height="22" rx="3" fill="#1e293b" stroke="#60a5fa" strokeWidth="1.8" />
            <text x="119" y="96" fill="#e2e8f0" fontSize="11">Rin</text>
            <line x1="151" y1="92" x2="180" y2="92" stroke="#94a3b8" strokeWidth="2" />
            <line x1="164" y1="92" x2="164" y2="48" stroke="#94a3b8" strokeWidth="2" />
            <rect x="196" y="36" width="54" height="22" rx="3" fill="#1e293b" stroke="#fbbf24" strokeWidth="1.8" />
            <text x="215" y="51" fill="#fcd34d" fontSize="11">Rf</text>
            <line x1="164" y1="48" x2="196" y2="48" stroke="#94a3b8" strokeWidth="2" />
            <line x1="250" y1="48" x2="305" y2="48" stroke="#94a3b8" strokeWidth="2" />
            <line x1="305" y1="48" x2="305" y2="115" stroke="#94a3b8" strokeWidth="2" />
            <line x1="282" y1="115" x2="335" y2="115" stroke="#4ade80" strokeWidth="2.2" />
            <text x="340" y="119" fill="#4ade80" fontSize="12" fontWeight="700">Vout</text>
            <line x1="145" y1="136" x2="180" y2="136" stroke="#94a3b8" strokeWidth="2" />
            <line x1="145" y1="136" x2="145" y2="184" stroke="#94a3b8" strokeWidth="2" />
            <line x1="130" y1="184" x2="160" y2="184" stroke="#94a3b8" strokeWidth="2.2" />
            <text x="52" y="96" fill="#93c5fd" fontSize="12">Vin</text>
            {/* Transfer / oscillation plot */}
            <rect x="395" y="36" width="220" height="162" rx="8" fill="#0f172a" stroke="rgba(148,163,184,0.28)" />
            <line x1="415" y1="117" x2="600" y2="117" stroke="#475569" strokeWidth="1.4" />
            <path d="M 415 117 C 440 54, 465 54, 490 117 S 540 180, 565 117 T 598 92" fill="none" stroke="#60a5fa" strokeWidth="2" strokeDasharray="4 4" />
            <path d="M 415 117 C 440 186, 465 186, 490 117 S 540 48, 565 117 T 598 142" fill="none" stroke="#4ade80" strokeWidth="2.6" />
            <text x="415" y="187" fill="#94a3b8" fontSize="11">Linear feedback vs rail / hysteresis bounds</text>
          </>
        );
      case 'buck-converter':
      case 'power-supply':
      case 'diode-rectifier':
      case 'pwm-circuit':
      case '555-timer':
        return (
          <>
            <text x="24" y="28" fill="#4ade80" fontSize="13" fontWeight="700">Switching / Rectifying Power Stage & Output Waveform</text>
            <rect x="52" y="88" width="52" height="44" rx="6" fill="#1e293b" stroke="#60a5fa" strokeWidth="2" />
            <text x="66" y="114" fill="#93c5fd" fontSize="12" fontWeight="700">Vin</text>
            <line x1="104" y1="102" x2="155" y2="102" stroke="#94a3b8" strokeWidth="2" />
            <rect x="155" y="86" width="56" height="32" rx="4" fill="#1e293b" stroke="#fbbf24" strokeWidth="2" />
            <text x="166" y="106" fill="#fcd34d" fontSize="11" fontWeight="700">SW/Q1</text>
            <line x1="211" y1="102" x2="262" y2="102" stroke="#94a3b8" strokeWidth="2" />
            <path d="M 262 102 C 269 85, 278 85, 285 102 C 292 85, 301 85, 308 102 C 315 85, 324 85, 331 102" fill="none" stroke="#4ade80" strokeWidth="2.5" />
            <text x="282" y="80" fill="#4ade80" fontSize="11" fontWeight="700">L / Filter</text>
            <line x1="331" y1="102" x2="365" y2="102" stroke="#94a3b8" strokeWidth="2" />
            <line x1="236" y1="102" x2="236" y2="176" stroke="#94a3b8" strokeWidth="2" />
            <polygon points="223,148 249,148 236,125" fill="#1e293b" stroke="#f87171" strokeWidth="2" />
            <line x1="223" y1="125" x2="249" y2="125" stroke="#f87171" strokeWidth="2.2" />
            <text x="198" y="150" fill="#fca5a5" fontSize="11">Diode</text>
            <line x1="355" y1="102" x2="355" y2="176" stroke="#94a3b8" strokeWidth="2" />
            <rect x="342" y="128" width="26" height="24" fill="#0f172a" stroke="#60a5fa" strokeWidth="2" />
            <text x="330" y="145" fill="#93c5fd" fontSize="11">C</text>
            <line x1="78" y1="132" x2="78" y2="176" stroke="#94a3b8" strokeWidth="2" />
            <line x1="78" y1="176" x2="355" y2="176" stroke="#94a3b8" strokeWidth="2" />
            {/* PWM + Filtered ripple */}
            <rect x="400" y="36" width="215" height="162" rx="8" fill="#0f172a" stroke="rgba(148,163,184,0.28)" />
            <path d="M 418 110 L 418 64 L 455 64 L 455 110 L 495 110 L 495 64 L 532 64 L 532 110 L 572 110 L 572 64 L 598 64" fill="none" stroke="#60a5fa" strokeWidth="2" />
            <path d="M 418 148 L 455 138 L 495 148 L 532 138 L 572 148 L 598 140" fill="none" stroke="#4ade80" strokeWidth="2.6" />
            <text x="418" y="185" fill="#94a3b8" fontSize="11">PWM Switch Node + Filtered Output</text>
          </>
        );
      default:
        return (
          <>
            <text x="24" y="28" fill="#4ade80" fontSize="13" fontWeight="700">Active Semiconductor / Resonant Circuit Block & Response</text>
            <rect x="55" y="72" width="110" height="82" rx="8" fill="#1e293b" stroke="#60a5fa" strokeWidth="2" />
            <text x="78" y="110" fill="#93c5fd" fontSize="12" fontWeight="700">Excitation</text>
            <text x="74" y="128" fill="#cbd5e1" fontSize="11">Vin / Bias</text>
            <line x1="165" y1="113" x2="215" y2="113" stroke="#94a3b8" strokeWidth="2.2" />
            <rect x="215" y="64" width="135" height="98" rx="8" fill="#1e293b" stroke="#4ade80" strokeWidth="2.4" />
            <text x="234" y="106" fill="#4ade80" fontSize="12" fontWeight="700">Active Stage</text>
            <text x="230" y="125" fill="#cbd5e1" fontSize="11">ngspice MNA</text>
            <line x1="350" y1="113" x2="395" y2="113" stroke="#4ade80" strokeWidth="2.2" />
            {/* Oscilloscope pane */}
            <rect x="395" y="38" width="220" height="160" rx="8" fill="#0f172a" stroke="rgba(148,163,184,0.28)" />
            <line x1="415" y1="118" x2="598" y2="118" stroke="#475569" strokeWidth="1.4" />
            <path d="M 415 118 Q 445 55 475 118 T 535 118 T 595 118" fill="none" stroke="#4ade80" strokeWidth="2.6" />
            <path d="M 415 118 Q 445 148 475 118 T 535 118 T 595 118" fill="none" stroke="#fbbf24" strokeWidth="1.8" strokeDasharray="4 4" />
            <text x="415" y="185" fill="#94a3b8" fontSize="11">Input vs Output SPICE Probe Trace</text>
          </>
        );
    }
  };

  return (
    <figure style={{ margin: '0 0 2rem' }}>
      <div
        style={{
          padding: 12,
          borderRadius: 14,
          background: '#0b1220',
          border: '1px solid rgba(56,189,248,0.22)',
          overflow: 'hidden',
        }}
      >
        <svg {...SVG_BASE} aria-label={caption}>
          <DiagramDefs />
          <rect width="640" height="230" fill="url(#tut-grid)" />
          {renderScene()}
        </svg>
      </div>
      <figcaption style={{ marginTop: 8, fontSize: 13, color: '#64748b', textAlign: 'center' }}>
        {caption}
      </figcaption>
    </figure>
  );
};

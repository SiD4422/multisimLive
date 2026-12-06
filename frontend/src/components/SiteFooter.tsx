import React from 'react';
import { Link } from 'react-router-dom';

const FOOTER_SECTIONS = [
  {
    heading: 'Simulator & Platform',
    links: [
      { to: '/simulator', label: 'Launch Simulator' },
      { to: '/features', label: 'Features' },
      { to: '/benchmarks', label: 'SPICE Benchmarks' },
      { to: '/components', label: '277+ SPICE Models' },
      { to: '/circuits', label: 'Circuit Templates' },
      { to: '/showcase', label: 'Video Showcase' },
      { to: '/procedure', label: 'How to Use' },
      { to: '/resources', label: 'Resources & Docs' },
      { to: '/about', label: 'About NodeSim' },
    ],
  },
  {
    heading: 'Free Calculators',
    links: [
      { to: '/tools', label: 'All Calculators' },
      { to: '/tools/ohms-law', label: "Ohm's Law Calculator" },
      { to: '/tools/voltage-divider', label: 'Voltage Divider Calc' },
      { to: '/tools/rc-calculator', label: 'RC Cutoff Calculator' },
      { to: '/tools/555-timer', label: '555 Timer Calculator' },
      { to: '/tools/resistor-color-code', label: 'Resistor Color Code' },
    ],
  },
  {
    heading: 'Compare Simulators',
    links: [
      { to: '/compare', label: 'All Comparisons' },
      { to: '/compare/multisim', label: 'vs NI Multisim Live' },
      { to: '/compare/ltspice', label: 'vs LTspice Online' },
      { to: '/compare/falstad', label: 'vs Falstad' },
      { to: '/compare/circuitlab', label: 'vs CircuitLab' },
      { to: '/compare/easyeda', label: 'vs EasyEDA' },
      { to: '/compare/tinkercad', label: 'vs Tinkercad' },
      { to: '/compare/wokwi', label: 'vs Wokwi' },
    ],
  },
  {
    heading: 'Educators & Lab Sheets',
    links: [
      { to: '/educators', label: 'Educators Hub' },
      { to: '/educators/worksheets/rc-circuit-analysis', label: 'RC Circuit Lab Sheet' },
      { to: '/educators/worksheets/op-amp-configurations', label: 'Op-Amp Lab Sheet' },
      { to: '/educators/worksheets/bjt-amplifier', label: 'BJT Amplifier Lab Sheet' },
      { to: '/educators/worksheets/rectifier-and-filter', label: 'Rectifier & Filter Sheet' },
    ],
  },
] as const;

const TUTORIAL_FOOTER_LINKS = [
  { to: '/tutorials', label: 'All 21 Tutorials' },
  { to: '/tutorials/rc-circuit', label: 'RC Circuit' },
  { to: '/tutorials/555-timer', label: '555 Timer' },
  { to: '/tutorials/transistor-amplifier', label: 'Transistor Amplifier' },
  { to: '/tutorials/op-amp', label: 'Op-Amp Basics' },
  { to: '/tutorials/diode-rectifier', label: 'Diode Rectifier' },
  { to: '/tutorials/rlc-circuit', label: 'RLC Resonance' },
  { to: '/tutorials/mosfet-switch', label: 'MOSFET Switch' },
  { to: '/tutorials/power-supply', label: 'Power Supply' },
  { to: '/tutorials/differential-amplifier', label: 'Differential Amplifier' },
  { to: '/tutorials/voltage-follower', label: 'Voltage Follower' },
  { to: '/tutorials/colpitts-oscillator', label: 'Colpitts Oscillator' },
  { to: '/tutorials/wheatstone-bridge', label: 'Wheatstone Bridge' },
  { to: '/tutorials/active-filter', label: 'Active Filter' },
  { to: '/tutorials/pwm-circuit', label: 'PWM Circuit' },
  { to: '/tutorials/logic-gates', label: 'Logic Gates' },
  { to: '/tutorials/darlington-pair', label: 'Darlington Pair' },
  { to: '/tutorials/voltage-divider', label: 'Voltage Divider' },
  { to: '/tutorials/inverting-op-amp', label: 'Inverting Op-Amp' },
  { to: '/tutorials/buck-converter', label: 'Buck Converter' },
  { to: '/tutorials/schmitt-trigger', label: 'Schmitt Trigger' },
  { to: '/tutorials/wien-bridge-oscillator', label: 'Wien Bridge Oscillator' },
] as const;

export function SiteFooter() {
  return (
    <footer className="msl-site-footer">
      <div className="msl-container">
        <div className="msl-footer-columns">
          {FOOTER_SECTIONS.map((section) => (
            <div key={section.heading} className="msl-footer-col">
              <div className="msl-footer-col-title">{section.heading}</div>
              <ul className="msl-footer-col-list">
                {section.links.map((item) => (
                  <li key={item.to}>
                    <Link to={item.to}>{item.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="msl-footer-tutorials">
          <div className="msl-footer-col-title">SPICE Circuit Tutorials</div>
          <div className="msl-footer-links msl-footer-tutorial-links">
            {TUTORIAL_FOOTER_LINKS.map((item) => (
              <Link key={item.to} to={item.to}>
                {item.label}
              </Link>
            ))}
          </div>
        </div>

        <div className="msl-footer-row msl-footer-bottom">
          <div className="msl-footer-brand">
            <svg viewBox="0 0 34 34" width={20} height={20} aria-hidden="true">
              <defs>
                <linearGradient id="nGradFooter" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#3FCB8C" />
                  <stop offset="1" stopColor="#08794B" />
                </linearGradient>
              </defs>
              <path
                d="M8 27 L8 7 L26 27 L26 7"
                fill="none"
                stroke="url(#nGradFooter)"
                strokeWidth="4.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="8" cy="7" r="2.5" fill="url(#nGradFooter)" />
              <circle cx="8" cy="27" r="2.5" fill="url(#nGradFooter)" />
              <circle cx="26" cy="7" r="2.5" fill="url(#nGradFooter)" />
              <circle cx="26" cy="27" r="2.5" fill="url(#nGradFooter)" />
            </svg>
            NodeSim
          </div>

          <ul className="msl-footer-links">
            <li><Link to="/privacy">Privacy</Link></li>
            <li><Link to="/terms">Terms</Link></li>
            <li>
              <a href="https://github.com/SiD4422/multisimLive" target="_blank" rel="noopener noreferrer">
                GitHub
              </a>
            </li>
            <li>
              <a href="https://www.youtube.com/@NODESIM-simulation" target="_blank" rel="noopener noreferrer">
                YouTube
              </a>
            </li>
          </ul>

          <p>© {new Date().getFullYear()} NodeSim. Open source under the MIT License.</p>
        </div>
      </div>
    </footer>
  );
}

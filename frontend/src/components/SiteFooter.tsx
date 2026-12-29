import React from 'react';
import { Link } from 'react-router-dom';
import footerLinksData from '../data/footerLinks.json';

interface FooterLinkItem {
  to: string;
  label: string;
}

interface FooterSection {
  heading: string;
  links: FooterLinkItem[];
}

const FOOTER_SECTIONS: FooterSection[] = footerLinksData.sections;
const TUTORIAL_FOOTER_LINKS: FooterLinkItem[] = footerLinksData.tutorials;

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
              <a href="https://github.com/SiD4422/multisimLive" target="_blank" rel="noopener noreferrer" aria-label="Star NodeSim on GitHub">
                ★ Star on GitHub
              </a>
            </li>
            <li>
              <a href="https://www.youtube.com/@NODESIM-simulation" target="_blank" rel="noopener noreferrer">
                YouTube
              </a>
            </li>
            <li>
              <a href="https://gatemeld.com" target="_blank" rel="noopener noreferrer">
                GateMeld (Digital Logic)
              </a>
            </li>
          </ul>

          <p>© {new Date().getFullYear()} NodeSim. Open source under the MIT License.</p>
        </div>
      </div>
    </footer>
  );
}

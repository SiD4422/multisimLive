import React, { useState } from 'react';
import SEO from '../components/SEO';
import { Link } from 'react-router-dom';
import { useTheme } from '../contexts/useTheme';
import { isPinoutStubComponent, PINOUT_STUB_CATEGORY, standardICLibrary } from '../data/components';
import type { ComponentDefinition } from '../data/components';

// Static basic components list (from ComponentPalette)
const BASIC_COMPONENTS = [
  { name: 'Resistor', category: 'Passive', description: 'Fixed-value resistor. Limits current flow according to Ohm\'s Law V=IR.' },
  { name: 'Capacitor', category: 'Passive', description: 'Stores electrical charge. Used in filters, timing circuits, and power supply decoupling.' },
  { name: 'Inductor', category: 'Passive', description: 'Stores energy in a magnetic field. Used in filters, oscillators, and power converters.' },
  { name: 'Load', category: 'Passive', description: 'Generic resistive load. Represents any linear resistive element.' },
  { name: 'Diode', category: 'Semiconductors', description: 'One-way valve for current. Used in rectifiers, clamps, and protection circuits.' },
  { name: 'Zener Diode', category: 'Semiconductors', description: 'Regulates voltage at its breakdown point. Used in voltage references and clamps.' },
  { name: 'LED', category: 'Semiconductors', description: 'Light-emitting diode. Emits light proportional to forward current.' },
  { name: 'NPN BJT', category: 'Transistors', description: 'NPN bipolar junction transistor. Used as switch and amplifier.' },
  { name: 'PNP BJT', category: 'Transistors', description: 'PNP bipolar junction transistor. Complementary to NPN for push-pull stages.' },
  { name: 'N-MOSFET', category: 'Transistors', description: 'N-channel MOSFET. High-efficiency power switch and logic driver.' },
  { name: 'P-MOSFET', category: 'Transistors', description: 'P-channel MOSFET. High-side switch in power management circuits.' },
  { name: 'Op-Amp', category: 'Amplifiers', description: 'Operational amplifier (ideal). Used in inverting/non-inverting amplifiers, comparators, and filters.' },
  { name: 'Voltage Source', category: 'Sources', description: 'Ideal DC or AC voltage source. Sets node voltage independent of current.' },
  { name: 'Current Source', category: 'Sources', description: 'Ideal DC or AC current source. Supplies fixed current independent of load voltage.' },
  { name: 'Signal Generator', category: 'Sources', description: 'Generates sine, square, triangle, or PWM waveforms for transient analysis.' },
  { name: 'Ground', category: 'Sources', description: 'Reference node at 0V. All voltages measured relative to ground.' },
  { name: 'VCC Rail', category: 'Sources', description: 'Power supply rail. Shorthand for connecting to a named supply voltage.' },
  { name: 'Transformer', category: 'Magnetics', description: 'Coupled inductors for voltage step-up/step-down and isolation.' },
  { name: 'Switch', category: 'Sources', description: 'Ideal SPST switch. Open or closed for DC/transient analysis.' },
  { name: 'Potentiometer', category: 'Passive', description: 'Variable resistor with wiper. Used for gain control and position sensing.' },
  { name: 'Thermistor', category: 'Sensors', description: 'Temperature-sensitive resistor (NTC/PTC). Used in temperature sensing and inrush limiting.' },
  { name: 'LDR', category: 'Sensors', description: 'Light-dependent resistor. Resistance decreases with increasing illumination.' },
  { name: 'Crystal', category: 'Passive', description: 'Piezoelectric resonator for high-precision frequency reference in oscillators.' },
  { name: 'Fuse', category: 'Protection', description: 'Overcurrent protection device. Opens when current exceeds rated value.' },
];

type ViewMode = 'grid' | 'list';

interface ComponentEntry {
  id?: string;
  name: string;
  category: string;
  description: string;
  isIC: boolean;
  isPinoutStub?: boolean;
  pinCount?: number;
}

const CATEGORY_ORDER = [
  'Passive', 'Semiconductors', 'Transistors', 'Amplifiers', 'Sources',
  'Magnetics', 'Sensors', 'Protection',
  'Logic Gates', 'Integrated Circuits', 'Sources & Switches', 'Passive Components',
  PINOUT_STUB_CATEGORY,
];

function groupByCategory<T extends { category: string }>(items: T[]): Record<string, T[]> {
  return items.reduce<Record<string, T[]>>((acc, item) => {
    const cat = item.category || 'Other';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(item);
    return acc;
  }, {});
}

const ComponentsPage: React.FC = () => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [search, setSearch] = useState('');
  const [view, setView] = useState<ViewMode>('grid');

  const C = {
    bg: isDark ? '#060a08' : '#f8fafc',
    card: isDark ? '#0f172a' : '#ffffff',
    subCard: isDark ? '#1e293b' : '#f1f5f9',
    text: isDark ? '#f8fafc' : '#0f172a',
    muted: isDark ? '#94a3b8' : '#475569',
    border: isDark ? 'rgba(148,163,184,0.2)' : '#e2e8f0',
    accent: isDark ? '#22d3ee' : '#0284c7',
    primaryBtn: '#16a34a',
    warnBg: isDark ? 'rgba(120,53,15,0.25)' : '#fffbeb',
    warnBorder: isDark ? 'rgba(245,158,11,0.45)' : '#f59e0b',
    warnText: isDark ? '#fde68a' : '#92400e',
  };

  const allComponents: ComponentEntry[] = [
    ...BASIC_COMPONENTS.map(c => ({ ...c, isIC: false, isPinoutStub: false })),
    ...standardICLibrary.map((ic: ComponentDefinition) => ({
      id: ic.id,
      name: ic.name,
      category: ic.category,
      description: ic.description,
      isIC: true,
      isPinoutStub: isPinoutStubComponent(ic.id),
      pinCount: ic.pins.length,
    })),
  ];
  const simulatedComponentsCount = allComponents.filter(c => !c.isPinoutStub).length;
  const pinoutStubsCount = allComponents.filter(c => c.isPinoutStub).length;
  const totalCategoriesCount = Object.keys(groupByCategory(allComponents)).length;

  const componentFaqs = [
    {
      question: `How many components in NodeSim have full SPICE simulation models?`,
      answer: `NodeSim includes ${simulatedComponentsCount} verified SPICE and behavioral circuit models across ${totalCategoriesCount} categories—including PTM 45nm BSIM4 and 180nm BSIM3v3 MOSFETs, BJTs, op-amps, 555 timers, regulators, and 74HC/CMOS logic—plus ${pinoutStubsCount} quarantined schematic pinout stubs.`,
    },
    {
      question: 'What is a quarantined schematic pinout stub?',
      answer: `Pinout stubs (${pinoutStubsCount} microcontrollers, displays, wireless modules, and digital sensors) render accurate schematic packages and passive terminal impedances for circuit drafting, but cannot execute MCU firmware, SPI/I2C protocols, or RF packets inside analog SPICE.`,
    },
    {
      question: 'Can I import custom LTspice .lib, .mod, or .subckt models?',
      answer: 'Yes. Open the Simulator, choose File / SPICE Model Import, and paste or load third-party .MODEL cards, .SUBCKT blocks, .lib files, or LTspice .asc schematics alongside built-in parts.',
    },
  ];

  const filtered = search.trim()
    ? allComponents.filter(c =>
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.category.toLowerCase().includes(search.toLowerCase()) ||
        c.description.toLowerCase().includes(search.toLowerCase())
      )
    : allComponents;

  const grouped = groupByCategory(filtered);

  const sortedCategories = Object.keys(grouped).sort((a, b) => {
    const ia = CATEGORY_ORDER.indexOf(a);
    const ib = CATEGORY_ORDER.indexOf(b);
    if (ia === -1 && ib === -1) return a.localeCompare(b);
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });

  const categoryAnchor = (cat: string) =>
    `cat-${cat.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;

  return (
    <div style={{ minHeight: '100vh', background: C.bg, color: C.text, padding: '44px 20px 80px', fontFamily: "'Inter', system-ui, sans-serif" }}>
      <SEO
        title={`${simulatedComponentsCount}+ SPICE Circuit Components Library | NodeSim`}
        description={`Browse ${simulatedComponentsCount}+ verified SPICE models in NodeSim: resistors, op-amps, PTM CMOS MOSFETs, BJTs, 555 timers, logic gates, and ${pinoutStubsCount} pinout blocks.`}
        url="https://www.nodesimapp.com/components"
        canonical="https://www.nodesimapp.com/components"
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Components', path: '/components' },
        ]}
        faqs={componentFaqs}
      />

      <div style={{ maxWidth: 1200, margin: '0 auto' }}>
        <nav style={{ fontSize: 13.5, color: C.muted, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }} aria-label="Breadcrumb">
          <Link to="/" style={{ color: C.accent, textDecoration: 'none', fontWeight: 600 }}>Home</Link>
          <span>/</span>
          <span style={{ color: C.text }}>Components</span>
        </nav>

        <div style={{ marginBottom: 28 }}>
          <h1 style={{ fontSize: 'clamp(1.9rem, 3.8vw, 2.75rem)', fontWeight: 800, color: C.text, margin: '0 0 12px', letterSpacing: '-0.025em' }}>
            {simulatedComponentsCount}+ Simulated SPICE Components
          </h1>
          <p style={{ color: C.muted, fontSize: '1.05rem', maxWidth: 780, margin: 0, lineHeight: 1.65 }}>
            Analog, power, digital gate, PTM BSIM CMOS, and IC SPICE simulation for ECE/EEE students — running locally in your
            browser via <strong style={{ color: C.text }}>@o.z/ngspice-wasm</strong>. Schematic pinout stubs without firmware/protocol SPICE models are listed separately below.
          </p>
        </div>

        {/* Stats bar */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, marginBottom: 24 }}>
          {[
            { label: 'Simulated Models', value: simulatedComponentsCount.toString() },
            { label: 'Simulated ICs / Gates', value: (standardICLibrary.length - pinoutStubsCount).toString() },
            { label: 'Pinout Stubs (Quarantined)', value: pinoutStubsCount.toString() },
            { label: 'Categories', value: totalCategoriesCount.toString() },
          ].map(stat => (
            <div key={stat.label} style={{ background: C.card, borderRadius: 12, padding: '18px 20px', border: `1px solid ${C.border}`, textAlign: 'center' }}>
              <div style={{ fontSize: '1.9rem', fontWeight: 800, color: C.accent }}>{stat.value}</div>
              <div style={{ fontSize: 13, color: C.muted, marginTop: 4, fontWeight: 600 }}>{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Category jump links */}
        <nav aria-label="Component categories" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 22 }}>
          {sortedCategories.map(cat => (
            <a
              key={cat}
              href={`#${categoryAnchor(cat)}`}
              style={{
                fontSize: 12.5,
                fontWeight: 600,
                padding: '5px 11px',
                borderRadius: 999,
                textDecoration: 'none',
                background: C.subCard,
                color: cat === PINOUT_STUB_CATEGORY ? C.warnText : C.text,
                border: `1px solid ${cat === PINOUT_STUB_CATEGORY ? C.warnBorder : C.border}`,
              }}
            >
              {cat} ({grouped[cat].length})
            </a>
          ))}
        </nav>

        {/* Search & view toggle */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 24 }}>
          <input
            type="search"
            placeholder="Search 344+ components by name, model, or category..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{
              flex: '1 1 260px',
              background: C.card,
              border: `1px solid ${C.border}`,
              borderRadius: 10,
              padding: '10px 16px',
              fontSize: 14.5,
              color: C.text,
              outline: 'none',
            }}
            aria-label="Search components"
          />
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              onClick={() => setView('grid')}
              style={{
                padding: '10px 16px',
                borderRadius: 10,
                fontSize: 13.5,
                fontWeight: 600,
                cursor: 'pointer',
                border: `1px solid ${view === 'grid' ? C.accent : C.border}`,
                background: view === 'grid' ? C.accent : C.card,
                color: view === 'grid' ? '#04120c' : C.muted,
              }}
            >
              Grid
            </button>
            <button
              type="button"
              onClick={() => setView('list')}
              style={{
                padding: '10px 16px',
                borderRadius: 10,
                fontSize: 13.5,
                fontWeight: 600,
                cursor: 'pointer',
                border: `1px solid ${view === 'list' ? C.accent : C.border}`,
                background: view === 'list' ? C.accent : C.card,
                color: view === 'list' ? '#04120c' : C.muted,
              }}
            >
              List
            </button>
          </div>
        </div>

        {/* Results count when searching */}
        {search && (
          <p style={{ color: C.muted, fontSize: 13.5, marginBottom: 16 }}>
            {filtered.length} result{filtered.length !== 1 ? 's' : ''} for &quot;{search}&quot;
          </p>
        )}

        {/* Component groups */}
        {sortedCategories.map(category => (
          <section key={category} id={categoryAnchor(category)} style={{ marginBottom: 38, scrollMarginTop: 92 }}>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 700, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8, color: category === PINOUT_STUB_CATEGORY ? C.warnText : C.accent }}>
              {category === PINOUT_STUB_CATEGORY ? `⚠️ ${category}` : category}
              <span style={{ fontSize: 13.5, color: C.muted, fontWeight: 500 }}>({grouped[category].length})</span>
            </h2>
            {category === PINOUT_STUB_CATEGORY && (
              <div style={{ marginBottom: 16, borderRadius: 10, border: `1px solid ${C.warnBorder}`, background: C.warnBg, padding: '12px 16px', fontSize: 13.5, color: C.warnText, lineHeight: 1.55 }}>
                Pinout layout &amp; basic terminal impedances only. Microcontroller firmware, OLED/TFT/LCD displays, wireless packets, and digital sensor protocols cannot be executed in SPICE.
              </div>
            )}

            {view === 'grid' ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 12 }}>
                {grouped[category].map(comp => (
                  <div
                    key={comp.name}
                    style={{
                      background: C.card,
                      borderRadius: 10,
                      padding: 16,
                      border: `1px solid ${comp.isPinoutStub ? C.warnBorder : C.border}`,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: 8,
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
                        <div style={{ fontWeight: 700, color: C.text, fontSize: 14.5 }}>{comp.name}</div>
                        {comp.isPinoutStub && (
                          <span style={{ flexShrink: 0, borderRadius: 4, background: C.warnBg, border: `1px solid ${C.warnBorder}`, padding: '2px 6px', fontSize: 10, fontWeight: 700, textTransform: 'uppercase', color: C.warnText }}>
                            Pinout Stub
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 12.5, color: C.muted, lineHeight: 1.55 }}>{comp.description}</div>
                    </div>
                    {'pinCount' in comp && comp.pinCount && (
                      <div style={{ fontSize: 11.5, color: C.muted, fontWeight: 600 }}>{comp.pinCount} pins</div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ background: C.card, borderRadius: 12, border: `1px solid ${C.border}`, overflow: 'hidden' }}>
                {grouped[category].map((comp, i) => (
                  <div
                    key={comp.name}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      flexWrap: 'wrap',
                      gap: 16,
                      padding: '12px 16px',
                      borderBottom: i < grouped[category].length - 1 ? `1px solid ${C.border}` : 'none',
                    }}
                  >
                    <div style={{ minWidth: 190, fontWeight: 700, color: C.text, fontSize: 13.5, display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span>{comp.name}</span>
                      {comp.isPinoutStub && (
                        <span style={{ borderRadius: 4, background: C.warnBg, border: `1px solid ${C.warnBorder}`, padding: '2px 6px', fontSize: 10, fontWeight: 700, textTransform: 'uppercase', color: C.warnText }}>
                          Pinout
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 13.5, color: C.muted, lineHeight: 1.55, flex: '1 1 280px' }}>{comp.description}</div>
                    {'pinCount' in comp && comp.pinCount && (
                      <div style={{ fontSize: 12, color: C.muted, whiteSpace: 'nowrap' }}>{comp.pinCount} pins</div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        ))}

        {filtered.length === 0 && (
          <div style={{ textAlign: 'center', padding: '56px 16px', color: C.muted }}>
            <p style={{ fontSize: 18, margin: '0 0 8px' }}>No components found for &quot;{search}&quot;</p>
            <p style={{ fontSize: 14, margin: 0 }}>
              Try a different search term or{' '}
              <button type="button" onClick={() => setSearch('')} style={{ color: C.accent, background: 'none', border: 'none', cursor: 'pointer', fontWeight: 700, textDecoration: 'underline' }}>
                clear the filter
              </button>
            </p>
          </div>
        )}

        {/* Visible AEO FAQ Section synced with FAQPage schema */}
        <section style={{ marginTop: 48, marginBottom: 40 }}>
          <h2 style={{ fontSize: '1.45rem', fontWeight: 800, marginBottom: 14, color: C.text }}>
            Component Library &amp; SPICE Models FAQ
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {componentFaqs.map((faq, idx) => (
              <details
                key={faq.question}
                open={idx === 0}
                style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, overflow: 'hidden' }}
              >
                <summary style={{ fontWeight: 700, fontSize: 15, color: C.text, cursor: 'pointer', padding: '14px 18px', listStylePosition: 'inside' }}>
                  {faq.question}
                </summary>
                <p style={{ margin: 0, padding: '0 18px 14px', fontSize: 14, lineHeight: 1.6, color: C.muted }}>
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section style={{ background: C.subCard, borderRadius: 16, padding: '36px 24px', border: `1px solid ${C.border}`, textAlign: 'center' }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: C.text, margin: '0 0 10px' }}>Ready to Simulate?</h2>
          <p style={{ color: C.muted, margin: '0 auto 22px', maxWidth: 640, lineHeight: 1.6 }}>
            All {simulatedComponentsCount}+ simulated SPICE &amp; behavioral models (plus {pinoutStubsCount} schematic pinout blocks) are available free in the NodeSim browser simulator.
            No account, no install — just open and start building.
          </p>
          <Link
            to="/simulator"
            style={{ display: 'inline-block', background: C.primaryBtn, color: '#fff', fontWeight: 700, padding: '13px 30px', borderRadius: 10, textDecoration: 'none' }}
          >
            Open Simulator Free →
          </Link>
        </section>
      </div>
    </div>
  );
};

export default ComponentsPage;

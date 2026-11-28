import React from 'react';
import { TutorialLayout, type TutorialPageSpec } from '../../components/TutorialLayout';

const SPEC: TutorialPageSpec = {
  slug: 'colpitts-oscillator',
  title: 'Colpitts Oscillator Circuit Tutorial | LC Tank & Feedback Analysis — NodeSim',
  description:
    'Design and simulate a Colpitts LC oscillator in NodeSim. Derive f = 1/(2π√(L·Ceq)) with tapped capacitive voltage divider feedback Ceq = (C1·C2)/(C1+C2), Barkhausen startup gain condition, and tank Q.',
  h1: 'Colpitts Oscillator Tutorial: Capacitive Tapped LC Tank & RF Feedback',
  category: 'RF & Resonant Oscillators',
  difficulty: 'Advanced',
  readTime: '13 min read',
  updatedLabel: 'November 2026',
  leadSummary:
    'RC oscillators like the Wien Bridge begin stalling past a few hundred kilohertz due to op-amp slew limits and capacitive phase drag. Once designers cross into hundreds of kilohertz up through hundreds of megahertz for AM/FM carriers, RFID coils, and local oscillators, tapped LC tank architectures rule supreme—led by Edwin Colpitts\' 1918 invention. Unlike the Hartley oscillator (which demands tricky center-tapped inductors), the Colpitts topology achieves ultra-clean 180-degree tank phase inversion using ONE plain single-winding coil paired with a tapped two-capacitor divider (C1 and C2). In this tutorial you will derive series equivalent capacitance C_eq, compute minimum transistor startup gain h_fe > C1/C2, and observe RF sinusoidal build-up in NodeSim.',
  diagramCaption:
    'Common-emitter Colpitts RF oscillator coupling collector tank inductor L1 across tapped series feedback capacitors C1 and C2.',
  keywords: [
    'colpitts oscillator tutorial',
    'colpitts oscillator frequency formula',
    'LC tank capacitive divider',
    'colpitts Barkhausen startup gain',
    'SPICE colpitts oscillator simulation',
    'RF LC oscillator browser simulator',
  ],
  sections: [
    {
      heading: '1. Series-Tapped Capacitive Feedback & Resonant Frequency',
      paragraphs: [
        'In a classic common-emitter BJT (or common-source FET) Colpitts oscillator, the amplifying transistor naturally introduces a 180-degree voltage phase flip from Base to Collector across audio through RF bands. To fulfill Barkhausen\'s 360-degree round-trip loop phase lock, the external parallel LC tank must contribute the remaining 180-degree phase flip cleanly at resonant frequency f_0.',
        'How does a passive tank invert phase 180 degrees? Tie the center junction between feedback capacitors C1 and C2 directly to AC ground (while L spans from top C1 plate over to bottom C2 plate). Imagine oscillating tank currents circulating cleanly through the L–C1–C2 loop: whenever the top collector node swings positively upward relative to grounded center tap, the bottom base node MUST simultaneously swing negatively downward 180 degrees out of phase! Meanwhile, from inductor L\'s perspective across the outer terminals, C1 and C2 sit strictly in SERIES—combining harmonically into C_eq.',
      ],
      formulaBlock: `Series Equivalent Tank Capacitance: C_eq = (C1 × C2) / (C1 + C2)
Resonant Oscillation Frequency:     f₀ = 1 / (2 × π × √(L × C_eq))
Feedback Attenuation Fraction:      β = C1 / C2   (if tapped at center)
Worked Example (L = 100 µH, C1 = 10 nF, C2 = 10 nF):
  C_eq = (10n × 10n) / 20n = 5.0 nF
  f₀ = 1 / (2π × √(100e-6 × 5e-9)) ≈ 225.1 kHz`,
      formulaNote:
        'Using two equal capacitors C1 = C2 halves effective capacitance (C_eq = C/2), shifting f0 smoothly higher by √2.',
    },
    {
      heading: '2. Barkhausen Loop Gain & Sizing C1/C2 Feedback Ratio',
      paragraphs: [
        'Because the capacitive divider simultaneously transforms impedance and sets voltage feedback fraction returning to the transistor base, picking extreme C1/C2 ratios can choke oscillation dead. Notice the feedback attenuation seen looking from collector back to base: smaller C1 relative to C2 passes less fraction into the low-impedance BJT base while unloading the collector tank cleanly for higher Q!',
        'Writing small-signal Barkhausen magnitude unity |g_m * R_tank * (C1/C2)| >= 1 exposes a simple rule of thumb: sustained self-starting oscillation requires BJT forward gain (or transconductance times effective collector impedance) to safely exceed the feedback step-down ratio C2 / C1! For rock-solid startup across temperature and component tolerances, keeping C2 between 1x and 5x of C1 (say C1 = 10 nF, C2 = 10 nF–33 nF) with steady milliamp collector Q-point bias makes oscillations ignite effortlessly.',
      ],
      formulaBlock: `Barkhausen Startup Condition (BJT Common-Emitter Colpitts):
  gm × R_eq >= (C2 / C1)  ⇒  Transistor Gain Factor > Feedback Attenuation
  Keep h_FE >> (C2 / C1) with stable Q-point emitter bias!`,
      bullets: [
        {
          lead: 'Why Heavy BJT Base Loading Shifts Frequency Lower: ',
          body: 'Because base input impedance r_pi shunts directly across feedback leg C2, placing C2 much larger than C1 (or using a JFET/MOSFET gate!) shields the LC tank from resistive damping so loaded Q remains sharp and clean.',
        },
        {
          lead: 'Class-C Self-Limiting Keeps Sine Smooth: ',
          body: 'Without AGC diodes, growing RF amplitude self-biases the base-emitter junction into brief peaks every cycle, naturally regulating loop gain down to unity while tank flywheel energy smooths harmonic pulses back into a sine wave.',
        },
      ],
    },
    {
      heading: '3. Common-Emitter vs Common-Base RF Configurations',
      paragraphs: [
        'While beginners learn the classic common-emitter schematic shown in textbooks (Base driven off C2, Collector tied to L/C1 through DC coupling capacitor Cc), VHF radio designs past 30 MHz frequently favor Common-Base Colpitts instead. Grounding the BJT base at AC eliminates Miller collector-base feedback capacitance C_bc cleanly while feeding feedback energy straight into the low-impedance Emitter pin—pushing usable LC oscillation well past 300 MHz.',
        'At sub-1 MHz frequencies simulated inside desktop/browser SPICE tools, however, common-emitter divider biasing keeps Q-point steady, tolerates non-ideal coil resistance cleanly, and starts up smoothly in under a millisecond of simulation time.',
      ],
    },
    {
      heading: '4. Inspecting RF Tank Startup & Sine Purity in NodeSim',
      paragraphs: [
        'Launch NodeSim\'s pre-wired Colpitts tank oscillator and run Transient (.tran) spanning 1 ms to 2 ms with microsecond resolution (step ~1 us to 2 us). Inspect the tank probe right at startup: initial DC bias impulse kicks the resonant LC loop into ringing, loop gain > 1 amplifies successive crests cycle after cycle until steady sinusoidal equilibrium locks cleanly around ~225 kHz!',
        'Compare collector tank voltage amplitude against base feedback drive carefully: notice clean 180-degree opposite oscillation phasing across opposite sides of the tapped capacitive node—proving Barkhausen\'s 360-degree criteria firsthand.',
      ],
    },
  ],
  bomRows: [
    { part: 'Q1 (RF Amplifier)', value: '2N2222 NPN BJT', role: 'Provides active RF transconductance + 180-deg phase inversion across base-collector' },
    { part: 'R1 / R2 / Rc / Re', value: '47k / 10k / 2.2k / 470 Ω', role: 'Establishes stable active Q-point collector current with AC emitter bypass Ce' },
    { part: 'L1 (Tank Coil)', value: '100 uH', role: 'Forms primary inductive magnetic leg spanning output tank across Ceq' },
    { part: 'C1, C2 (Feedback Divider)', value: '10 nF, 10 nF', role: 'Forms tapped 180-deg phase-inverting capacitive bridge (Ceq = 5 nF)' },
    { part: 'Cc (Tank Coupling Cap)', value: '100 nF', role: 'Passes RF tank swing cleanly while isolating collector DC bias' },
  ],
  waveformRows: [
    { probeNode: 'V_tank (Collector Side)', analysis: 'Transient (.tran)', expected: 'Growing sinusoid locking smoothly at ~225 kHz', meaning: 'Verifies Barkhausen loop gain > 1 buildup into steady amplitude limiting' },
    { probeNode: 'V_base (Feedback Tap)', analysis: 'Transient (.tran)', expected: 'Smaller RF sine strictly 180 degrees out of phase', meaning: 'Proves capacitive divider supplies corrective 180-deg loop phase flip' },
    { probeNode: 'DC Bias Emitter/Base', analysis: 'DC Operating (.op)', expected: 'I_C ~1–3 mA, V_B ≈ V_E + 0.7 V', meaning: 'Confirms healthy initial forward transconductance before oscillation onset' },
  ],
  troubleshootingTips: [
    {
      symptom: 'Tank rings weakly for 5 cycles then decays dead flat to 0 AC',
      fix: 'Insufficient Barkhausen loop gain! Check three things: (1) bypass capacitor Ce MUST short Re cleanly at RF, (2) Q1 base needs higher collector bias current (lower Rc/Re slightly) to boost gm, or (3) shrink C2/C1 ratio closer to 1:1.',
    },
    {
      symptom: 'Waveform looks jagged or polygonal instead of clean sine',
      fix: 'Transient simulation step size is way too coarse relative to ~4 us period! Lower max timestep to <= Period / 40 (e.g., 100 ns–2 us depending on frequency).',
    },
    {
      symptom: 'Output never leaves DC flatline in ideal SPICE',
      fix: 'Perfect DC startup in SPICE lacks physical thermal resistor noise kick! Either start with a transient pulse bump on Vcc / UIC initial condition or give tank cap slight 0.01 V initial condition.',
    },
  ],
  exercises: [
    'Replace 100 uH coil with 400 uH in NodeSim and confirm simulated sinusoidal frequency drops cleanly in half (from ~225 kHz down near ~112 kHz).',
    'Change feedback capacitor C2 from 10 nF up to 47 nF (lowering feedback ratio β), measuring how longer startup ramp time eventually hits oscillation stall once β falls below transistor gain.',
    'Compare waveform harmonics at collector vs base node—noticing how tank flywheel reactance filters distorted transistor current spikes back into pure sinusoids.',
  ],
  relatedLinks: [
    { to: '/tutorials/wien-bridge-oscillator', label: 'Wien Bridge Sine Oscillator' },
    { to: '/tutorials/rlc-circuit', label: 'RLC Resonance & Q Factor' },
    { to: '/tutorials/transistor-amplifier', label: 'BJT Common-Emitter Bias' },
    { to: '/circuits/rlc-resonance', label: 'RLC Tank Template' },
    { to: '/tutorials/555-timer', label: '555 Square Oscillator' },
  ],
};

export default function ColpittsOscillatorTutorial() {
  return <TutorialLayout spec={SPEC} />;
}

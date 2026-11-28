import React from 'react';
import { TutorialLayout, type TutorialPageSpec } from '../../components/TutorialLayout';

const SPEC: TutorialPageSpec = {
  slug: 'darlington-pair',
  title: 'Darlington Pair Transistor Circuit Tutorial — High Current Gain β1×β2 | NodeSim',
  description:
    'Learn how a compound Darlington transistor pair multiplies current gain β_total = β1 × β2 to switch heavy motors, relays, and solenoids from weak microamp signals. Covers V_BE ≈ 1.4 V, saturation V_CE(sat), and speedup bleed resistors.',
  h1: 'Darlington Pair Tutorial: Compound Current Gain, Dual VBE & Solenoid Switching',
  category: 'BJT Power Drivers',
  difficulty: 'Intermediate',
  readTime: '11 min read',
  updatedLabel: 'November 2026',
  leadSummary:
    'Suppose a sensitive phototransistor or weak CMOS port outputs just 100 microamps of base drive, yet your project needs to slam a heavy 12 V automotive solenoid requiring 2 Amperes cleanly shut. A single 2N2222 NPN power BJT with gain beta ≈ 100 falls completely short—managing at best 10 mA! Invented by Bell Labs engineer Sidney Darlington in 1953, compounding two NPN transistors cascade-to-cascade turns their current gains multiplicative rather than additive (beta_total ≈ beta1 × beta2 ≈ 10,000+), letting wispy microamp fingers effortlessly throttle full amperes of load power. Yet Darlington compound physics brings distinct voltage-drop, speed, and thermal quirks compared to single BJTs or modern MOSFETs. In this guide you will compute dual V_BE turn-on thresholds, analyze V_CE(sat) heating, add speed-up emitter resistors, and simulate switching live in NodeSim.',
  diagramCaption:
    'Compound NPN Darlington topology (Q1 emitter driving Q2 base with tied collectors) delivering multiplicative β1 × β2 current gain.',
  keywords: [
    'Darlington pair tutorial',
    'Darlington transistor gain beta1 beta2',
    'Darlington VBE 1.4V saturation',
    'TIP120 solenoid driver circuit',
    'SPICE Darlington pair simulation',
    'Sziklai vs Darlington pair',
  ],
  sections: [
    {
      heading: '1. Compound Cascade Math: β_total ≈ β1 × β2',
      paragraphs: [
        'Wire two NPN transistors Q1 (small driver) and Q2 (heavy power transistor) cleanly together: tie both Collectors together cleanly to the load, drop Q1\'s Emitter directly into Q2\'s Base pin, and treat Q1\'s Base as the master input pin while Q2\'s Emitter acts as the master output return. No external coupling component sits between Q1 and Q2!',
        'Trace a tiny 100 uA base current I_B1 trickling into Q1: Q1 amplifies it by beta1 (say 100), pushing I_E1 = (beta1 + 1)·I_B1 ≈ 10.1 mA downward out its emitter straight into Q2\'s base! Q2 promptly amplifies that ENTIRE 10.1 mA base drive cleanly by beta2 (say 100), pulling nearly 1.01 Amperes downward through Q2\'s collector! Summing both tied collector currents shows total effective current gain β_total = β1 + β2 + β1·β2 ≈ β1 × β2 easily scaling 5,000x to 50,000x inside monolithic chips like TIP120 or ULN2003 arrays.',
      ],
      formulaBlock: `Q1 Emitter = Q2 Base Current: I_B2 = (β1 + 1) × I_B1
Total Compound Collector Current: I_C = I_C1 + I_C2 = [ β1 + β2 + (β1 × β2) ] × I_B1
Effective Darlington Gain: β_total ≈ β1 × β2
Turn-On Base-Emitter Threshold: V_BE(total) = V_BE1 + V_BE2 ≈ 0.7 V + 0.7 V ≈ 1.4 V
Minimum Saturation Drop: V_CE(sat, total) = V_CE1(sat) + V_BE2 ≈ 0.2 V + 0.7 V ≈ 0.9 V`,
      formulaNote:
        'Look closely at that V_CE(sat) trade-off! Because Q1\'s emitter floats permanently at ~0.7 V (Q2\'s V_BE) while its collector connects directly to Q2\'s collector, Q2 can NEVER saturate deeply down to 0.2 V!',
    },
    {
      heading: '2. The Hidden Price: Higher V_CE(sat) Heating & Sluggish Turn-Off',
      paragraphs: [
        'Nothing in silicon engineering comes entirely free! First, switching on a Darlington stack requires overcoming TWO silicon PN junctions in series (~1.2 V to 1.5 V total at room temp). Second, as derived above, Q2 collector voltage stays trapped permanently above V_BE2 + V_CE1(sat) ≈ 0.8 V to 1.2 V even when flooded with base drive! Push 3 Amps steadily through a TIP120 Darlington at V_CE(sat) ≈ 1.2 V and it dissipates 3.6 Watts continuously—demanding a bulky heatsink—whereas a 10 mΩ power MOSFET handles 3 A burning a frosty 90 milliwatts!',
        'Third, notice turn-off lag: when input I_B1 drops cleanly to 0 V, Q1 shuts OFF cleanly, trapping heavy minority carrier base charge stranded inside Q2\'s base with nowhere to drain out rapidly—delaying turn-off by tens of microseconds cleanly unless bleed resistors intervene.',
      ],
      bullets: [
        {
          lead: 'Discrete Base-Emitter Speed-Up Bleed Resistors: ',
          body: 'Real monolithic Darlingtons (like TIP120) hide tiny ~8 kOhm and ~100 Ohm internal resistors directly from B1-to-E1 and B2-to-E2! They bleed away Q1 leakage current (preventing thermally amplifying leakage * beta2!) and yank stored charge swiftly out of Q2 at turn-off.',
        },
        {
          lead: 'Inductive Load Protection Always Applies: ',
          body: 'Switching relay coils or stepper motors cleanly through a TIP120/Darlington STILL demands a reverse flyback diode across the coil (or integrated inside ULN2003 pin 9 COM!) to guard V_CE breakdown on turn-off.',
        },
      ],
    },
    {
      heading: '3. Complementary Sziklai Pair Alternative (Lower Saturation & Single VBE)',
      paragraphs: [
        'Need massive beta1 × beta2 compound current gain WITHOUT sacrificing a 1.4 V double-BE threshold? Flip Q2 cleanly into a complementary PNP transistor (wiring NPN Q1 collector to drive PNP Q2 base, tying Q1 emitter to PNP Q2 collector)! Known as a Sziklai Pair (or Complementary Feedback Pair), it inherits practically identical multiplicative gain (beta1 × beta2) while presenting only ONE silicon drop (~0.7 V) at input—widely favored inside high-linearity Class-AB Hi-Fi audio output buffers.',
      ],
    },
    {
      heading: '4. Probing Compound Base & Collector Currents Live in NodeSim',
      paragraphs: [
        'Launch NodeSim\'s pre-wired discrete 2N3904 + 2N2222 Darlington switch testbench and run Transient (.tran) across 10 ms driven by a 3.3 V logic pulse through a huge 100 kOhm base resistor (I_in ≈ 19 uA tiny microamp drive!). Inspect BOTH collector current flowing through heavy 100 Ohm load R_L AND V(Q2_Collector) low-voltage clamping.',
        'Watch the magic firsthand: a single 2N2222 driven by merely 19 uA through 100 kOhm drops barely ~1.9 mA—leaving load mostly dark—whereas NodeSim\'s Darlington cascade effortlessly saturates the 100 Ohm load pulling over 110 mA cleanly!',
      ],
    },
  ],
  bomRows: [
    { part: 'Q1 (Input Driver NPN)', value: '2N3904', role: 'Receives microamp input current and boosts it ~100x directly into Q2 base' },
    { part: 'Q2 (Heavy Output NPN)', value: '2N2222 / TIP120', role: 'Handles full load current across tied collector node with high dissipation capacity' },
    { part: 'Rb (High-Value Base Resistor)', value: '100 kOhm', role: 'Demonstrates full load switching from weak ~19 uA microcontroller drive' },
    { part: 'RL (Heavy Collector Load)', value: '100 Ohm', role: 'Draws ~110 mA heavy load current off 12 V supply rail' },
    { part: 'Vcc / Vin Pulse', value: '12 V DC / 0–3.3 V', role: 'Main load rail paired with gentle 3.3 V MCU pulse generator' },
  ],
  waveformRows: [
    { probeNode: 'V_load (Q2 Collector)', analysis: 'Transient (.tran)', expected: 'Swings cleanly from +12 V (OFF) down near ~0.9 V (ON)', meaning: 'Visual proof of V_CE(sat) ≈ V_BE2 + V_CE1(sat) floor' },
    { probeNode: 'I(Rb) Input Drive', analysis: 'Transient (.tran)', expected: '≈ 19 uA tiny pulse ((3.3V - 1.4V) / 100k)', meaning: 'Confirms dual-diode 1.4 V input turn-on subtraction cleanly' },
    { probeNode: 'I(RL) Load Current', analysis: 'Transient (.tran)', expected: '≈ 110 mA clean saturation pulse (>5,000x ratio!)', meaning: 'Demonstrates compound β1 × β2 current gain effortlessly driving heavy loads' },
  ],
  troubleshootingTips: [
    {
      symptom: 'Stage refuses to switch ON using a tiny ~1 V signal',
      fix: 'Double PN junction barrier requires V_in > ~1.4 V just to enter conduction! Lower drive signals won\'t turn on Q1 + Q2 together—choose a Sziklai pair (~0.7 V) or logic-level MOSFET.',
    },
    {
      symptom: 'Output transistor stays warm or faintly conducting at zero base drive',
      fix: 'Zero leakage bypass! Even microamps of hot Q1 collector-base leakage I_CBO multiply upward by β1 × β2 inside discrete builds unless a 10 kOhm bleed resistor shunts Q2\'s Base cleanly to Emitter/Ground.',
    },
    {
      symptom: 'Swapping Q1 and Q2 collector wiring stops compound operation',
      fix: 'Remember Q1 Collector ties cleanly alongside Q2 Collector—never leave Q1 Collector floating open or tied downstream of emitter!',
    },
  ],
  exercises: [
    'Delete driver Q1 temporarily in NodeSim (wiring Rb 100 kOhm directly into Q2 Base alone) and compare tiny sluggish load pull vs complete Darlington saturation!',
    'Add a 10 kOhm bleed resistor from Q2 Base to Ground inside NodeSim to inspect sharper turn-off fall-edge cleanup alongside minor quiescent bleed tradeoff.',
    'Compare Darlington saturation voltage floor (~0.9 V across RL) directly against NodeSim\'s MOSFET Switch tutorial (~0.05 V drop)—calculating power wasted inside Q2 vs M1 at high amperage.',
  ],
  relatedLinks: [
    { to: '/tutorials/transistor-amplifier', label: 'Common-Emitter BJT Theory' },
    { to: '/tutorials/mosfet-switch', label: 'MOSFET Low-Side Switch' },
    { to: '/tutorials/buck-converter', label: 'Power Switching' },
    { to: '/tutorials/differential-amplifier', label: 'BJT Differential Pair' },
    { to: '/circuits/npn_amp', label: 'NPN Bias Circuit Page' },
  ],
};

export default function DarlingtonTutorial() {
  return <TutorialLayout spec={SPEC} />;
}

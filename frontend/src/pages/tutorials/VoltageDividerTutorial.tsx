import React from 'react';
import { TutorialLayout, type TutorialPageSpec } from '../../components/TutorialLayout';

const SPEC: TutorialPageSpec = {
  slug: 'voltage-divider',
  title: 'Voltage Divider Circuit Tutorial — Loaded vs Unloaded & Thevenin | NodeSim',
  description:
    'Complete voltage divider engineering tutorial with interactive SPICE simulation. Master Vout = Vin * R2 / (R1 + R2), load resistance sag via Thevenin equivalent, resistor tolerance errors, and power dissipation.',
  h1: 'Voltage Divider Tutorial: Loaded Design, Thevenin Equivalent & SPICE Verification',
  category: 'DC Fundamentals',
  difficulty: 'Beginner',
  readTime: '9 min read',
  updatedLabel: 'November 2026',
  leadSummary:
    'The resistive voltage divider is the single most pervasive circuit topology in electronics—appearing in oscilloscope attenuators, transistor bias networks, microcontroller ADC thermistor bridges, op-amp reference ladders, and battery fuel gauges. Yet treating Vout = Vin * R2 / (R1 + R2) as unconditional truth is one of the fastest ways to corrupt an analog measurement or overload a sensor pin. In this guide you will derive both unloaded and loaded divider equations, compute output source impedance via Thevenin equivalence, budget power dissipation across quarter-watt resistors, and verify loading sag inside NodeSim using real ngspice simulation.',
  diagramCaption:
    'Two-resistor potential divider schematic alongside its Thevenin equivalent source impedance Rth = R1 || R2.',
  keywords: [
    'voltage divider tutorial',
    'voltage divider formula',
    'loaded voltage divider calculation',
    'Thevenin equivalent voltage divider',
    'ADC voltage divider design',
    'SPICE voltage divider simulation',
  ],
  sections: [
    {
      heading: '1. Circuit Topology and Kirchhoff Derivation',
      paragraphs: [
        'When two linear resistors R1 (top leg connected to supply Vin) and R2 (bottom leg tied to reference ground) are wired in series with zero output current drawn at the midpoint node, the same current I must pass downward through both resistors by Kirchhoff\'s Current Law. Applying Ohm\'s Law across the entire branch establishes total divider current I = Vin / (R1 + R2). Multiplying that branch current by the bottom resistance R2 directly yields the open-circuit node voltage Vout.',
        'Because voltage splits in exact proportion to individual resistance, equal resistors (R1 = R2 = 10 kOhm) cut a 10 V supply down cleanly to 5.00 V regardless of absolute scale—meaning 10 Ohm + 10 Ohm and 1 MOhm + 1 MOhm share the exact same ideal ratio. Engineering reality breaks that scale invariance as soon as power heat, Johnson thermal noise, leakage current, or a real downstream load enters the node.',
      ],
      formulaBlock: `I_div = Vin / (R1 + R2)
Vout_unloaded = Vin × R2 / (R1 + R2)
Thevenin Voltage: Vth = Vout_unloaded
Thevenin Resistance: Rth = (R1 × R2) / (R1 + R2)`,
      formulaNote:
        'Notice that Rth equals the parallel combination of R1 and R2 because ideal voltage sources behave as AC and DC short circuits to ground when zeroed.',
    },
    {
      heading: '2. Why Real Loads Pull Down Output Voltage (Loading Effect)',
      paragraphs: [
        'Connecting a real downstream subcircuit—such as a 2.2 kOhm transistor base resistor, an analog voltmeter probe, or a sample-and-hold ADC capacitor—places an external load RL directly in parallel with bottom leg R2. The new effective bottom resistance drops from R2 to R_eq = (R2 * RL) / (R2 + RL). Because R_eq is strictly smaller than R2 alone, the loaded divider ratio collapses and Vout sags below your unloaded spreadsheet calculation.',
        'The cleanest mental shortcut for predicting loading error uses Thevenin\'s Theorem. Replace Vin, R1, and R2 with a single ideal voltage source Vth in series with Rth = R1 || R2 driving load RL. That immediately exposes the fractional error formula: Vout_loaded = Vth * RL / (Rth + RL). If you demand better than 1% loading accuracy, the downstream load resistance must satisfy RL >= 99 * Rth (commonly rounded to the 10x or 100x stiffness rule of thumb).',
      ],
      formulaBlock: `R_parallel = (R2 × RL) / (R2 + RL)
Vout_loaded = Vin × R_parallel / (R1 + R_parallel)
Equivalently: Vout_loaded = Vth × RL / (Rth + RL)
Example (Vin=10V, R1=R2=10k, RL=10k):
  Vth = 5.00 V, Rth = 5.00 kOhm
  Vout_loaded = 5.00 × 10k / (5k + 10k) = 3.33 V  (-33.3% error!)`,
      bullets: [
        {
          lead: 'Stiff Divider Sizing: ',
          body: 'Lower total divider resistance until Rth is at least 10x smaller than the minimum expected RL, trading quiescent current against output voltage stability.',
        },
        {
          lead: 'Active Buffering When Power Is Tight: ',
          body: 'When battery life prohibits wasting milliamps in low-value divider legs, keep R1 and R2 high (for example 100 kOhm each) and buffer Vout through a unity-gain op-amp voltage follower before driving heavy loads.',
        },
        {
          lead: 'ADC Input Leakage & Sampling Cap: ',
          body: 'Microcontroller SAR ADCs charge an internal ~10 pF sample-and-hold capacitor during short microsecond acquisition windows. Pairing a high-impedance 1 MOhm divider directly to an ADC pin without a small 10 nF bypass capacitor causes transient voltage droop.',
        },
      ],
    },
    {
      heading: '3. Power Dissipation, Resistor Tolerance, and Noise Budget',
      paragraphs: [
        'Never blindly choose tiny resistors just to force low output impedance. In a 24 V automotive or industrial rail, selecting R1 = R2 = 100 Ohm forces I_div = 120 mA continuous current. Each resistor must dissipate P = I^2 * R = 1.44 W continuously—destroying standard 0.25 W axial or 0603 SMD parts in seconds while wasting nearly 2.9 W of battery heat.',
        'At the opposite extreme, megaohm dividers amplify Johnson-Nyquist thermal noise and become sensitive to board flux contamination and op-amp input bias currents. If an op-amp draws 500 nA of input bias current out of a 1 MOhm Thevenin resistance node, it adds a 0.5 V systematic DC offset error. For typical 3.3 V to 12 V signal conditioning, keeping parallel impedance Rth between 1 kOhm and 20 kOhm hits the sweet spot between thermal stability, immunity to stray PCB leakage, and milliamp economy.',
        'Equally critical in instrumentation is resistor tolerance stacking. With standard +/-5% carbon film resistors, worst-case divider ratio error approaches nearly +/-10% when R1 drifts high (+5%) while R2 drifts low (-5%). Moving to 1% metal film resistors tightens worst-case midpoint ratio drift to under +/-2%.',
      ],
      formulaBlock: `Power per resistor: P_R1 = I_div² × R1,   P_R2 = I_div² × R2
Worst-case high ratio error: Vmax = Vin × (R2*(1+tol)) / (R1*(1-tol) + R2*(1+tol))
Worst-case low ratio error:  Vmin = Vin × (R2*(1-tol)) / (R1*(1+tol) + R2*(1-tol))`,
    },
    {
      heading: '4. Stepping Through NodeSim Verification',
      paragraphs: [
        'Click Simulate Live Circuit above to load NodeSim\'s pre-wired 10 V resistive divider (R1 = 10 kOhm, R2 = 10 kOhm) directly into the ngspice canvas. Run a DC Operating Point (.op) simulation first and confirm that the midpoint voltage probe reads exactly 5.000 V while branch current is 500 uA.',
        'Next, pull a third resistor RL = 10 kOhm from the Passives sidebar and wire it from the midpoint node to ground, mirroring a loaded sensor stage. Re-run .op and watch the probe immediately plummet to 3.333 V—matching our Thevenin hand calculation down to the fourth significant digit. Finally, sweep R1 across a DC sweep or adjust RL to 1 MOhm to verify how stiffness restores accuracy.',
      ],
    },
  ],
  bomRows: [
    { part: 'V1 (DC Supply)', value: '10 V', role: 'Primary regulated DC rail feeding the top of the divider ladder' },
    { part: 'R1 (Upper Resistor)', value: '10 kOhm', role: 'Sets upper voltage drop and limits quiescent branch current' },
    { part: 'R2 (Lower Resistor)', value: '10 kOhm', role: 'Sets 50% target ratio (5.00 V open-circuit) referenced to ground' },
    { part: 'RL (Optional Test Load)', value: '10 kOhm – 1 MOhm', role: 'Added experimentally to measure loading sag vs Thevenin impedance' },
  ],
  waveformRows: [
    { probeNode: 'Vout (Unloaded)', analysis: 'DC Operating Point (.op)', expected: '5.000 V flat DC', meaning: 'Exact 50% split with R1 = R2 = 10 kOhm and zero load current' },
    { probeNode: 'Vout (RL = 10 kOhm)', analysis: 'DC Operating Point (.op)', expected: '3.333 V flat DC', meaning: 'Demonstrates 33.3% loading error when RL approaches Rth (5 kOhm)' },
    { probeNode: 'Vout (RL = 1 MOhm)', analysis: 'DC Operating Point (.op)', expected: '4.975 V flat DC', meaning: 'Less than 0.5% sag once load resistance exceeds 100 * Rth' },
    { probeNode: 'I(R1) Quiescent Current', analysis: 'DC Operating Point (.op)', expected: '0.50 mA unloaded', meaning: 'Confirms safe 2.5 mW power dissipation per quarter-watt resistor' },
  ],
  troubleshootingTips: [
    {
      symptom: 'Output voltage reads nearly Vin (10 V) instead of divided value',
      fix: 'Check that the bottom terminal of R2 is explicitly connected to a Ground symbol. Floating nodes prevent return current in SPICE and trigger singular-matrix errors or rail lockup.',
    },
    {
      symptom: 'Measured output drops drastically when connected to an op-amp or transistor',
      fix: 'Inspect the downstream stage input impedance. A BJT base divider or inverting op-amp input resistor acts directly as RL in parallel with R2; reduce R1/R2 or insert a voltage follower buffer.',
    },
    {
      symptom: 'Real bench circuit gets hot despite matching simulated voltages',
      fix: 'SPICE resistors do not burn out at excessive wattage unless power checks are performed. Compute V^2 / R on R1 and R2 to verify neither exceeds 50% of its package rating (e.g., 125 mW for a 1/4 W part).',
    },
  ],
  exercises: [
    'Modify R1 and R2 in NodeSim to step down a 12.0 V automotive battery supply to an exact 3.30 V microcontroller ADC input using standard E12 or E24 resistor values while keeping Rth <= 5 kOhm.',
    'Connect a 2.2 kOhm load across your 3.30 V divider, record the loaded voltage drop, then insert a Unity-Gain Op-Amp Voltage Follower between the divider and RL to verify full restoration to 3.30 V.',
    'Swap DC Source V1 for a 1 kHz AC Sine Source plus 5 V DC offset and place a 10 nF bypass capacitor across R2 to observe high-frequency noise filtering alongside DC voltage division.',
  ],
  relatedLinks: [
    { to: '/tools/voltage-divider', label: 'Voltage Divider Calculator' },
    { to: '/circuits/voltage-divider', label: 'Voltage Divider Template' },
    { to: '/tutorials/voltage-follower', label: 'Voltage Follower Buffer' },
    { to: '/tutorials/wheatstone-bridge', label: 'Wheatstone Bridge' },
    { to: '/tutorials/rc-circuit', label: 'RC Low-Pass Filter' },
  ],
};

export default function VoltageDividerTutorial() {
  return <TutorialLayout spec={SPEC} />;
}

import React from 'react';
import { TutorialLayout, type TutorialPageSpec } from '../../components/TutorialLayout';

const SPEC: TutorialPageSpec = {
  slug: 'wheatstone-bridge',
  title: 'Wheatstone Bridge Circuit Tutorial | Strain Gauge & Null Balance — NodeSim',
  description:
    'Master Wheatstone bridge precision measurements with interactive SPICE simulation. Learn balance equation R1/R2 = R3/R4, quarter-bridge ΔR sensitivity linearization, strain gauge/RTD sensing, and differential readout.',
  h1: 'Wheatstone Bridge Tutorial: Null Balance, Strain Gauges & Differential Readout',
  category: 'Sensors & Instrumentation',
  difficulty: 'Beginner',
  readTime: '11 min read',
  updatedLabel: 'November 2026',
  leadSummary:
    'Try detecting a 0.1% resistance shift in a 120 Ohm foil strain gauge glued onto a flexing steel beam using a simple series divider: a 1 millivolt change disappears invisibly beneath a 2.500 V DC pedestal and drifts wildly whenever battery voltage drops 1%! Invented by Samuel Hunter Christie and popularized by Sir Charles Wheatstone in 1843, the four-resistor diamond bridge solves both problems brilliantly by sitting two parallel voltage dividers back-to-back and measuring exclusively the difference across their midpoints. At balance, bridge differential voltage vanishes cleanly to 0.0000 V; the tiniest fractional sensor shift immediately produces a sharp, bipolar differential signal ready for precision amplification. In this guide you will derive both exact and linearized quarter-bridge equations and test balanced vs unbalanced bridges in NodeSim.',
  diagramCaption:
    'Four-arm Wheatstone diamond measuring differential node voltage (Va - Vb) between left reference leg and right sensor leg.',
  keywords: [
    'wheatstone bridge tutorial',
    'wheatstone bridge balance equation',
    'strain gauge bridge formula',
    'quarter half full wheatstone bridge',
    'SPICE wheatstone bridge simulator',
    'unbalanced bridge differential voltage',
  ],
  sections: [
    {
      heading: '1. Twin-Divider Physics & the Zero-Null Balance Condition',
      paragraphs: [
        'View the Wheatstone diamond without getting intimidated by tilted geometry: it is literally just two simple two-resistor voltage dividers (Left leg R1 over R2 producing midpoint V_A, and Right leg R3 over sensor R4 producing midpoint V_B) energized by the exact same excitation source V_ex.',
        'At balance, midpoint V_A equals midpoint V_B identically, yielding differential bridge voltage V_diff = V_A − V_B = 0.0000 V. Equating both voltage-divider ratios immediately proves the famous cross-product symmetry rule: (R2 / (R1 + R2)) = (R4 / (R3 + R4)), simplifying cleanly to R1 × R4 = R2 × R3 (or R1 / R2 = R3 / R4). Notice something magical about null balance: whether supply voltage V_ex fluctuates at 5.0 V, 9.0 V, or noisy 3.7 V battery sag, 0 × V_ex remains stubbornly zero—making bridge null measurements immune to excitation drift!',
      ],
      formulaBlock: `Left Midpoint Voltage:  V_A = V_ex × R2 / (R1 + R2)
Right Midpoint Voltage: V_B = V_ex × R4 / (R3 + R4)
Bridge Output Output:   V_out = V_A − V_B = V_ex × [ R2/(R1+R2) − R4/(R3+R4) ]
Balance Null Criterion: V_out = 0  ⇔  R1 / R2 = R3 / R4   (i.e. R1 × R4 = R2 × R3)`,
      formulaNote:
        'Using identical nominal arms R1 = R2 = R3 = R_sensor = 10 kΩ keeps V_A = V_B = V_ex / 2 symmetrically across temperature when matched.',
    },
    {
      heading: '2. Quarter-Bridge, Half-Bridge & Full-Bridge Sensitivity Formulas',
      paragraphs: [
        'Modern digital load cells, RTD thermometer probes, and MEMS pressure sensors intentionally run the bridge slightly OUT of balance and digitize V_out directly rather than twisting manual dial potentiometers. Suppose all four arms begin equal at value R except one active sensor element (Quarter-Bridge) shifting by small fraction R + ΔR.',
        'Expanding the exact difference equation for tiny shifts (|ΔR| << R) reveals why bridge geometry dominates instrumentation: quarter-bridge output equals approximately (V_ex / 4) × (ΔR / R) cleanly without that noisy V_ex / 2 DC pedestal! Doubling active gauges opposing in sign (Half-Bridge—top pulling +ΔR while bottom compresses −ΔR) doubles output linearly to (V_ex / 2) × (ΔR / R) with zero nonlinearity error, while a 4-gauge Full-Bridge hits 4x quarter-bridge gain plus automatic ambient thermal cancellation!',
      ],
      formulaBlock: `Quarter-Bridge (R4 = R + ΔR):
  Exact Output:   V_out = −V_ex × [ ΔR / (4R + 2ΔR) ]
  Small-Signal (ΔR << R): V_out ≈ −V_ex × (ΔR / (4R))
Half-Bridge (Differential +ΔR, −ΔR):  V_out = V_ex × (ΔR / (2R))   (strictly linear!)
Full-Bridge (Four Active Arms):       V_out = V_ex × (ΔR / R)       (4x sensitivity!)
Worked Example (V_ex = 10 V, R = 1 kΩ, ΔR = +50 Ω):
  V_out = −10 × (50 / 4100) = −121.95 mV differential signal`,
      bullets: [
        {
          lead: 'Check Three-Wire Lead Compensation for Remote Pt100 RTDs: ',
          body: 'Running 10 meters of copper wire out to a single sensor adds cable resistance purely into R4, creating false offset errors! Three-wire bridges route one lead into opposing leg R3 so matched copper cable resistance cancels symmetrically.',
        },
        {
          lead: 'Avoid Loading the Bridge Midpoints With Low-Z Meters: ',
          body: 'An unbalanced 10 kOhm bridge presents a 10 kOhm differential source impedance across V_A−V_B. Feed V_A and V_B into high-impedance instrumentation buffers or an op-amp difference amplifier before digitizing.',
        },
      ],
    },
    {
      heading: '3. Nulling Techniques, Unknown Resistor Determination & Thermal Drift',
      paragraphs: [
        'In classical metrology, placing a precision calibrated variable decade box on R3 while wiring an unknown resistor on R4 lets a sensitive microammeter galvanometer (or NodeSim differential voltmeter probe) between V_A and V_B find unknown value Rx down to 0.01% accuracy without needing an ultra-stable reference voltage source—just null the bridge needle cleanly at 0.000 V and multiply Rx = R3 × (R2 / R1).',
        'In embedded self-heating pitfalls, beware driving tiny 120 Ohm strain gauges with 12 V excitation! Pushing 50 mA through each strain leg warms the gauge foil unevenly against its carrier epoxy—creating creeping fake strain drift. Keep excitation current sensible (typically 2.5 V to 5.0 V across bridges or pulsed excitation) to preserve microstrain stability.',
      ],
    },
    {
      heading: '4. Simulating Balanced vs Perturbed Bridges in NodeSim',
      paragraphs: [
        'Click Simulate Live Circuit to launch NodeSim\'s pre-wired unbalanced Wheatstone bridge directly into ngspice. Run DC Operating Point (.op) first: compare node voltages cleanly across left leg V_A and right leg V_B—watching exact differential voltage V(A) − V(B) reflect the perturbed resistor ratio mathematically.',
        'Now edit the perturbed sensor resistor back cleanly to exact symmetry matching its neighbor (making R1/R2 = R3/R4) and re-run .op: observe differential output drop instantaneously to 0.000000 V regardless of V_ex source voltage!',
      ],
    },
  ],
  bomRows: [
    { part: 'V_ex (Bridge Excitation)', value: '10 V DC', role: 'Energizes twin parallel divider branches evenly' },
    { part: 'R1, R2 (Reference Leg)', value: '10 kOhm / 10 kOhm', role: 'Fixes rock-steady half-supply midpoint potential V_A = V_ex / 2' },
    { part: 'R3 (Upper Right Arm)', value: '10 kOhm', role: 'Completes upper balance arm paired above active sensing element' },
    { part: 'R4 (Active Sensor / Rx)', value: '10 kOhm → 10.5 kOhm', role: 'Thermistor, strain gauge, or unknown resistor shifting midpoint V_B' },
    { part: 'RL / Meter (Optional)', value: 'High-Z Probe', role: 'Measures clean differential imbalance voltage V_A − V_B without bridge sag' },
  ],
  waveformRows: [
    { probeNode: 'V_A − V_B (Balanced)', analysis: 'DC Operating (.op)', expected: '0.000000 V exact difference', meaning: 'Verifies R1/R2 = R3/R4 condition holds independently of supply magnitude' },
    { probeNode: 'V_A − V_B (+5% ΔR4)', analysis: 'DC Operating (.op)', expected: '≈ −121.95 mV on 10 V rail', meaning: 'Matches exact formula -Vex * ΔR / (4R + 2ΔR) cleanly' },
    { probeNode: 'I(R1) + I(R3) Excitation Draw', analysis: 'DC Operating (.op)', expected: '1.00 mA total (10k arms at 10 V)', meaning: 'Confirms minimal sensor self-heating (~2.5 mW per arm)' },
  ],
  troubleshootingTips: [
    {
      symptom: 'Differential probe returns a giant single-ended 5 V instead of millivolts',
      fix: 'Probing strictly between node V_A and Ground displays common-mode 5.0 V! Always display differential difference V(A) − V(B) (or wire a differential amp) across the bridge center taps.',
    },
    {
      symptom: 'Measured imbalance shrinks heavily when connected to a basic op-amp subtractor',
      fix: 'A single-op-amp difference circuit with 10 kOhm input resistors loads a 10 kOhm bridge asymmetrically! Bump difference-amp input resistors up >= 100 kOhm or precede both taps with Unity-Gain Buffers.',
    },
    {
      symptom: 'Bridge drifts linearly even with steady force applied',
      fix: 'Sensor resistance R is heating up due to excessive excitation current! Lower excitation V_ex or raise nominal bridge resistance to minimize I²R temperature shifts.',
    },
  ],
  exercises: [
    'Tune R4 back to exact symmetry in NodeSim to hit a perfect 0.000 V differential null, then test changing V_ex from 10 V to 3.3 V—confirming null stability remains exact.',
    'Perturb R4 by +1%, +5%, and +20% cleanly in NodeSim and plot actual V_diff against linear approximation V_ex*(ΔR/4R) to witness quarter-bridge compression nonlinearity past 5%.',
    'Connect NodeSim\'s balanced Wheatstone taps into an op-amp Differential Amplifier stage with 10x gain (100k/10k) and verify millivolt sensor shifts scale cleanly up to full volts.',
  ],
  relatedLinks: [
    { to: '/tutorials/voltage-divider', label: 'Voltage Divider Theory' },
    { to: '/tutorials/differential-amplifier', label: 'Differential Amp (Bridge Readout)' },
    { to: '/tutorials/voltage-follower', label: 'Unity-Gain Buffer' },
    { to: '/tools/voltage-divider', label: 'Divider Calculator' },
    { to: '/tutorials/rc-circuit', label: 'Sensor Noise Filtering' },
  ],
};

export default function WheatstonesBridgeTutorial() {
  return <TutorialLayout spec={SPEC} />;
}

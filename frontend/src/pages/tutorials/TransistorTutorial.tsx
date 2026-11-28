import React from 'react';
import { TutorialLayout, type TutorialPageSpec } from '../../components/TutorialLayout';

const SPEC: TutorialPageSpec = {
  slug: 'transistor-amplifier',
  title: 'Transistor Amplifier Simulation | Common Emitter BJT Tutorial — NodeSim',
  description:
    'Design and simulate a voltage-divider biased NPN common-emitter BJT amplifier online. Calculate DC Q-point IC/VCE, small-signal gain Av ≈ -gm*(Rc||RL), emitter degeneration stability, and observe clipping.',
  h1: 'BJT Common-Emitter Amplifier Tutorial: Biasing, Q-Point & Small-Signal Gain',
  category: 'BJT Analog Design',
  difficulty: 'Intermediate',
  readTime: '13 min read',
  updatedLabel: 'November 2026',
  leadSummary:
    'Before monolithic op-amps dominated low-frequency signal processing, discrete bipolar junction transistors formed every radio front-end, microphone preamp, and audio driver stage—and BJTs still rule high-speed low-noise RF and precision current stages today. Wiring an NPN 2N3904 in common-emitter topology delivers strong voltage gain alongside 180-degree phase inversion, provided you anchor its DC operating point (Q-point) against wild unit-to-unit beta variations and temperature drift. In this guide you will compute a rock-solid voltage-divider bias Q-point, derive small-signal hybrid-pi gain with and without emitter bypass capacitors, and test headroom clipping live in NodeSim.',
  diagramCaption:
    'Voltage-divider biased NPN common-emitter amplifier with coupling capacitors Cin/Cout and bypassed emitter degeneration.',
  keywords: [
    'common emitter amplifier tutorial',
    'BJT voltage divider biasing',
    'NPN transistor amplifier gain formula',
    'transistor Q point calculation',
    'SPICE BJT amplifier simulation',
    '2N3904 common emitter simulator',
  ],
  sections: [
    {
      heading: '1. Four-Resistor Voltage-Divider Biasing (Beta-Independent Q-Point)',
      paragraphs: [
        'Novice builders often bias an NPN base using a single resistor down from Vcc. That shortcut fails disastrously in real hardware because transistor current gain beta (h_FE) varies anywhere from 100 to 300 even among parts from the same tape reel—and rises smoothly with heat, sliding collector current right into saturation!',
        'Adding base divider R1/R2 alongside emitter stabilization resistor RE establishes strong DC negative feedback. When divider current flows roughly 10x heavier than base current I_B, Thevenin voltage V_B locks steadily regardless of beta. Emitter sits at V_E = V_B − 0.7 V, fixing I_E ≈ I_C = V_E / RE independently of beta! Placing collector resistor RC so quiescent V_CE sits safely around half the supply rail (V_CE ≈ Vcc / 2) maximizes symmetrical upward and downward AC voltage swing.',
      ],
      formulaBlock: `Stiff Divider Base Voltage: V_B ≈ Vcc × R2 / (R1 + R2)
Emitter DC Voltage:  V_E = V_B − 0.7 V
Collector Current:   I_C ≈ I_E = V_E / RE   (independent of β!)
Quiescent Drop:      V_CE = Vcc − I_C × (RC + RE)
Thermal Transconductance: gm = I_C / V_T   (V_T ≈ 25.85 mV at 300 K)
Worked Example (I_C = 2 mA): gm ≈ 0.002 / 0.02585 ≈ 77.4 mS (r_e ≈ 12.9 Ω)`,
      formulaNote:
        'Check stiffness ratio: ensure R1 || R2 stays below β_min × RE / 10 so base current loads V_B negligibly.',
    },
    {
      heading: '2. Small-Signal AC Gain: Unbypassed vs Bypassed Emitter',
      paragraphs: [
        'Why do two nearly identical common-emitter schematics deliver wildly different gains—one yielding gain −4.5 and the next roaring at −150? Everything hinges on whether emitter bypass capacitor CE shunts RE at signal frequencies. When CE is absent, AC emitter current develops negative feedback across unbypassed RE, locking small-signal gain cleanly at Av ≈ −(RC || RL) / (r_e + RE). With RC = 2.2 kOhm, RL = 10 kOhm, and RE = 470 Ohm, gain stays gentle, ultra-linear, and predictable at roughly −3.7.',
        'Installing electrolytic bypass capacitor CE (typically 10 uF to 100 uF) shorts the emitter cleanly to AC ground while keeping DC feedback RE intact for thermal stability. Now AC gain jumps cleanly to −gm × (RC || RL) = −(RC || RL) / r_e! Using that same collector network at I_C = 2 mA (r_e ≈ 13 Ohm), gain skyrockets above −135—while also making small-signal distortion steeper above roughly 10 mV peak base drive.',
      ],
      formulaBlock: `Unbypassed Emitter Gain: Av ≈ −(RC || RL) / (r_e + RE)
Bypassed Emitter Gain:   Av = −gm × (RC || RL) = −(RC || RL) / r_e
Input Impedance (Bypassed): Z_in = R1 || R2 || (β · r_e)
Output Coupling Pole: f_low ≈ 1 / (2 × π × Cout × (RC + RL))`,
      bullets: [
        {
          lead: 'Partial Emitter Degeneration Compromise: ',
          body: 'Split RE into unbypassed Re1 (e.g., 47 Ohm) plus bypassed Re2 (470 Ohm) to trade excess open gain for cleaner linearity and wide predictable bandwidth.',
        },
        {
          lead: 'Why Coupling Caps Cin and Cout Are Essential: ',
          body: 'Input capacitor Cin blocks external source DC from pulling down divider voltage V_B, while Cout strips the high quiescent collector DC offset (~Vcc/2) before driving downstream grounded loads.',
        },
      ],
    },
    {
      heading: '3. Cutoff & Saturation Clipping Waveforms',
      paragraphs: [
        'Drive the bypassed common-emitter base slightly too hard—say 100 mVpk on a gain −100 stage—and symmetric distortion splits cleanly by supply physics. On negative input swings, base current shuts OFF completely and collector voltage clamps cleanly upward against Vcc (cutoff clipping on positive half-peaks).',
        'On positive input swings, collector current surges downward until V_CE hits V_CE(sat) ≈ 0.2 V against the emitter voltage (saturation clipping on bottom troughs). Moreover, exponential BJT base-emitter junctions compress positive half-peaks earlier than negative ones when unbypassed degeneration is missing, giving raw overdriven BJT amps their characteristic asymmetric harmonic signature.',
      ],
    },
    {
      heading: '4. Probing Q-Point & AC Gain Inside NodeSim',
      paragraphs: [
        'Launch the pre-wired 2N3904 common-emitter amplifier inside NodeSim and run DC Operating Point (.op) first. Inspect the printed node table: confirm V_B sits roughly 0.65 V–0.70 V above V_E and verify V_CE rests comfortably in the middle third of Vcc (active forward region, strictly V_CE > 1 V).',
        'Switch to Transient (.tran) across 5 ms with a tiny 10 mVpk 1 kHz AC source: compare input sine trace Vin against output trace V_RL. Notice the clean large inverted sinusoid 180 degrees out of phase! Raise AC amplitude gradually from 10 mV to 100 mV to watch cutoff vs saturation asymmetry develop directly in real time.',
      ],
    },
  ],
  bomRows: [
    { part: 'Q1 (NPN BJT)', value: '2N3904', role: 'General-purpose NPN amplifying transistor operating in forward active mode' },
    { part: 'R1 / R2 (Base Divider)', value: '47 kOhm / 10 kOhm', role: 'Anchors steady DC base voltage (~2.1 V on 12 V rail)' },
    { part: 'Rc / Re (Collector & Emitter)', value: '2.2 kOhm / 470 Ohm', role: 'Sets quiescent current (~3 mA) and AC output load slope' },
    { part: 'Ce (Emitter Bypass)', value: '47 uF', role: 'Shorts emitter AC signal to ground boosting AC gain while keeping DC stability' },
    { part: 'Cin / Cout (Coupling Caps)', value: '10 uF', role: 'Isolates DC Q-point bias from AC signal source and 10 kOhm output load' },
  ],
  waveformRows: [
    { probeNode: 'V(Q1_Base), V(Q1_Emitter)', analysis: 'DC Operating (.op)', expected: 'V_B - V_E ≈ 0.65 V – 0.72 V', meaning: 'Confirms forward-biased base-emitter junction in active mode' },
    { probeNode: 'V(Q1_Collector)', analysis: 'DC Operating (.op)', expected: '~5 V to 7 V (on 12 V rail)', meaning: 'Balanced mid-rail Q-point giving healthy swing before saturation/cutoff' },
    { probeNode: 'Vout (Across RL)', analysis: 'Transient (.tran)', expected: 'Large inverted 1 kHz sine wave', meaning: 'Demonstrates 180-degree phase shift and >20 dB small-signal amplification' },
    { probeNode: 'Vout (Vin = 100 mV)', analysis: 'Transient (.tran)', expected: 'Flat-clipped top/bottom saturation peaks', meaning: 'Illustrates BJT headroom overload beyond linear active swing' },
  ],
  troubleshootingTips: [
    {
      symptom: 'Output amplitude stays near zero with V_C hovering right at Vcc (12 V)',
      fix: 'Transistor is in Cutoff (V_B too low or open emitter resistor). Verify R1/R2 sets V_B comfortably above 1.2 V and RE connects cleanly to GND.',
    },
    {
      symptom: 'Collector voltage collapses to <1 V DC and gain vanishes',
      fix: 'Transistor slammed into Saturation! Either I_C * RC exceeds Vcc or base divider R1 is too low—increase RC dissipation margin or shrink R2 / raise RE.',
    },
    {
      symptom: 'Simulated sine gain matches unbypassed -4x even though Ce is placed',
      fix: 'Check Ce value vs signal frequency! At 1 kHz, 1 uF has reactance ~159 Ohm (adding to r_e and killing gain); ensure Ce >= 22 uF to 100 uF so X_Ce << r_e.',
    },
  ],
  exercises: [
    'Delete emitter bypass capacitor Ce temporarily in NodeSim and re-run Transient to observe clean drop in gain alongside improved linearity.',
    'Increase Vin amplitude smoothly until the bottom sine trough flattens cleanly at saturation voltage, recording maximum undistorted output Vpp.',
    'Run AC Sweep (.ac) from 1 Hz to 10 MHz to map out both the low-frequency Cin/Cout roll-off pole and high-frequency Miller capacitance roll-off.',
  ],
  relatedLinks: [
    { to: '/circuits/common-emitter-amplifier', label: 'Common-Emitter Lab Page' },
    { to: '/tutorials/darlington-pair', label: 'Darlington High-Gain Stage' },
    { to: '/tutorials/differential-amplifier', label: 'BJT Differential Pair' },
    { to: '/tutorials/inverting-op-amp', label: 'Inverting Op-Amp' },
    { to: '/tutorials/mosfet-switch', label: 'MOSFET Switch' },
  ],
};

export default function TransistorTutorial() {
  return <TutorialLayout spec={SPEC} />;
}

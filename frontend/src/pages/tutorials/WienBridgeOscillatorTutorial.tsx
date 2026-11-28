import React from 'react';
import { TutorialLayout, type TutorialPageSpec } from '../../components/TutorialLayout';

const SPEC: TutorialPageSpec = {
  slug: 'wien-bridge-oscillator',
  title: 'Wien Bridge Oscillator Tutorial — Barkhausen Criterion, Gain & AGC | NodeSim',
  description:
    'Complete Wien Bridge sine-wave oscillator tutorial with interactive SPICE simulation. Derive f = 1/(2πRC) and loop gain |Av| >= 3 from Barkhausen phase/magnitude rules, plus diode automatic gain control.',
  h1: 'Wien Bridge Oscillator Tutorial: Barkhausen Criterion, Gain of 3 & Sine Purity',
  category: 'Oscillators & Signal Sources',
  difficulty: 'Advanced',
  readTime: '13 min read',
  updatedLabel: 'November 2026',
  leadSummary:
    'While a Schmitt trigger or 555 timer easily produces harmonic-rich square and triangle waves, precision audio testing, LVDT excitation, and impedance bridges demand a pure, low-distortion sine wave without bulky inductors. Built around a clever lead-lag RC frequency bridge tied across a non-inverting operational amplifier, the Wien Bridge oscillator generates clean sinusoidal frequencies from sub-1 Hz audio up past 1 MHz using only matched resistors and capacitors. In this tutorial you will derive the exact transfer fraction beta = 1/3 at zero phase shift, prove why closed-loop non-inverting gain must sit tightly around 3.00, inspect soft diode amplitude stabilization (AGC), and watch self-oscillation build up live inside NodeSim.',
  diagramCaption:
    'Wien Bridge series-parallel RC lead-lag feedback path driving non-inverting gain stage (Av = 1 + Rf/Rg >= 3).',
  keywords: [
    'wien bridge oscillator tutorial',
    'wien bridge formula gain 3',
    'Barkhausen criterion oscillator',
    'sine wave op amp oscillator',
    'wien bridge diode AGC stabilization',
    'SPICE wien bridge simulation',
  ],
  sections: [
    {
      heading: '1. Barkhausen Criterion & the Lead-Lag RC Feedback Bridge',
      paragraphs: [
        'For any linear feedback loop to sustain steady sinusoidal oscillation at frequency f_0 without dying out or railing into distortion, Heinrich Barkhausen proved two simultaneous loop conditions must hold: (1) total loop gain magnitude |A_v * beta| must equal unity (1.00), and (2) total phase shift around the loop must equal 0 degrees (or an integer multiple of 360 degrees).',
        'The Wien network wires one series RC branch (R1, C1) feeding a parallel shunt RC branch (R2, C2) connected from Vout back into the non-inverting (+) terminal of an op-amp. Because a non-inverting op-amp introduces zero phase inversion (0 degrees) in its flat band, oscillation occurs exclusively at the unique frequency f_0 where the RC lead-lag network itself passes 0 degrees phase shift. Using matched values R1 = R2 = R and C1 = C2 = C makes complex impedance algebra remarkably symmetric.',
      ],
      formulaBlock: `Series Branch Impedance:   Z_s = R + 1 / (jωC)
Parallel Branch Impedance: Z_p = R || (1 / (jωC)) = R / (1 + jωRC)
Feedback Ratio: β(jω) = Z_p / (Z_s + Z_p) = 1 / (3 + j(ωRC − 1/(ωRC)))
Zero Phase Shift Occurs When Imaginary Term Vanishes:
  ω₀RC = 1 / (ω₀RC)  ⇒  ω₀ = 1 / (RC)  ⇒  f₀ = 1 / (2 × π × R × C)
Transfer Attenuation At Resonance: β(jω₀) = 1 / 3  (phase = 0°)`,
      formulaNote:
        'Using matched 10 kOhm resistors and 10 nF capacitors sets target sine oscillation cleanly at f0 = 1 / (2 * pi * 10k * 10n) = 1.5915 kHz.',
    },
    {
      heading: '2. Why Closed-Loop Amplifier Gain Must Sit Exactly at 3.00',
      paragraphs: [
        'At resonant frequency f_0, the Wien bridge attenuates signal amplitude cleanly down to one-third (beta = 1/3). Satisfying Barkhausen loop unity |A_v * beta| = 1 therefore forces non-inverting op-amp gain A_v = 1 + (Rf / Rg) to equal exactly 3.00—meaning Rf / Rg = 2.00 precisely.',
        'Here lies the classic catch every builder encounters in the lab. If component tolerances yield Rf / Rg = 1.98 (gain = 2.98), total loop gain falls slightly below 1.00 and oscillations decay flat to zero. Conversely, if resistor tolerance yields Rf / Rg = 2.05 (gain = 3.05), thermal noise triggers self-oscillation reliably, yet the growing sine wave expands exponentially every cycle until smashing straight into the op-amp power supply rails—clipping a pure sine into an ugly trapezoidal wave!',
      ],
      bullets: [
        {
          lead: 'Startup Margin Requirement: ',
          body: 'Designers deliberately choose initial small-signal non-inverting gain just above 3 (typically 3.05 to 3.2) so oscillations self-start briskly on power-up rather than stalling.',
        },
        {
          lead: 'Why Automatic Gain Control (AGC) Is Mandatory: ',
          body: 'Once amplitude reaches a safe clean peak (say +/-2 V to +/-5 V), a non-linear feedback element—traditionally an incandescent tungsten bulb like Bill Hewlett\'s 1939 audio oscillator, or modern antiparallel diodes / JFET—must smoothly drop gain back to exactly 3.000.',
        },
      ],
    },
    {
      heading: '3. Soft Amplitude Limiting Using Antiparallel Diodes',
      paragraphs: [
        'Replacing upper resistor Rf with a split series network—say Rf_base = 18 kOhm plus a parallel combination of 4.7 kOhm and antiparallel 1N4148 silicon diodes across it—provides effortless modern AGC stabilization without fragile lightbulbs. At tiny startup signal amplitudes (millivolts), both diodes remain completely reverse/off-biased, leaving total feedback resistance Rf = 18k + 4.7k = 22.7 kOhm with Rg = 10 kOhm (gain = 3.27 > 3.00). Amplitude balloons rapidly.',
        'As peak voltage across the parallel feedback segment exceeds ~0.6 V, the 1N4148 diodes smoothly begin conducting near waveform peaks, dynamically shunting the 4.7 kOhm segment down until average cycle gain touches precisely 3.000. Soft diode conduction preserves clean Total Harmonic Distortion (typically under 1–2% THD) well away from harsh supply-rail clipping.',
      ],
      formulaBlock: `Small-Signal Startup Gain (Diodes OFF): A_start = 1 + (Rf1 + Rf2) / Rg ≈ 3.27
High-Amplitude Gain (Diodes Conducting): A_clamped = 1 + Rf1 / Rg ≈ 2.80
Equilibrium Settles Cleanly Where Average Effective Gain = 3.000`,
    },
    {
      heading: '4. Launching & Watching Oscillation Startup in NodeSim',
      paragraphs: [
        'Click Simulate Live Circuit above to load NodeSim\'s Wien Bridge oscillator circuit in Transient (.tran) mode. Observe the initial millisecond envelope carefully: you will watch small startup noise ripples amplify cycle by cycle over several milliseconds before settling gracefully into a smooth, steady sinusoidal output at f_0 = 1 / (2 pi R C).',
        'Switch to an AC Frequency Sweep on just the passive RC bridge node if you wish to measure the bandpass peak directly at beta = -9.54 dB (1/3) and zero-degree phase crossover—validating the Barkhausen derivation visually.',
      ],
    },
  ],
  bomRows: [
    { part: 'U1 (Operational Amplifier)', value: 'Universal / TL072 SPICE', role: 'Provides clean non-inverting closed-loop gain slightly above 3x' },
    { part: 'R1, R2 (Wien Bridge Resistors)', value: '10 kOhm matched', role: 'Forms series-parallel RC resonant network setting oscillation frequency' },
    { part: 'C1, C2 (Wien Bridge Caps)', value: '10 nF matched', role: 'Establishes zero-phase frequency f0 = 1/(2πRC) ≈ 1.59 kHz' },
    { part: 'Rg (Gain Ground Resistor)', value: '10 kOhm', role: 'Sets non-inverting gain denominator A = 1 + Rf / Rg' },
    { part: 'Rf + AGC Diodes', value: '20 kOhm – 22 kOhm + 1N4148 pair', role: 'Provides initial startup gain >3 and smooth amplitude regulation' },
  ],
  waveformRows: [
    { probeNode: 'Vout (Startup Window)', analysis: 'Transient (.tran)', expected: 'Exponential growing envelope over 5–15 cycles', meaning: 'Demonstrates loop gain |Av*beta| slightly above 1 initiating oscillation' },
    { probeNode: 'Vout (Steady-State)', analysis: 'Transient (.tran)', expected: 'Clean smooth sine at f0 = 1 / (2πRC)', meaning: 'Automatic gain limiting holds average loop gain tightly at 1.00' },
    { probeNode: 'V_plus (Bridge Output)', analysis: 'Transient (.tran)', expected: 'Exact 1/3 Vout amplitude in zero-degree phase lock', meaning: 'Confirms β(jω0) = 1/3 and zero phase error across feedback leg' },
  ],
  troubleshootingTips: [
    {
      symptom: 'Output stays flat at 0.000 V forever with zero oscillation growth',
      fix: 'Check Rf/Rg ratio first: even Rf = 19.9 kOhm and Rg = 10 kOhm drops gain to 2.99 (<3) and stalls oscillation! Raise Rf slightly to 21 kOhm–22 kOhm or give C1 a tiny initial bias kick (UIC / initial step) in SPICE.',
    },
    {
      symptom: 'Output snaps immediately into a distorted flat-topped square wave',
      fix: 'Closed-loop gain is set too high without soft diode AGC clamping. Keep small-signal gain near 3.1 to 3.3 and add antiparallel diodes across a portion of Rf.',
    },
    {
      symptom: 'Measured frequency deviates noticeably from f = 1/(2πRC)',
      fix: 'Above 50 kHz, op-amp finite Gain-Bandwidth Product adds internal phase lag, shifting zero total phase shift lower than geometric resonance. Use a faster op-amp or lower R/C target frequency.',
    },
  ],
  exercises: [
    'Sweep Rf across 19.5 kOhm, 20.5 kOhm, and 25 kOhm in NodeSim to witness all three regimes: damped decay, pure steady sine, and clipped saturation.',
    'Change R1 and R2 symmetrically from 10 kOhm to 4.7 kOhm and verify simulated frequency climbs proportionally to ~3.39 kHz.',
    'Add antiparallel 1N4148 clamping diodes across a 4.7 kOhm series slice of Rf and measure visibly reduced peak flattening compared to a fixed high-gain resistor.',
  ],
  relatedLinks: [
    { to: '/circuits/wien', label: 'Wien Bridge Lab Template' },
    { to: '/tutorials/colpitts-oscillator', label: 'Colpitts LC Oscillator' },
    { to: '/tutorials/schmitt-trigger', label: 'Schmitt Trigger Oscillator' },
    { to: '/tutorials/op-amp', label: 'Non-Inverting Op-Amp' },
    { to: '/tutorials/active-filter', label: 'Active Sallen-Key Filter' },
  ],
};

export default function WienBridgeOscillatorTutorial() {
  return <TutorialLayout spec={SPEC} />;
}

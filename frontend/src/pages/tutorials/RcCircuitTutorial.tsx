import React from 'react';
import { TutorialLayout, type TutorialPageSpec } from '../../components/TutorialLayout';

const SPEC: TutorialPageSpec = {
  slug: 'rc-circuit',
  title: 'RC Circuit Simulator Online | Time Constant, Step & Bode Tutorial — NodeSim',
  description:
    'Learn how an RC circuit works with interactive ngspice SPICE simulation. Master the RC time constant τ = R×C, exponential capacitor charging and discharging equations, and low-pass filter cutoff frequency fc = 1/(2πRC).',
  h1: 'RC Circuit Tutorial: Time Constant, Transient Step & Low-Pass Bode Analysis',
  category: 'Passive & Filter Theory',
  difficulty: 'Beginner',
  readTime: '10 min read',
  updatedLabel: 'November 2026',
  leadSummary:
    'Every PCB trace, sensor smoothing network, microcontroller reset pin, and audio tone control relies on the physics of a resistor paired with a capacitor. Because capacitor voltage resists instantaneous jumps (i = C·dV/dt), a simple series RC network turns sharp edges into predictable exponential curves in the time domain while rolling off high frequencies smoothly at −20 dB per decade in the frequency domain. In this tutorial you will derive both the transient charging law and AC frequency response from first principles, calculate settling milestones, and inspect live ngspice waveforms inside NodeSim.',
  diagramCaption:
    'First-order series RC low-pass topology paired with exponential 63.2% step response at t = τ = R·C.',
  keywords: [
    'RC circuit tutorial',
    'RC time constant formula',
    'RC low pass filter',
    'capacitor charging equation',
    'RC cutoff frequency fc',
    'online RC circuit simulator',
  ],
  sections: [
    {
      heading: '1. Differential Physics & the Time Constant Tau (τ = R × C)',
      paragraphs: [
        'Consider a DC step source Vin applied at t = 0 across resistor R and initially discharged capacitor C connected to ground. By Kirchhoff\'s Voltage Law, source voltage must split continuously between the resistive drop (i·R) and stored capacitor voltage V_C(t). Substituting the constitutive capacitor current law i(t) = C·(dV_C/dt) creates a clean first-order ordinary differential equation whose natural decay rate depends exclusively on the product τ = R × C.',
        'At t = 0+, an empty capacitor behaves momentarily like a zero-volt short circuit: initial charging current peaks cleanly at I_max = Vin / R while V_C starts at 0 V. As charge accumulates on the plates, voltage opposes the source, gradually throttling current along a negative exponential curve until capacitor voltage settles asymptotically toward Vin. Notice an elegant practical intuition: after 1 time constant (1τ), voltage climbs 63.2% of the step; after 3τ it reaches 95.0%; and engineers treat 5τ (99.3%) as full steady-state completion.',
      ],
      formulaBlock: `KVL Equation: Vin = R·C·(dVc/dt) + Vc(t)
Time Constant: τ = R × C  (seconds = Ohms × Farads)
Step Charging (Vc(0) = 0):    Vc(t) = Vin × (1 − e^(−t / τ))
Step Discharging (Vin = 0):   Vc(t) = V₀  × e^(−t / τ)
Worked Example (R = 10 kΩ, C = 1 µF):
  τ = 10,000 × 0.000001 = 10 ms  →  5τ Settling Time = 50 ms`,
      formulaNote:
        'At t = τ, Vc = Vin·(1 − 1/e) ≈ 0.6321·Vin regardless of supply magnitude.',
    },
    {
      heading: '2. Frequency Domain View: Capacitive Reactance & −3 dB Cutoff',
      paragraphs: [
        'Switching from sharp pulses to steady sinusoidal frequencies flips our analytical perspective using phasor impedance. A capacitor\'s capacitive reactance X_C = 1 / (2·π·f·C) grows tiny as frequency rises and swells toward infinity near DC. When Vout is taken across the grounded capacitor in a resistor-capacitor voltage divider, low frequencies encounter a nearly open capacitor and pass straight through to Vout near unity gain (0 dB). Above the corner frequency f_c where reactance magnitude equals resistance (X_C = R), high frequencies shunt harmlessly into ground.',
        'At the critical cutoff frequency f_c = 1 / (2·π·R·C), series resistor impedance and shunt capacitor reactance contribute equal quadrature magnitudes, causing output amplitude to equal 1 / √2 ≈ 0.7071 of Vin (−3.01 dB power half-point) while phase shifts cleanly backward by −45 degrees. Every tenfold frequency climb (10x) beyond f_c attenuates signal strength by 10x (−20 dB/decade).',
      ],
      formulaBlock: `Complex Transfer Function: H(jω) = Vout/Vin = 1 / (1 + jωRC)
Magnitude: |H(jω)| = 1 / √(1 + (f / fc)²)
Phase Lag: φ(f) = −arctan(f / fc)
Corner Frequency (−3 dB): fc = 1 / (2 × π × R × C)
With R = 1 kΩ, C = 1 µF:  fc = 159.15 Hz  (φ = −45° at 159.15 Hz)`,
      bullets: [
        {
          lead: 'Why Low-Pass vs High-Pass Differs by One Node Swap: ',
          body: 'Measure across capacitor C to build a low-pass filter that integrates high-frequency noise away; swap component positions and probe across grounded resistor R to create a DC-blocking high-pass filter with +20 dB/dec sub-cutoff slope.',
        },
        {
          lead: 'PWM-to-Analog DAC Trick: ',
          body: 'Microcontrollers convert digital PWM into steady DC control voltages simply by wiring an RC low-pass network whose cutoff f_c is 20x to 50x lower than the PWM switching rate.',
        },
      ],
    },
    {
      heading: '3. Practical Capacitor & Resistor Selection Pitfalls',
      paragraphs: [
        'Selecting theoretical pairs on paper rarely ends there. Attempting a 1 Hz audio or sensor filter with R = 10 MOhm and C = 16 nF invites surface humidity leakage and amplifier input bias errors to corrupt your DC baseline. Conversely, forcing R = 10 Ohm and C = 16 mF to get 1 Hz draws amperes of transient inrush current straight out of delicate op-amp pins.',
        'Keep filter resistors comfortably between 1 kOhm and 100 kOhm whenever possible and adjust film or C0G/NP0 ceramic capacitance accordingly. Also note that high-K X7R/Y5V multilayer ceramics suffer severe DC bias capacitance droop—losing 30% to 70% of nominal capacitance at rated voltage—whereas polypropylene film or C0G/NP0 ceramics maintain rock-steady cutoff accuracy across temperature and DC bias.',
      ],
    },
    {
      heading: '4. Inspecting Time & Bode Waveforms in NodeSim',
      paragraphs: [
        'Press Simulate Live Circuit above to load NodeSim\'s pre-wired RC network (1 kOhm and 1 uF driven in AC / Transient). Run AC Sweep (.ac) from 1 Hz to 100 kHz first and drag the graph cursor directly onto −3.0 dB to read 159 Hz right off the screen alongside the −45-degree phase intersection.',
        'Next, change the input source to a 0–5 V Pulse generator at 100 Hz (10 ms period) and switch to Transient (.tran) across 15 ms: inspect exponential step charging toward 5.0 V and measure 63.2% crossing time (3.16 V) directly against τ = 1 ms.',
      ],
    },
  ],
  bomRows: [
    { part: 'Vin (AC / Pulse Source)', value: '1 Vpk AC or 0–5 V Pulse', role: 'Drives steady sinusoidal Bode sweep or step edge transient excitation' },
    { part: 'R1 (Series Resistor)', value: '1 kOhm', role: 'Controls charging current limit and anchors filter corner impedance' },
    { part: 'C1 (Shunt Capacitor)', value: '1 uF', role: 'Integrates charge current and bypasses high frequencies to ground' },
    { part: 'GND Reference', value: '0 V', role: 'Essential SPICE reference return path closing the loop' },
  ],
  waveformRows: [
    { probeNode: 'Vout (AC Gain dB)', analysis: 'AC Sweep (.ac)', expected: '0 dB flat below 100 Hz; -3.01 dB at 159 Hz', meaning: 'Confirms exact single-pole cutoff frequency fc = 1/(2πRC)' },
    { probeNode: 'Phase(Vout)', analysis: 'AC Sweep (.ac)', expected: '0 deg → -45 deg at 159 Hz → -90 deg high freq', meaning: 'Verifies quadrature lag characteristic of single capacitive pole' },
    { probeNode: 'Vout (Step Transient)', analysis: 'Transient (.tran)', expected: '3.16 V at t=1 ms (for 5 V step)', meaning: 'Empirical verification of 63.2% 1-tau exponential charging step' },
    { probeNode: 'I(R1) Charging Pulse', analysis: 'Transient (.tran)', expected: '5.0 mA peak decaying exponentially to 0 mA', meaning: 'Shows cap behaves momentarily as a short at t = 0+ edge' },
  ],
  troubleshootingTips: [
    {
      symptom: 'AC Bode plot stays completely flat at 0 dB across the whole graph',
      fix: 'Your fStart / fStop sweep range misses f_c! Check that fStop exceeds 10 * fc (e.g., for 1 kOhm + 1 uF at 159 Hz, sweep at least 1 Hz to 100 kHz).',
    },
    {
      symptom: 'Square-wave input never reaches full 5 V amplitude on capacitor output',
      fix: 'Pulse half-period is shorter than 5τ! Lower pulse frequency (or lower R*C) so at least 5 time constants fit comfortably inside every HIGH and LOW half-cycle.',
    },
    {
      symptom: 'Connecting a downstream load shifts cutoff higher than calculated',
      fix: 'Shunt load resistor RL combines in parallel with R1 for Thevenin resistance R_th = R1 || RL, raising corner frequency to 1 / (2*pi*R_th*C) and adding DC attenuation.',
    },
  ],
  exercises: [
    'Use AC Sweep cursors in NodeSim to locate -3.01 dB and -20 dB roll-off decades for R = 1 kOhm, C = 1 uF, checking phase equals -45 degrees at fc.',
    'Scale R1 up to 10 kOhm without changing C1 and verify cutoff drops 10x down to ~15.9 Hz while time constant tau stretches 10x to 10 ms.',
    'Cascade two identical 1 kOhm + 1 uF RC stages in series and observe steeper -40 dB/decade high-frequency roll-off alongside the mild interstage loading droop.',
  ],
  relatedLinks: [
    { to: '/circuits/rc-low-pass-filter', label: 'RC Low-Pass Lab Page' },
    { to: '/tools/rc-calculator', label: 'RC Time Constant Calculator' },
    { to: '/tutorials/rlc-circuit', label: 'RLC Resonance Tutorial' },
    { to: '/tutorials/active-filter', label: 'Active Sallen-Key Filter' },
    { to: '/tutorials/voltage-divider', label: 'Voltage Divider' },
  ],
};

export default function RcCircuitTutorial() {
  return <TutorialLayout spec={SPEC} />;
}

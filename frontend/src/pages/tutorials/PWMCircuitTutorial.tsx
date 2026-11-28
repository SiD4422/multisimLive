import React from 'react';
import { TutorialLayout, type TutorialPageSpec } from '../../components/TutorialLayout';

const SPEC: TutorialPageSpec = {
  slug: 'pwm-circuit',
  title: 'PWM Circuit with 555 Timer Tutorial — Duty Cycle & Motor Control | NodeSim',
  description:
    'Generate continuous variable-duty-cycle Pulse Width Modulation (PWM) signals from 5% to 95% using a 555 timer and steering diodes. Calculate D = RA/(RA+RB), fixed frequency, RC DAC averaging, and MOSFET drive.',
  h1: 'PWM Modulation Tutorial: Variable Duty Cycle Control, Steering Diodes & Filtering',
  category: 'Switching & Control',
  difficulty: 'Beginner',
  readTime: '11 min read',
  updatedLabel: 'November 2026',
  leadSummary:
    'Controlling LED brightness or DC motor speed with a hot resistive potentiometer throws away massive heat energy while shifting behavior unpredictably under changing loads. Pulse Width Modulation (PWM) flips that paradigm cleanly: switch full power ON and OFF rapidly at kilohertz speeds using a solid-state transistor while varying only the percentage ON-time fraction—called Duty Cycle D! Your eyes, motor inertia, or an LC/RC filter naturally integrate those rapid pulses into clean proportional average power near 95% efficiency. While a basic 555 astable oscillator stays trapped above 50% duty cycle, adding two fast 1N4148 steering diodes unlocks smooth 5% to 95% adjustment at rock-steady frequency. In this guide you will derive separate charge/discharge equations and inspect PWM dimming live in NodeSim.',
  diagramCaption:
    'Steered 555 PWM generator decoupling charge and discharge paths via D1/D2 alongside variable duty-cycle square output.',
  keywords: [
    'PWM circuit 555 timer tutorial',
    '555 PWM duty cycle formula',
    'steering diode 555 PWM',
    'pulse width modulation circuit',
    'PWM RC filter DAC average voltage',
    'SPICE 555 PWM simulator',
  ],
  sections: [
    {
      heading: '1. Duty Cycle, Switching Frequency & Average Power Math',
      paragraphs: [
        'A periodic PWM square wave toggles between logic LOW (0 V) and logic HIGH (Vcc) with fixed period T = 1 / f_sw. Calling HIGH pulse duration t_on, Duty Cycle D expresses the active fraction D = t_on / T (written 0% to 100%). Driving a resistive load or brushed DC motor at 12 V with D = 0.25 delivers an effective time-averaged DC rail equal precisely to V_avg = D × Vcc = 3.00 V!',
        'Watch switching frequency choice closely! Pick f_sw too slow (< 50 Hz), and LEDs flicker noticeably to human peripheral vision while motors buzz coarsely. Pick f_sw way above audible range (~20 kHz–30 kHz) for smooth silent DC fan/motor torque, or hundreds of Hz for crisp visual LED dimming.',
      ],
      formulaBlock: `Duty Cycle Fraction:   D = t_on / T = t_on / (t_on + t_off)   (0.05 to 0.95 typical)
Average DC Output:     V_avg = D × V_HIGH + (1 − D) × V_LOW  ≈ D × Vcc
Constant Frequency:    f_sw = 1.44 / ((R_A + R_B) × C)   (using diode-steered split!)
RMS Heating Power (Resistive): P_avg = D × (Vcc² / R_load)`,
      formulaNote:
        'Notice carefully: for resistive heaters or lamps powered by fixed voltage Vcc, electrical power scales LINEARLY with D (since current only flows during fraction D), NOT with D^2!',
    },
    {
      heading: '2. Unlocking 5%–95% Control With Opposite Steering Diodes',
      paragraphs: [
        'Recall why a textbook 555 astable circuit gets stuck between 51% and 99% duty: timing capacitor C must charge upward through (RA + RB) while discharging downward solely through RB—so charge time t_H always exceeds discharge time t_L!',
        'Steering diodes decouple both loops elegantly around a single potentiometer R_pot! Wire diode D1 pointing forward out from Pin 7 (or across RA/pot upper half) downward to timing cap C, and diode D2 pointing opposite backward from C through the lower pot leg back into Discharge Pin 7. During charge, current rushes solely through D1 + Left-Pot resistance R_A while D2 blocks reverse flow: t_on ≈ 0.693 × R_A × C. During discharge, D1 reverse-biases cleanly while capacitor charge dumps solely through D2 + Right-Pot resistance R_B: t_off ≈ 0.693 × R_B × C!',
        'Even better: because the potentiometer total end-to-end sum (R_A + R_B) stays constant regardless of wiper turn angle, Period T = 0.693 × (R_A + R_B) × C holds virtually CONSTANT frequency cleanly from 5% right across 50% up to 95% duty!',
      ],
      formulaBlock: `Charge Path Only:    t_H ≈ 0.693 × (R_pad + R_pot_A) × C
Discharge Path Only: t_L ≈ 0.693 × (R_pad + R_pot_B) × C
Constant Period:     T   = t_H + t_L ≈ 0.693 × (2·R_pad + R_pot_total) × C
Duty Cycle Equation: D   = R_A / (R_A + R_B)`,
      bullets: [
        {
          lead: 'Why Series Safety Resistors (R_pad = 470 Ω–1 kΩ) Are Crucial: ',
          body: 'Turning a bare potentiometer straight to its mechanical 0 Ω end-stop dead-shorts Vcc straight into Pin 7 Discharge! Small end padding resistors cap minimum/maximum duty safely at 5%–95% while protecting diodes and silicon.',
        },
        {
          lead: 'Alternative Pin-5 Control Voltage Modulation: ',
          body: 'Need analog sensor voltage V_ctrl to modulate pulse width continuously instead of twisting a manual knob? Feed V_ctrl into Control Pin 5 or compare a 555 triangle wave directly against V_ctrl with an LM393 comparator!',
        },
      ],
    },
    {
      heading: '3. Converting PWM Back Into Smooth Analog Voltage (DAC Filter)',
      paragraphs: [
        'Because Fourier decomposition splits any square PWM wave into its pure DC average plus harmonics starting cleanly at switching frequency f_sw, passing a crisp 20 kHz PWM output through an ordinary RC low-pass filter centered near f_c = 100 Hz crushes switching ripple below 10 mVpp—delivering an accurate microprocessor analog DAC output without dedicated SPI DAC silicon!',
        'When driving physical inductive motors or buck solenoids, omit the smoothing resistor completely and feed raw high-current MOSFET pulses directly into the coil inductance + parallel Schottky catch diode.',
      ],
    },
    {
      heading: '4. Inspecting Steered PWM Pulses & Ripple Inside NodeSim',
      paragraphs: [
        'Launch NodeSim\'s pre-wired 555 PWM modulator schematic and execute Transient (.tran) across 10 ms to 20 ms. Place simultaneous voltage probes directly on the timing capacitor ramp node and Output Pin 3: notice asymmetric sawtooth rise vs fall slopes matching unequal charge/discharge leg ratios cleanly!',
        'Adjust one steering leg resistor upward while dropping its twin resistor downward by the exact equal amount in NodeSim and re-run Transient: watch pulse width narrow from wide 80% down to razor-thin 20% spikes while period T (pulse spacing!) barely moves!',
      ],
    },
  ],
  bomRows: [
    { part: 'U1 / Stage (555 Core)', value: 'NE555 / Astables', role: 'Monitors 1/3 and 2/3 Vcc timing ramp thresholds cleanly' },
    { part: 'D1, D2 (Steering Diodes)', value: '1N4148 Fast Switching', role: 'Separates charging branch RA from discharging branch RB independently' },
    { part: 'RA / RB (Duty Split Legs)', value: '1 kΩ–10 kΩ asymmetric', role: 'Sets independent HIGH charge rate vs LOW discharge speed (D = RA/(RA+RB))' },
    { part: 'C1 (Timing Cap)', value: '10 nF – 100 nF', role: 'Establishes clean kHz ultrasonic switching period T' },
  ],
  waveformRows: [
    { probeNode: 'V_PWM (Output)', analysis: 'Transient (.tran)', expected: 'Fixed period T with variable width HIGH pulses (e.g., 25% or 75%)', meaning: 'Demonstrates clean duty-cycle decoupling via D1/D2 steering diodes' },
    { probeNode: 'V_cap (Timing Node)', analysis: 'Transient (.tran)', expected: 'Asymmetric fast-rise / slow-fall (or vice-versa) sawtooth', meaning: 'Confirms independent charge/discharge time constants between 1/3 & 2/3 Vcc' },
    { probeNode: 'V_filtered (Optional RC)', analysis: 'Transient (.tran)', expected: 'Steady flat DC ≈ D × Vcc once RC >> T', meaning: 'Proves proportional PWM average energy delivery without heat resistors' },
  ],
  troubleshootingTips: [
    {
      symptom: 'PWM frequency varies heavily instead of holding steady as duty shifts',
      fix: 'At high frequencies or low voltages (e.g. 5 V), unequal ~0.7 V silicon diode thresholds cause minor ~10% frequency bend between 10% and 90% duty; Schottky 1N5819 diodes tighten constant-frequency tracking cleanly.',
    },
    {
      symptom: 'Output burns out when connected directly to a DC fan or solenoid coil',
      fix: '555 Pin 3 handles max ~200 mA resistive only! Always drive inductive loads through a low-side N-MOSFET (like IRLZ44N) + reverse flyback catch diode across the motor terminals.',
    },
    {
      symptom: 'Duty cycle refuses to dip below 50% cleanly',
      fix: 'Check steering diode polarity! If D1 and D2 face the SAME direction instead of opposite directions around Pin 7/pot legs, one path stays blocked or both conduct in parallel.',
    },
  ],
  exercises: [
    'Adjust RA = 2 kOhm and RB = 8 kOhm in NodeSim with total sum 10 kOhm constant, measuring simulated HIGH vs period ratio cleanly near 20% duty cycle.',
    'Flip RA = 8 kOhm and RB = 2 kOhm to observe exact inverse 80% duty while confirming switching frequency matches the 20% run cleanly!',
    'Append a 10 kOhm + 1 uF RC low-pass filter on the PWM output and verify smoothed DC settles cleanly at D × Vcc across transient settling.',
  ],
  relatedLinks: [
    { to: '/tutorials/555-timer', label: '555 Timer Fundamentals' },
    { to: '/tutorials/buck-converter', label: 'PWM Buck Converter' },
    { to: '/tutorials/mosfet-switch', label: 'MOSFET PWM Load Switch' },
    { to: '/tools/555-timer', label: '555 Timer Calculator' },
    { to: '/circuits/555-timer-astable', label: '555 Astable Circuit Page' },
  ],
};

export default function PWMCircuitTutorial() {
  return <TutorialLayout spec={SPEC} />;
}

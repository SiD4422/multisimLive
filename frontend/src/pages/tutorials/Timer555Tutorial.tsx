import React from 'react';
import { TutorialLayout, type TutorialPageSpec } from '../../components/TutorialLayout';

const SPEC: TutorialPageSpec = {
  slug: '555-timer',
  title: '555 Timer Circuit Simulator Online | Astable & Monostable Tutorial — NodeSim',
  description:
    'Master the NE555 timer IC in astable and monostable modes with live SPICE simulation. Understand the internal 5k-5k-5k voltage divider, 1/3 & 2/3 Vcc thresholds, t_H/t_L frequency equations, and duty cycles.',
  h1: '555 Timer Tutorial: Internal Comparator Ladder, Astable & Monostable Modes',
  category: 'Timing & Oscillators',
  difficulty: 'Beginner',
  readTime: '11 min read',
  updatedLabel: 'November 2026',
  leadSummary:
    'Designed by Hans Camenzind in 1971, the 555 timer remains one of the most produced integrated circuits in engineering history—turning up inside LED blinkers, beepers, PWM motor drives, watchdog pulse stretchers, and switch debouncers. Inside its modest 8-pin package lives an elegant mixed-signal core: three matched 5 kOhm resistors, two analog comparators, an SR flip-flop, an open-collector discharge transistor, and a totem-pole 200 mA output buffer. In this tutorial you will trace current paths cycle-by-cycle, derive astable frequency and monostable pulse width equations, overcome the classic >50% duty constraint, and simulate live 555 waveforms in NodeSim.',
  diagramCaption:
    '555 timer RC timing network generating charge/discharge exponential between 1/3 Vcc and 2/3 Vcc and square output.',
  keywords: [
    '555 timer tutorial',
    '555 astable frequency formula',
    '555 monostable pulse width',
    '555 timer SPICE simulation',
    'NE555 circuit simulator online',
    '555 duty cycle equation',
  ],
  sections: [
    {
      heading: '1. Internal Architecture: Three 5 kOhm Resistors & Two Comparators',
      paragraphs: [
        'Naming legend aside, the three series-connected 5 kOhm resistors spanning Vcc down to GND establish rock-solid internal reference thresholds right at (1/3)·Vcc and (2/3)·Vcc regardless of exact supply rail (typically 4.5 V to 16 V for bipolar NE555 or down to 2 V for CMOS LMC555). Because both frequency and threshold voltages scale linearly with Vcc, timing remains virtually independent of battery voltage sag!',
        'Comparator 1 monitors the Threshold pin (Pin 6) against (2/3)·Vcc and Resets the internal SR latch (forcing Output LOW and turning ON the Pin 7 open-collector Discharge transistor) whenever V_thresh rises above (2/3)·Vcc. Comparator 2 watches the Trigger pin (Pin 2) against (1/3)·Vcc and Sets the SR latch (driving Output HIGH and releasing Pin 7 floating) whenever V_trig drops below (1/3)·Vcc.',
      ],
      formulaBlock: `Upper Trip Threshold: V_TH = (2/3) × Vcc  (Trigger Reset → Output LOW, Pin 7 Shorts to GND)
Lower Trip Threshold: V_TL = (1/3) × Vcc  (Trigger Set   → Output HIGH, Pin 7 Open)
Supply Invariance: Notice capacitor charge time between 1/3 Vcc and 2/3 Vcc simplifies to ln(2) ≈ 0.693!`,
      formulaNote:
        'A small 10 nF bypass capacitor on Control Voltage (Pin 5) keeps supply noise off the (2/3)·Vcc reference node.',
    },
    {
      heading: '2. Astable Multivibrator: Continuous Oscillation Equations',
      paragraphs: [
        'Tying Trigger (Pin 2) directly to Threshold (Pin 6) across timing capacitor C forces the 555 into continuous self-oscillation. When power turns ON with C discharged below (1/3)·Vcc, output snaps HIGH and Pin 7 stays open: current flows from Vcc down through RA and RB together to charge C toward Vcc until hitting (2/3)·Vcc.',
        'At the instant capacitor voltage crosses (2/3)·Vcc, Pin 7 clamps sharply to ground through the internal NPN discharge transistor. Notice carefully: capacitor C now discharges ONLY through bottom resistor RB into Pin 7—never through RA! Meanwhile RA sits wasting a few milliamps from Vcc straight into Pin 7 during t_LOW. Because charging runs through (RA + RB) while discharging runs solely through RB, standard astable output HIGH interval always stays strictly longer than output LOW interval (duty cycle always > 50%).',
      ],
      formulaBlock: `Output HIGH Time: t_H = 0.693 × (RA + RB) × C
Output LOW Time:  t_L = 0.693 × RB × C
Total Period:     T   = 0.693 × (RA + 2·RB) × C
Frequency:        f   = 1.44 / ((RA + 2·RB) × C)
Duty Cycle:       D   = (RA + RB) / (RA + 2·RB)   (always > 50%)
Worked Example (RA = 10 kΩ, RB = 47 kΩ, C = 10 µF):
  t_H ≈ 0.395 s, t_L ≈ 0.326 s, f ≈ 1.38 Hz, Duty ≈ 54.8%`,
      bullets: [
        {
          lead: 'Getting True 50% (or <50%) Duty Cycle: ',
          body: 'Place a fast 1N4148 diode in parallel across RB (anode toward Pin 7 / cathode toward Pin 6) so charging current bypasses RB through the diode (t_H ≈ 0.693·RA·C) while discharge stays locked through RB (t_L ≈ 0.693·RB·C).',
        },
        {
          lead: 'Why RA Cannot Be Zero Ohms: ',
          body: 'Shorting RA directly to Vcc dead-shorts the power rail straight to GND through the Pin 7 discharge transistor during every LOW interval! Always keep RA >= 1 kOhm.',
        },
      ],
    },
    {
      heading: '3. Monostable One-Shot Mode: Clean Pulse Generation',
      paragraphs: [
        'Dropping RB and wiring Pin 6 + Pin 7 together above capacitor C turns the 555 into a clean single-pulse stretcher. At rest, the latch holds Output LOW and keeps Pin 7 clamped to GND, holding capacitor C empty at 0 V. Delivering a quick negative-going pulse on Pin 2 below (1/3)·Vcc trips Comparator 2, immediately raising Output HIGH and freeing Pin 7.',
        'Capacitor C now charges monotonically from 0 V (rather than 1/3 Vcc) through timing resistor R until crossing (2/3)·Vcc—yielding the crisp single-shot width t_pulse = 1.1 × R × C before clamping back to 0 V awaiting the next trigger.',
      ],
      formulaBlock: `Monostable One-Shot Pulse Width: t_out = −R·C·ln(1 − 2/3) = 1.1 × R × C`,
    },
    {
      heading: '4. Inspecting Astable Sawtooth & Square Waveforms in NodeSim',
      paragraphs: [
        'Launch the pre-wired 555 oscillator schematic in NodeSim and run a Transient (.tran) sweep spanning several cycles. Place simultaneous voltage probes on the capacitor node (Pins 2/6) and Output (Pin 3): you will observe the clean blue exponential ramp bouncing tightly between 33.3% and 66.7% of Vcc—synchronizing edge-for-edge with every vertical rising and falling transition on Pin 3.',
        'Watch the initial first cycle right after t = 0 ms closely too! Because capacitor C begins completely empty at 0.0 V instead of (1/3)·Vcc, the very first HIGH pulse stretches noticeably longer (~1.1·(RA+RB)·C) before steady astable oscillation takes over from cycle two onward.',
      ],
    },
  ],
  bomRows: [
    { part: 'U1 / Stage (555 Timer)', value: 'NE555 / Astable Core', role: 'Dual-comparator SR latch toggling between 1/3 and 2/3 Vcc thresholds' },
    { part: 'RA (Upper Timing Resistor)', value: '10 kOhm', role: 'Limits Pin 7 discharge short-circuit current and adds to HIGH time' },
    { part: 'RB (Middle Timing Resistor)', value: '47 kOhm', role: 'Governs both charge and discharge slope (main frequency lever)' },
    { part: 'C1 (Timing Capacitor)', value: '10 uF', role: 'Ramps between 1/3 Vcc and 2/3 Vcc setting oscillation period' },
    { part: 'Vcc Supply', value: '5 V – 9 V DC', role: 'Powers logic ladder while keeping frequency stable across supply tolerances' },
  ],
  waveformRows: [
    { probeNode: 'V_out (Pin 3)', analysis: 'Transient (.tran)', expected: '0 V / Vcc square pulse train', meaning: 'Confirms astable oscillation frequency f ≈ 1.44 / ((RA + 2RB)·C)' },
    { probeNode: 'V_cap (Pins 2 & 6)', analysis: 'Transient (.tran)', expected: 'Exponential tooth bounded by 1/3 Vcc & 2/3 Vcc', meaning: 'Visualizes upper and lower comparator trip limits accurately' },
    { probeNode: 'First Cycle Pulse', analysis: 'Transient (t=0 start)', expected: '~1.6x longer initial HIGH pulse', meaning: 'Shows C charging from 0 V up to 2/3 Vcc before entering steady 1/3–2/3 cycle' },
  ],
  troubleshootingTips: [
    {
      symptom: 'Output sticks HIGH continuously and never oscillates',
      fix: 'Verify Threshold (Pin 6) and Trigger (Pin 2) are tied together on the timing capacitor node, Reset (Pin 4) is tied cleanly to Vcc rather than left floating/low, and Discharge (Pin 7) connects between RA and RB.',
    },
    {
      symptom: 'Frequency runs drastically slower or drifts wildly in hardware',
      fix: 'Aluminum electrolytic timing caps carry +/-20% tolerance and microamps of DC leakage current! For precision millisecond-to-second timing above 1 Hz, stick to film or X7R ceramic capacitors.',
    },
    {
      symptom: '555 falsely re-triggers or glitches near switching edges',
      fix: 'Standard bipolar NE555 injects ~400 mA shoot-through spikes onto power rails during transitions! Place a 100 nF + 10 uF decoupling pair right across Vcc/GND pins and 10 nF on Pin 5.',
    },
  ],
  exercises: [
    'Tune RA, RB, and C1 in NodeSim so output oscillation hits 1.00 kHz with ~55% duty cycle, then verify simulated period with waveform cursors.',
    'Add a bypass 1N4148 diode across RB and adjust RA = RB = 10 kOhm to generate a clean 50.0% symmetric square wave.',
    'Swap capacitor C1 from 10 uF down to 100 nF and verify frequency climbs by an exact 100x multiple.',
  ],
  relatedLinks: [
    { to: '/tools/555-timer', label: '555 Frequency Calculator' },
    { to: '/circuits/555-timer-astable', label: '555 Astable Circuit Page' },
    { to: '/tutorials/pwm-circuit', label: 'PWM with 555 Timer' },
    { to: '/tutorials/schmitt-trigger', label: 'Schmitt Trigger Oscillator' },
    { to: '/tutorials/rc-circuit', label: 'RC Charging Theory' },
  ],
};

export default function Timer555Tutorial() {
  return <TutorialLayout spec={SPEC} />;
}

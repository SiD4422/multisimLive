import React from 'react';
import { TutorialLayout, type TutorialPageSpec } from '../../components/TutorialLayout';

const SPEC: TutorialPageSpec = {
  slug: 'diode-rectifier',
  title: 'Diode Rectifier Simulator | Half-Wave & Full-Wave Bridge Tutorial — NodeSim',
  description:
    'Learn how diode rectifiers convert alternating AC mains into pulsating DC with SPICE simulation. Master Shockley barrier voltage (~0.7 V), Peak Inverse Voltage (PIV), bridge rectification, and smoothing capacitor ripple.',
  h1: 'Diode Rectifier Tutorial: Half-Wave, Full-Wave Bridge & Ripple Filtering',
  category: 'Rectification & Diodes',
  difficulty: 'Beginner',
  readTime: '11 min read',
  updatedLabel: 'November 2026',
  leadSummary:
    'Wall outlets, generators, and transformer secondaries deliver bi-directional alternating current (AC), yet virtually every silicon microchip, battery charger, and LED lighting bar runs exclusively on uni-directional direct current (DC). The PN junction semiconductor diode acts as a passive electronic check-valve: passing forward current smoothly once forward barrier potential (~0.7 V for silicon, ~0.35 V for Schottky) is overcome while blocking reverse polarity until breakdown. In this guide you will analyze half-wave vs 4-diode full-wave bridge rectifiers, compute Peak Inverse Voltage (PIV) ratings, size smoothing reservoir capacitors for millivolt ripple targets, and probe non-sinusoidal diode conduction spikes in NodeSim.',
  diagramCaption:
    'Diode rectification stage converting alternating AC sine input into uni-directional filtered DC output across RL and C.',
  keywords: [
    'diode rectifier tutorial',
    'half wave rectifier circuit simulation',
    'full wave bridge rectifier',
    'rectifier ripple voltage formula',
    'peak inverse voltage PIV',
    'SPICE diode rectifier simulator',
  ],
  sections: [
    {
      heading: '1. Silicon Diode Barrier Physics & Half-Wave Conduction',
      paragraphs: [
        'Unlike a symmetric linear resistor, a 1N4007 or 1N4148 semiconductor diode obeys the non-linear Shockley exponential equation: I_D = I_S·(e^(V_D / (n·V_T)) − 1). In plain design terms, current remains near nanoamps until anode-to-cathode bias V_D approaches ~0.6 V–0.7 V, after which forward voltage rises gently even across orders of magnitude more current.',
        'Wiring a single diode D1 in series between an AC sinusoidal source V_ac = V_pk·sin(ωt) and grounded load RL blocks every negative half-cycle completely—leaving RL seeing only positive crests trimmed downward by one diode junction drop (V_peak_out = V_pk − 0.7 V). Because power flows strictly during half the AC cycle (50% conduction duty), average unfiltered DC voltage is a modest V_dc ≈ (V_pk − 0.7 V) / π = 0.318·V_peak_out, accompanied by painful 50/60 Hz sag down to zero every alternating half-period.',
      ],
      formulaBlock: `Peak Output (Half-Wave):   V_pk_out = V_pk_in − V_F   (V_F ≈ 0.7 V for Silicon)
Unfiltered DC Average:     V_dc = V_pk_out / π ≈ 0.318 × V_pk_out
RMS Voltage (Half-Wave):   V_rms ≈ V_pk_out / 2
Diode Peak Inverse Stress: PIV ≥ V_pk_in  (2 × V_pk_in when capacitor filter holds V_pk!)`,
      formulaNote:
        'Adding a reservoir capacitor doubles reverse peak voltage stress across the half-wave diode to 2 × V_pk when AC swings negative against the stored +V_pk cap.',
    },
    {
      heading: '2. Full-Wave Bridge Rectifier & Diode Drop Budget',
      paragraphs: [
        'Instead of throwing away half of the transformer wave and forcing DC current saturation inside transformer windings, four diodes arranged in a Graetz Bridge steer BOTH positive and negative AC half-cycles cleanly in the same direction through load RL. On positive swings diodes D1 and D2 conduct in series; on negative swings D3 and D4 conduct in series—doubling ripple frequency cleanly from 60 Hz to 120 Hz (or 50 Hz to 100 Hz) while cutting needed smoothing capacitance in half!',
        'The subtle design trade-off in a bridge rectifier is conduction loss: current always traverses TWO diodes in series per half-cycle, subtracting ~1.4 V total from the secondary peak voltage rather than ~0.7 V. On a 12 V or 24 V secondary rail that 1.4 V loss is tiny (~6–10%), whereas on a 3.3 V AC coil it wastes nearly half your power—making Schottky bridges (1N5819, ~0.4 V per diode) essential at low voltages.',
      ],
      formulaBlock: `Full-Wave Peak Output:    V_pk_out = V_pk_in − (2 × V_F) ≈ V_pk_in − 1.4 V
Unfiltered Bridge Average: V_dc = (2 × V_pk_out) / π ≈ 0.637 × V_pk_out
Bridge Diode Stress (PIV): PIV ≥ V_pk_in   (half that of filtered half-wave!)`,
      bullets: [
        {
          lead: 'Why Surge Current Spikes Inside Conduction Angles: ',
          body: 'With a large smoothing cap holding DC near V_pk_out, the rectifier diodes stay reverse-biased across 85% of every cycle and snap open only near voltage crests—forcing 5x to 15x larger short current pulses into the transformer and diode junctions.',
        },
        {
          lead: 'Peak Inverse Voltage Safety Margin: ',
          body: 'Never size diodes right at transformer RMS voltage! Always multiply RMS by √2 (1.414) for peak voltage and apply at least a 2x margin (using 1N4001/50 V minimum or standard 1N4007/1000 V parts).',
        },
      ],
    },
    {
      heading: '3. Sizing the Reservoir Smoothing Capacitor & Ripple Formula',
      paragraphs: [
        'Connecting an electrolytic reservoir capacitor C in parallel across load RL fills in the valleys between diode conduction peaks. While diodes stay reverse-biased between crests, capacitor C acts as the sole battery supplying steady load current I_load—drooping linearly by ΔV_ripple ≈ (I_load · Δt) / C.',
        'For a half-wave rectifier at 60 Hz (Δt ≈ 16.67 ms), targeting <= 1.0 V peak-to-peak ripple under 200 mA load demands at least C ≈ (0.2 A × 0.0167 s) / 1.0 V = 3,340 uF. Flipping to a full-wave bridge shrinks Δt in half (~8.33 ms), instantly slicing required capacitance in half down to ~1,670 uF—and cutting diode charging surge losses proportionally.',
      ],
      formulaBlock: `Half-Wave Ripple Approximation: ΔV_pp ≈ I_load / (f_mains × C)
Full-Wave Ripple Approximation: ΔV_pp ≈ I_load / (2 × f_mains × C)
Worked Example (50 Hz Mains Full-Wave, I_load = 100 mA, C = 1000 µF):
  ΔV_pp ≈ 0.10 / (2 × 50 × 0.001) = 1.00 V peak-to-peak sawtooth ripple`,
    },
    {
      heading: '4. Observing Forward Drops & Capacitor Smoothing in NodeSim',
      paragraphs: [
        'Open the pre-wired diode rectifier simulation inside NodeSim and run Transient (.tran) across 50 ms at 50/60 Hz. First simulate without any filter capacitor: observe crisp clipped half-sine arches hovering ~0.7 V lower than Vin alongside flat zero-volt idle valleys on negative cycles.',
        'Next, drop a 100 uF to 1000 uF filter capacitor directly across the load resistor and re-run Transient! Watch the output climb straight to V_pk − 0.7 V and hold steady DC with a crisp triangular sawtooth ripple—then probe diode current to uncover the dramatic narrow charging pulses feeding each crest.',
      ],
    },
  ],
  bomRows: [
    { part: 'Vin (AC Source)', value: '12 Vpk 60 Hz', role: 'Simulates stepped-down sinusoidal AC transformer secondary winding' },
    { part: 'D1 (Rectifier Diode)', value: '1N4007 / 1N4148', role: 'Conducts unidirectional current on positive half-cycles above ~0.7 V' },
    { part: 'C1 (Optional Filter Cap)', value: '470 uF – 1000 uF', role: 'Stores peak charge to smooth zero-crossing valleys into steady DC' },
    { part: 'RL (Load Resistor)', value: '100 Ohm – 1 kOhm', role: 'Sets continuous DC discharge rate I_load defining ripple amplitude ΔVpp' },
  ],
  waveformRows: [
    { probeNode: 'Vout (Unfiltered)', analysis: 'Transient (.tran)', expected: 'Positive crests at Vpk - 0.7 V; 0 V negative half', meaning: 'Verifies unidirectional PN barrier conduction and zero-crossing clip' },
    { probeNode: 'Vout (With 470 uF Cap)', analysis: 'Transient (.tran)', expected: 'Charged DC rail with sawtooth ΔVpp ripple', meaning: 'Demonstrates I_load / (f·C) exponential decay between AC peaks' },
    { probeNode: 'I(D1) Diode Current', analysis: 'Transient (.tran)', expected: 'Narrow high-ampere charging spikes near Vin crests', meaning: 'Exposes RMS surge stress factor on diodes and secondary coils' },
  ],
  troubleshootingTips: [
    {
      symptom: 'Output stays flat at zero volts across the entire simulation',
      fix: 'Check diode orientation or insufficient AC voltage! If AC source amplitude sits below 0.7 V (say 500 mVpk), silicon diodes barely enter forward conduction.',
    },
    {
      symptom: 'Ripple appears HUGE even with a large capacitor attached',
      fix: 'Load resistance RL is way too small (drawing amperes of current) OR capacitor units were typed as "470" (470 Farads!) vs "470u" / "100u" microfarads.',
    },
    {
      symptom: 'Short-circuit explosion / convergence warning when probing grounded bridge',
      fix: 'In a 4-diode bridge rectifier, NEVER ground BOTH one terminal of the AC source AND the negative DC rail simultaneously—that shorts a bridge diode across the AC source! Keep AC source floating into bridge AC inputs, grounding only DC (−).',
    },
  ],
  exercises: [
    'Measure peak output amplitude vs input AC sine amplitude in NodeSim to extract the exact ~0.68 V forward diode junction drop under 1 kOhm load.',
    'Add a 47 uF capacitor first, measure ΔV_pp, then raise it to 470 uF and confirm ripple peak-to-peak shrinks cleanly by 10x.',
    'Construct a 4-diode bridge rectifier (remembering to ground ONLY DC negative rail!) and compare doubled 120 Hz ripple frequency directly against 60 Hz half-wave.',
  ],
  relatedLinks: [
    { to: '/circuits/half-wave-rectifier', label: 'Half-Wave Rectifier Lab' },
    { to: '/circuits/full-wave-rectifier', label: 'Full-Wave Bridge Lab' },
    { to: '/tutorials/power-supply', label: 'Linear Power Supply Design' },
    { to: '/tutorials/buck-converter', label: 'Buck Converter' },
    { to: '/circuits/zener-diode', label: 'Zener Clipper Circuit' },
  ],
};

export default function DiodeRectifierTutorial() {
  return <TutorialLayout spec={SPEC} />;
}

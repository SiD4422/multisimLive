import React from 'react';
import { TutorialLayout, type TutorialPageSpec } from '../../components/TutorialLayout';

const SPEC: TutorialPageSpec = {
  slug: 'mosfet-switch',
  title: 'MOSFET Switch Circuit Simulator Online | Gate Drive, VGS & Rds(on) Tutorial — NodeSim',
  description:
    'Simulate N-channel enhancement MOSFET low-side switching in NodeSim. Master VGS(th) vs logic-level full enhancement, Rds(on) I²R power dissipation, gate drive resistors, pull-down leakage, and inductive flyback diodes.',
  h1: 'N-Channel MOSFET Switch Tutorial: VGS Threshold, Rds(on) & Flyback Protection',
  category: 'Power Switching',
  difficulty: 'Beginner',
  readTime: '11 min read',
  updatedLabel: 'November 2026',
  leadSummary:
    'Mechanical relays wear out contacts and draw hefty holding currents; BJT power switches burn precious base drive current (often 5–10% of load current) while still dropping ~0.3 V–1.0 V collector-to-emitter. Modern power electronics hinges on the enhancement-mode N-channel MOSFET—a voltage-controlled field-effect switch whose insulated silicon dioxide gate draws virtually zero steady DC current while achieving drain-to-source on-resistances measured in milliohms. Yet beginners routinely overheat MOSFETs by misreading datasheet threshold V_GS(th) or omitting gate pull-down and inductive catch diodes. In this tutorial you will inspect ID vs VGS turn-on curves, size thermal power loss P = I^2·Rds(on), and simulate clean MOSFET switching live in NodeSim.',
  diagramCaption:
    'Low-side N-channel enhancement MOSFET switch driving grounded load path from Vdd with gate threshold control.',
  keywords: [
    'MOSFET switch tutorial',
    'N channel MOSFET switching circuit',
    'MOSFET VGS threshold vs Rds on',
    'low side MOSFET driver Arduino',
    'MOSFET inductive flyback diode',
    'SPICE MOSFET switch simulator',
  ],
  sections: [
    {
      heading: '1. Insulated Gate Physics & Why V_GS(th) Tricks Beginners',
      paragraphs: [
        'In a standard enhancement N-MOSFET (like 2N7000 small-signal or IRF540 / IRLZ44N power FETs), Drain and Source sit electrically isolated by a P-type substrate barrier whenever Gate-to-Source voltage V_GS = 0 V. Raising positive gate voltage V_GS attracts mobile electrons directly beneath the thin glass gate oxide layer, inverting a continuous N-type resistive channel once V_GS exceeds threshold V_GS(th).',
        'Crucial warning: datasheet V_GS(th) marks the bare onset of microamp leakage—NOT full switch closure! An IRF540 rated V_GS(th) = 2 V to 4 V merely passes 250 microamps at threshold and still exhibits ohms of high resistance if driven gently by a 3.3 V microcontroller GPIO pin—turning hot and dropping volts under motor loads. Always inspect the specific V_GS listed next to Rds(on) (for example V_GS = 10 V for standard FETs, or V_GS = 4.5 V / 2.5 V for Logic-Level FETs like IRLZ44N / AO3400).',
      ],
      formulaBlock: `Cut-off Region (OFF):   V_GS < V_GS(th)  ⇒  I_D ≈ 0 A,  V_DS ≈ V_DD
Ohmic / Triode (ON):   V_GS >> V_GS(th)  &  V_DS < (V_GS − V_GS(th))
Conduction Power Loss: P_cond = I_load² × Rds(on)
Switch On Voltage Drop: V_DS(on) = I_load × Rds(on)`,
      formulaNote:
        'Check I²·Rds(on): driving 5 A through a 10 mΩ MOSFET loses only 250 mW (cool!), whereas 5 A through a poorly enhanced 500 mΩ channel burns 12.5 W!',
    },
    {
      heading: '2. Low-Side vs High-Side Topologies (Why Source Placement Matters)',
      paragraphs: [
        'Remember carefully: FET conduction depends strictly on Gate-to-SOURCE difference (V_G − V_S), NOT Gate voltage relative to GND! Wiring an N-MOSFET in Low-Side configuration ties its Source pin solidly to 0 V ground while placing the load cleanly between V_DD and Drain. Now applying +5 V or +10 V to the Gate directly creates V_GS = +5 V or +10 V regardless of whether V_DD is 5 V, 12 V, or 48 V!',
        'Try flipping that N-MOSFET above the load (High-Side source follower), and the Source jumps upward toward V_DD as soon as current flows—forcing Gate voltage ABOVE V_DD (requiring a bootstrap charge pump or P-channel MOSFET instead!). For simple MCU solenoid, LED strip, and heater switching, Low-Side N-MOSFET remains overwhelmingly preferred.',
      ],
      bullets: [
        {
          lead: 'Mandatory Gate Pull-Down Resistor (10 kΩ – 100 kΩ): ',
          body: 'Because the gate acts like a picofarad capacitor in megaohm glass insulation, floating or high-Z MCU pins at boot let stray electric fields hold the MOSFET half-turned-ON! Always tie a 10 kΩ to 100 kΩ pull-down cleanly from Gate to Source.',
        },
        {
          lead: 'Series Gate Damping Resistor (10 Ω – 100 Ω): ',
          body: 'A small series resistor right next to the Gate pin suppresses MHz parasitic PCB inductance ringing and limits peak microcontroller IO charging current.',
        },
      ],
    },
    {
      heading: '3. Inductive Loads, Miller Plateau & Flyback Diode Protection',
      paragraphs: [
        'Switching purely resistive heater coils behaves gently, whereas snapping an inductive solenoid, relay coil, or DC motor OFF dumps stored magnetic energy ½·L·I² directly into Drain capacitance. Because v = L·(dI/dt), attempting an instantaneous turn-off spikes V_DS skyward to hundreds of volts—avalanche-punching straight through thin MOSFET silicon.',
        'Placing an ultra-fast or Schottky flyback diode directly in reverse-parallel across the inductive load (cathode to +V_DD, anode to MOSFET Drain) provides a harmless freewheeling recirculation loop until inductor current decays cleanly—pinning Drain voltage safely near V_DD + 0.7 V.',
      ],
      formulaBlock: `Switching Gate Charge Time: t_sw ≈ (Q_g × R_gate) / (V_drive − V_plateau)
Turn-Off Avalanche Risk: V_peak = V_DD + L × (dI/dt)  (clamped by flyback diode)`,
    },
    {
      heading: '4. Sweeping VGS Threshold & Switch Saturation in NodeSim',
      paragraphs: [
        'Launch the pre-wired N-MOSFET switch schematic in NodeSim and run DC Sweep (.dc) stepping Gate input smoothly from 0 V to 10 V. Watch Drain voltage trace closely: below V_GS(th) the MOSFET acts completely open and Drain rests squarely at +V_DD; right past threshold Drain plunges precipitously through the linear Miller zone down toward ~0.05 V cleanly once gate drive reaches full enhancement!',
        'Next flip Source to a fast 10 kHz PWM pulse source and switch to Transient (.tran) to inspect sharp low-side drain switching transitions and zero-current steady gate draw.',
      ],
    },
  ],
  bomRows: [
    { part: 'M1 (N-Channel MOSFET)', value: 'IRF540 / NMOS', role: 'Voltage-controlled low-side switch tying Drain cleanly to Source when VGS >> VGS(th)' },
    { part: 'R_load (Drain Load)', value: '100 Ohm', role: 'Power load wired between positive rail Vdd and MOSFET Drain pin' },
    { part: 'Rg / Rpd (Gate Bias)', value: '100 Ohm / 100 kOhm', role: 'Limits peak capacitive gate surge and pulls floating gate safely OFF' },
    { part: 'V_DD / V_gate', value: '12 V DC / 0–10 V Step', role: 'Power supply rail plus Gate drive control voltage relative to grounded Source' },
  ],
  waveformRows: [
    { probeNode: 'V_Drain vs V_Gate', analysis: 'DC Sweep (.dc)', expected: 'Vdd high for Vgs < Vth; drops near 0 V at Vgs > 5 V', meaning: 'Maps exact turn-on transfer threshold and saturation onset' },
    { probeNode: 'I_Drain (Output Current)', analysis: 'DC Sweep (.dc)', expected: '0 mA OFF; climbs cleanly to Vdd / R_load ON', meaning: 'Confirms load current limited by R_load rather than channel choke' },
    { probeNode: 'V_Drain (PWM Pulse)', analysis: 'Transient (.tran)', expected: 'Crisp inverted 0 V / +Vdd switching edges', meaning: 'Verifies clean low-side commutation with negligible static gate current' },
  ],
  troubleshootingTips: [
    {
      symptom: 'MOSFET runs blazing hot or never drops Drain close to 0 V',
      fix: 'Insufficient Gate-to-Source voltage V_GS (e.g. driving standard IRF540 from 3.3 V) OR accidentally wired Source to the positive side of Load instead of Ground!',
    },
    {
      symptom: 'Load stays faintly lit even with Gate wire unplugged',
      fix: 'Add a 10 kΩ–100 kΩ pull-down resistor between Gate and Source! Without a discharge path, femtoamp gate leakage leaves Gate cap charged.',
    },
    {
      symptom: 'Load behaves backwards (ON all the time regardless of Gate signal)',
      fix: 'Check MOSFET Body Diode orientation! Every power MOSFET contains an intrinsic Drain-to-Source body diode: if Drain and Source were swapped, current flows permanently forward through the body diode.',
    },
  ],
  exercises: [
    'Sweep Gate DC source from 0 V to 10 V in 0.1 V increments in NodeSim to pinpoint exact V_GS(th) turn-on onset vs full low-resistance saturation.',
    'Compare steady Drain ON-voltage drop with V_GS = 3.5 V vs V_GS = 10 V while driving a stiff 10 Ohm load resistor—computing wasted FET heat I*Vds in both cases.',
    'Move load resistor from Drain side down between Source and GND (High-Side follower) and verify why V_out stalls near V_gate − V_th unless Gate exceeds Vdd!',
  ],
  relatedLinks: [
    { to: '/circuits/mosfet-switch', label: 'MOSFET Switch Lab Page' },
    { to: '/tutorials/buck-converter', label: 'Buck Converter (PWM FET)' },
    { to: '/tutorials/pwm-circuit', label: '555 Timer PWM Drive' },
    { to: '/tutorials/darlington-pair', label: 'Darlington vs MOSFET' },
    { to: '/tutorials/logic-gates', label: 'CMOS Digital Switching' },
  ],
};

export default function MosfetTutorial() {
  return <TutorialLayout spec={SPEC} />;
}

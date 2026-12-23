export interface ComponentMetadata {
  title: string;
  category: string;
  description: string;
  parameters: string;
  default?: string;
}

export const componentDescriptions: Record<string, ComponentMetadata> = {
  // Sources
  DCSource: {
    title: "DC Voltage Source",
    category: "Sources",
    description: "An ideal direct current (DC) voltage source. It provides a constant voltage regardless of the current flowing through it. Used to simulate batteries or steady power rails.",
    parameters: "Enter the voltage value. Example: '5V' or '12'."
  },
  DCCurrent: {
    title: "DC Current Source",
    category: "Sources",
    description: "An ideal direct current (DC) source. It forces a constant current to flow through a branch regardless of the voltage across it. Useful for biasing transistor circuits.",
    parameters: "Enter the current value. Example: '1A' or '10mA'."
  },
  ACSource: {
    title: "AC Voltage Source",
    category: "Sources",
    description: "An ideal alternating current (AC) sinusoidal voltage generator. Used to simulate mains power, audio signals, or RF carriers.",
    parameters: "Format: '[Amplitude]Vpk [Frequency]Hz'. Example: '1Vpk 1kHz'. Note: Vpk is peak voltage, not RMS."
  },
  ACCurrent: {
    title: "AC Current Source",
    category: "Sources",
    description: "An ideal alternating current (AC) sinusoidal current generator. It pushes a sinusoidal current wave through the circuit.",
    parameters: "Format: '[Amplitude]Apk [Frequency]Hz'. Example: '1Apk 1kHz'."
  },
  ClockVoltage: {
    title: "Clock Voltage Source",
    category: "Sources",
    description: "A digital square wave generator. It outputs a rapidly alternating high and low voltage signal with very fast rise and fall times. Ideal for driving digital logic gates and flip-flops.",
    parameters: "Enter the peak logic high voltage. Example: '5V' or '3.3V'. (Frequency defaults to 1kHz in simulation)."
  },
  PulseVoltage: {
    title: "Pulse Voltage Source",
    category: "Sources",
    description: "A generic pulse generator that allows precise control over timing. You can control the initial delay, rise time, fall time, pulse width, and total period.",
    parameters: "Format: SPICE PULSE syntax 'V1 V2 TD TR TF PW PER'. Example: '0 5 0 1n 1n 0.5m 1m'."
  },
  StepVoltage: {
    title: "Step Voltage Source",
    category: "Sources",
    description: "A step generator that transitions from 0V to a target voltage at exactly t=0 (or after a slight delay) and stays there. Essential for testing the transient response (step response) of RLC circuits and filters.",
    parameters: "Default is a 0 to 5V step at 1ms. Enter target voltage. Example: '5V'."
  },
  AMVoltage: {
    title: "Amplitude Modulation (AM) Source",
    category: "Sources",
    description: "Generates an Amplitude Modulated signal where a high-frequency carrier wave's amplitude is varied by a lower-frequency modulating signal. Useful for RF communications.",
    parameters: "Currently uses default SPICE AM(1 1 1k 10k). Modify netlister for custom params."
  },
  FMVoltage: {
    title: "Frequency Modulation (FM) Source",
    category: "Sources",
    description: "Generates a Frequency Modulated (SFFM) signal where a carrier wave's frequency is varied by a modulating signal.",
    parameters: "Currently uses default SPICE SFFM(0 1 10k 5 1k)."
  },
  ThermalNoise: {
    title: "Thermal Noise Generator",
    category: "Sources",
    description: "A random noise generator (TRN) that simulates thermal/Johnson-Nyquist noise in resistors or semiconductor channels.",
    parameters: "Default SPICE TRN params injected into engine."
  },

  // Passives
  Resistor: {
    title: "Resistor",
    category: "Passives",
    description: "An ideal resistor. It opposes the flow of electric current, creating a voltage drop proportional to the current (Ohm's Law: V=IR).",
    parameters: "Format: '[Resistance]'\nExample: '1k', '4.7Meg', '100'\nNote: Use standard SPICE suffixes (m=milli, k=kilo, Meg=mega, u=micro).",
    default: "1k"
  },
  potentiometer: {
    title: "Potentiometer",
    category: "Passives",
    description: "A three-terminal variable resistor with an adjustable wiper contact (0-100%). Modeled as two series resistors in SPICE.",
    parameters: "Adjust wiper position and total resistance in the Inspector.",
    default: "10k"
  },
  Load: {
    title: "Generic Load",
    category: "Passives",
    description: "A generic resistive load for testing power supplies and circuit outputs.",
    parameters: "Format: '[Resistance]'\nExample: '1k', '4.7Meg', '100'\nNote: Use standard SPICE suffixes (m=milli, k=kilo, Meg=mega, u=micro).",
    default: "1k"
  },
  Capacitor: {
    title: "Capacitor",
    category: "Passive Components",
    description: "An ideal capacitor. It stores electrical energy in an electric field. It blocks DC current but allows AC current to pass, making it essential for filtering and decoupling.",
    parameters: "Enter capacitance in Farads. Use multipliers: 'u' (micro), 'n' (nano), 'p' (pico). Example: '10u' or '100n'."
  },
  Inductor: {
    title: "Inductor",
    category: "Passive Components",
    description: "An ideal inductor. It stores electrical energy in a magnetic field. It blocks high-frequency AC but allows DC to pass. Used in filters, transformers, and buck/boost converters.",
    parameters: "Enter inductance in Henrys. Use multipliers: 'm' (milli), 'u' (micro). Example: '100m' or '10u'."
  },
  Transformer1P1S: {
    title: "1P 1S Transformer",
    category: "Transformers",
    description: "Two inductively coupled coils with one primary (1P) and one secondary (1S) winding. Transfers electrical energy between two circuits through electromagnetic induction.",
    parameters: "Currently modeled visually. SPICE coupling requires 'K L1 L2 ratio'."
  },
  Transformer1P1S_CT: {
    title: "1P 1S Center Tapped Transformer",
    category: "Transformers",
    description: "A standard 1P 1S transformer where the secondary coil has an additional connection exactly at its halfway point (the center tap). Often used in full-wave rectifiers and push-pull amplifiers.",
    parameters: "Currently modeled visually."
  },
  Transformer1P2S: {
    title: "1P 2S Transformer",
    category: "Transformers",
    description: "A transformer with one primary winding and two fully isolated secondary windings. Useful for providing multiple isolated voltage rails (e.g. +15V and +5V) from a single input.",
    parameters: "Currently modeled visually."
  },
  Transformer2P1S: {
    title: "2P 1S Transformer",
    category: "Transformers",
    description: "A transformer with two primary windings and one secondary winding. The dual primaries can be wired in series for 240V mains or in parallel for 120V mains.",
    parameters: "Currently modeled visually."
  },
  Transformer2P2S: {
    title: "2P 2S Transformer",
    category: "Transformers",
    description: "A highly versatile transformer featuring dual primary and dual secondary windings. Supports series/parallel configurations on both the input and output stages.",
    parameters: "Currently modeled visually."
  },

  // Diodes
  Diode: {
    title: "PN Junction Diode",
    category: "Semiconductors",
    description: "A standard PN junction diode (like a 1N4148 or 1N4007). It allows current to flow easily in one direction (forward bias) but blocks it in the reverse direction. Used for rectification and clipping.",
    parameters: "No value needed. SPICE model is standard D."
  },
  DiodeZener: {
    title: "Zener Diode",
    category: "Semiconductors",
    description: "A special diode designed to reliably allow current to flow backwards when a certain reverse breakdown voltage (Zener voltage) is reached. Used to create stable reference voltages.",
    parameters: "Defaults to 5.1V Zener breakdown model in engine."
  },
  DiodeSchottky: {
    title: "Schottky Diode",
    category: "Semiconductors",
    description: "A diode with a very low forward voltage drop (0.15V-0.45V) and extremely fast switching action. Ideal for high-frequency applications and power supplies.",
    parameters: "Uses a low-barrier Schottky SPICE model."
  },
  LED: {
    title: "Light Emitting Diode (LED)",
    category: "Semiconductors",
    description: "A specialized diode that emits light when forward biased. It typically has a higher forward voltage drop (e.g. 2V to 3.3V) than a standard silicon diode.",
    parameters: "Defaults to a standard Red LED model (Vf ≈ 2.1V)."
  },
  BridgeRectifier: {
    title: "Bridge Rectifier",
    category: "Semiconductors",
    description: "A full-wave bridge rectifier consisting of four diodes arranged in a bridge circuit. Converts AC input into pulsed DC output.",
    parameters: "Modeled as 4 discrete standard diodes."
  },

  // Transistors
  TransistorNPN: {
    title: "NPN Bipolar Junction Transistor",
    category: "Semiconductors",
    description: "An NPN BJT. A small current entering the Base controls a much larger current flowing from Collector to Emitter. Used for amplification and switching.",
    parameters: "Uses standard NPN SPICE model. Default: 2N3904."
  },
  TransistorPNP: {
    title: "PNP Bipolar Junction Transistor",
    category: "Semiconductors",
    description: "A PNP BJT. Works opposite to NPN: a small current pulled out of the Base controls a large current from Emitter to Collector.",
    parameters: "Uses standard PNP SPICE model. Default: 2N3906."
  },
  MosfetN: {
    title: "N-Channel MOSFET",
    category: "Semiconductors",
    description: "An N-Channel Enhancement-mode MOSFET. A voltage applied to the insulated Gate controls the current between Drain and Source. Extremely common in digital logic and power switching.",
    parameters: "Uses Level-1 NMOS SPICE model. Default: 2N7000."
  },
  MosfetP: {
    title: "P-Channel MOSFET",
    category: "Semiconductors",
    description: "A P-Channel Enhancement-mode MOSFET. Turns on when the Gate voltage is lower than the Source voltage.",
    parameters: "Uses Level-1 PMOS SPICE model. Default: BSS84."
  },
  MosfetN4: {
    title: "4-Terminal IC NMOS (PTM / BSIM)",
    category: "Semiconductors",
    description: "Integrated-circuit 4-terminal N-Channel MOSFET exposing independent Gate (G), Drain (D), Source (S), and Bulk/Substrate (B) pins with W/L geometry sizing for VLSI & analog CMOS design.",
    parameters: "Supports built-in PTM 45nm BSIM4 (LEVEL=54), 180nm BSIM3v3 (LEVEL=49), Level-1, and custom PTM .model decks. Default W=1u, L=45n."
  },
  MosfetP4: {
    title: "4-Terminal IC PMOS (PTM / BSIM)",
    category: "Semiconductors",
    description: "Integrated-circuit 4-terminal P-Channel MOSFET exposing independent Gate (G), Drain (D), Source (S), and N-Well Bulk (B) pins with W/L geometry sizing (Source on top for clean CMOS pull-up wiring).",
    parameters: "Supports built-in PTM 45nm BSIM4 (LEVEL=54), 180nm BSIM3v3 (LEVEL=49), Level-1, and custom PTM .model decks. Default W=2u, L=45n."
  },
  JFET: {
    title: "Junction FET (N-Channel)",
    category: "Semiconductors",
    description: "An N-Channel Junction Field Effect Transistor. A depletion-mode device that is normally on when Gate is 0V.",
    parameters: "Uses JFET SPICE model. Default: J201."
  },
  IGBT: {
    title: "Insulated-Gate Bipolar Transistor",
    category: "Semiconductors",
    description: "An IGBT combines the simple gate-drive characteristics of MOSFETs with the high-current and low-saturation-voltage capability of bipolar transistors.",
    parameters: "Uses IGBT SPICE model. Default: FGA25N120."
  },
  
  // Switches
  SwitchSPST: {
    title: "SPST Switch",
    category: "Switches",
    description: "Single-Pole Single-Throw switch. A simple on/off mechanical switch. In simulation, it is modeled as a voltage-controlled switch or dynamic resistor.",
    parameters: "No value needed."
  },
  switch_spst: {
    title: "SPST Switch",
    category: "Switches",
    description: "Single-Pole Single-Throw interactive switch. Click directly on the canvas to toggle open and closed states live.",
    parameters: "Click on canvas to toggle state. Props: closed (boolean), r_on (ohms), r_off (ohms)."
  },
  PushButton: {
    title: "Push Button",
    category: "Switches",
    description: "A momentary push button switch that is normally open. Closed only while pressed.",
    parameters: "No value needed."
  },
  
  // Digital Logic
  DigitalSwitch: {
    title: "Digital Switch (0/1)",
    category: "Digital",
    description: "A logic switch that toggles the output between 0V (Logic LOW) and 5V (Logic HIGH). Clicking the switch flips its state.",
    parameters: "Set value to '1' for HIGH, or '0' for LOW.",
    default: "0"
  },
  GateAND: { title: "AND Gate", category: "Digital", description: "Outputs HIGH only if all inputs are HIGH. (5V logic)", parameters: "No value needed." },
  GateOR: { title: "OR Gate", category: "Digital", description: "Outputs HIGH if at least one input is HIGH. (5V logic)", parameters: "No value needed." },
  GateNOT: { title: "NOT Gate (Inverter)", category: "Digital", description: "Outputs the inverse of the input. (5V logic)", parameters: "No value needed." },
  GateNAND: { title: "NAND Gate", category: "Digital", description: "Outputs LOW only if all inputs are HIGH. (5V logic)", parameters: "No value needed." },
  GateNOR: { title: "NOR Gate", category: "Digital", description: "Outputs LOW if at least one input is HIGH. (5V logic)", parameters: "No value needed." },
  GateXOR: { title: "XOR Gate", category: "Digital", description: "Outputs HIGH if inputs are different. (5V logic)", parameters: "No value needed." },
  DFlipFlop: { title: "D Flip-Flop", category: "Digital", description: "A D-type data latch. Captures the value of the D-input on the rising edge of the clock.", parameters: "No value needed." },
  JKFlipFlop: { title: "JK Flip-Flop", category: "Digital", description: "A standard JK edge-triggered flip-flop.", parameters: "No value needed." },
  Lamp: { title: "Indicator Lamp", category: "Digital", description: "A visual light bulb that glows when voltage exceeds 2.5V.", parameters: "No value needed." },
  SevenSegment: { title: "7-Segment Display", category: "Digital", description: "A standard common-cathode 7-segment LED display. Inputs A-G light up corresponding segments when HIGH (>2.5V).", parameters: "No value needed." },

  // Standard 74xx Logic Gates (with GND pin)
  logic_nand2: {
    title: "74xx 2-Input NAND Gate",
    category: "Digital",
    description: "Standard 74xx quad 2-input NAND gate. Outputs LOW only when both inputs are HIGH; includes explicit GND reference pin.",
    parameters: "No value needed (TTL 0V/5V thresholds)."
  },
  logic_nor2: {
    title: "74xx 2-Input NOR Gate",
    category: "Digital",
    description: "Standard 74xx quad 2-input NOR gate. Outputs HIGH only when both inputs are LOW; includes explicit GND reference pin.",
    parameters: "No value needed (TTL 0V/5V thresholds)."
  },
  logic_not: {
    title: "74xx NOT Gate (Hex Inverter)",
    category: "Digital",
    description: "Standard 74xx hex inverter gate. Inverts digital logic signal; includes explicit GND reference pin.",
    parameters: "No value needed (TTL 0V/5V thresholds)."
  },
  logic_and2: {
    title: "74xx 2-Input AND Gate",
    category: "Digital",
    description: "Standard 74xx quad 2-input AND gate. Outputs HIGH only when both inputs are HIGH; includes explicit GND reference pin.",
    parameters: "No value needed (TTL 0V/5V thresholds)."
  },
  logic_or2: {
    title: "74xx 2-Input OR Gate",
    category: "Digital",
    description: "Standard 74xx quad 2-input OR gate. Outputs HIGH when either input is HIGH; includes explicit GND reference pin.",
    parameters: "No value needed (TTL 0V/5V thresholds)."
  },
  logic_xor2: {
    title: "74xx 2-Input XOR Gate",
    category: "Digital",
    description: "Standard 74xx quad 2-input XOR gate. Outputs HIGH when inputs differ; includes explicit GND reference pin.",
    parameters: "No value needed (TTL 0V/5V thresholds)."
  },

  // Standard Linear ICs
  ic_lm358: {
    title: "LM358 Dual Operational Amplifier",
    category: "Integrated Circuits",
    description: "Standard 8-pin dual general-purpose operational amplifier IC. Full dual op-amp with separate differential inputs and outputs for both channels, plus VCC and GND supply rails.",
    parameters: "Format: 'LM358'."
  },
  ic_lm555: {
    title: "LM555 Precision Timer IC",
    category: "Integrated Circuits",
    description: "Standard 8-pin precision timer IC for monostable, astable, and PWM pulse generation with complete SPICE behavioral subcircuit (comparators, flip-flop, discharge transistor).",
    parameters: "Format: 'NE555' or 'LM555'."
  },
  ic_lm317: {
    title: "LM317 Adjustable Positive Regulator",
    category: "Integrated Circuits",
    description: "Standard 3-terminal adjustable linear voltage regulator IC. Regulates output to 1.25V above the ADJ pin voltage.",
    parameters: "Format: 'LM317'."
  },
  ic_zener_ref: {
    title: "TL431 Programmable Shunt Reference",
    category: "Integrated Circuits",
    description: "Standard 3-terminal programmable precision shunt voltage reference IC (TL431). Features 2.495V internal reference between REF and ANODE, regulating cathode shunt current.",
    parameters: "Format: 'TL431'."
  },

  // Default fallback
  Default: {
    title: "Component",
    category: "Unknown",
    description: "A schematic component.",
    parameters: "Enter standard value if applicable."
  },
  OpampLM358: {
    title: "LM358 Op-Amp",
    category: "Analog ICs",
    description: "The LM358 is a popular dual op-amp with rail-to-rail output. Operates from 3V–32V single supply. Common in amplifier, comparator, and signal conditioning circuits. Has 5 pins: IN+, IN−, VCC, VEE, OUT.",
    parameters: "Label value (e.g. 'LM358'). Connect VCC (+supply) and VEE (−supply or GND) pins."
  },
  OpampTL071: {
    title: "TL071 JFET Op-Amp",
    category: "Analog ICs",
    description: "The TL071 is a low-noise, JFET-input op-amp with extremely high input impedance (10TΩ). Ideal for audio, active filters, and instrumentation. Very low input bias current minimizes errors. Has 5 pins: IN+, IN−, VCC, VEE, OUT.",
    parameters: "Label value (e.g. 'TL071'). Connect VCC to +15V and VEE to −15V for best performance."
  },
  SchmittTrigger: {
    title: "Schmitt Trigger",
    category: "Analog ICs",
    description: "A comparator with hysteresis. Switches HIGH when input exceeds the upper threshold and stays HIGH until input falls below the lower threshold. Eliminates noise-induced false triggering. Used in debouncing, square-wave oscillators, and wave-shaping.",
    parameters: "Format: 'Vth_high/Vth_low'. Example: '3.3/1.7' triggers at 3.3V rising and 1.7V falling."
  },
  VCSwitch: {
    title: "Voltage-Controlled Switch",
    category: "Analog ICs",
    description: "A switch whose open/closed state is controlled by a voltage applied to CTRL+ and CTRL- pins. When (CTRL+ − CTRL-) exceeds the threshold, the switch closes (RON=1mΩ). Otherwise it opens (ROFF=1GΩ). Models relay coils, analog multiplexers, and signal routing.",
    parameters: "Enter the control voltage threshold in Volts. Example: '2.5' closes when CTRL+ − CTRL- > 2.5V."
  },
  VCCS: {
    title: "VCCS (Voltage-Controlled Current Source)",
    category: "Analog ICs",
    description: "An ideal transconductance element. Output current (OUT+ → OUT-) = transconductance Gm × input voltage (IN+ − IN-). Used to model transistor transconductance, Gm-C filters, and sensor-to-current converters.",
    parameters: "Enter transconductance in Siemens. Example: '0.001' = 1 mS → 1 mA output per 1V input differential."
  },
  InstAmp: {
    title: "Instrumentation Amplifier (INA-style)",
    category: "Analog ICs",
    description: "A precision differential amplifier with very high input impedance and programmable gain. Output = Gain × (IN+ − IN−) + VREF. Used for Wheatstone bridges, ECG/EEG biosignals, and precision measurement where the common-mode voltage must be rejected.",
    parameters: "Enter the numeric gain. Example: '100' means Vout = 100 × (VIN+ − VIN-) + VREF."
  }
};

export function getComponentMetadata(type: string): ComponentMetadata {
  return componentDescriptions[type] || componentDescriptions['Default'];
}

/**
 * Standard Component Definitions for NodeSim
 * Defines component types, metadata, default properties, schematic symbols, and pins.
 */

export interface ComponentPinDef {
  id?: string;
  name: string;
  x: number;
  y: number;
}

export const PINOUT_STUB_CATEGORY = 'Pinout Stubs (No SPICE Model)';
export type SimulationModelStatus = 'spice' | 'behavioral' | 'pinout-stub';

export interface ComponentDefinition {
  id: string;
  name: string;
  category:
    | 'Logic Gates'
    | 'Integrated Circuits'
    | 'Sources & Switches'
    | 'Passive Components'
    | typeof PINOUT_STUB_CATEGORY
    | string;
  description: string;
  defaultProps: Record<string, string | number | boolean | undefined>;
  symbol: string;
  pins: ComponentPinDef[];
  simulationModel?: SimulationModelStatus;
  modelNote?: string;
}

import { PINOUT_STUB_NOTES, isPinoutStubComponent, getPinoutStubNote } from './pinoutStubs';
import { RAW_STANDARD_IC_LIBRARY } from './standardIcCatalog';

export { PINOUT_STUB_NOTES, isPinoutStubComponent, getPinoutStubNote };

export const standardICLibrary: ComponentDefinition[] = RAW_STANDARD_IC_LIBRARY.map((item) => {
  const modelNote = PINOUT_STUB_NOTES[item.id];
  if (!modelNote) {
    return {
      ...item,
      simulationModel: item.simulationModel ?? 'behavioral',
    };
  }
  return {
    ...item,
    category: PINOUT_STUB_CATEGORY,
    simulationModel: 'pinout-stub',
    modelNote,
  };
});

export interface PaletteComponentEntry {
  tab: string;
  category: string;
  type: string;
  value: string;
  label: string;
}

export const ALL_COMPONENTS: PaletteComponentEntry[] = [
  { tab: 'Basic', category: 'Passive', type: 'Resistor', value: '1k', label: 'Resistor' },
  { tab: 'Basic', category: 'Passive', type: 'Load', value: '1k', label: 'Load' },
  { tab: 'Basic', category: 'Passive', type: 'Capacitor', value: '1µF', label: 'Capacitor' },
  { tab: 'Basic', category: 'Passive', type: 'Inductor', value: '1mH', label: 'Inductor' },
  { tab: 'Basic', category: 'Passive', type: 'Potentiometer', value: '10k', label: 'Potentiometer' },
  { tab: 'Basic', category: 'Passive', type: 'potentiometer', value: '10k', label: 'Potentiometer (3-Pin)' },
  { tab: 'Basic', category: 'Passive', type: 'Fuse', value: '', label: 'Fuse' },
  { tab: 'Basic', category: 'Passive', type: 'CoupledInductors', value: '', label: 'Coupled Inductors' },
  { tab: 'Basic', category: 'Passive', type: 'LossyTransmissionLine', value: '', label: 'Lossy Trans. Line' },
  { tab: 'Basic', category: 'Passive', type: 'LosslessTransmissionLine', value: '', label: 'Lossless Trans. Line' },
  { tab: 'Basic', category: 'Passive', type: 'Resistors', value: '', label: 'Resistors Pack' },
  { tab: 'Basic', category: 'Passive', type: 'Transformer1P1S', value: '', label: '1P1S' },
  { tab: 'Basic', category: 'Passive', type: 'Transformer1P1S_CT', value: '', label: '1P1S CT' },
  { tab: 'Basic', category: 'Passive', type: 'Transformer1P2S', value: '', label: '1P2S' },
  { tab: 'Basic', category: 'Passive', type: 'Transformer2P1S', value: '', label: '2P1S' },
  { tab: 'Basic', category: 'Passive', type: 'Transformer2P2S', value: '', label: '2P2S' },
  { tab: 'Basic', category: 'Passive', type: 'Thermistor', value: '10k', label: 'Thermistor NTC' },
  { tab: 'Basic', category: 'Passive', type: 'LDR', value: '1k', label: 'LDR' },
  { tab: 'Basic', category: 'Passive', type: 'Varistor', value: '100k', label: 'Varistor' },

  { tab: 'Basic', category: 'Diodes', type: 'Diode', value: '1N4148', label: 'Diode' },
  { tab: 'Basic', category: 'Diodes', type: 'DiodeZener', value: '1N4728A', label: 'Zener' },
  { tab: 'Basic', category: 'Diodes', type: 'DiodeSchottky', value: 'BAT54', label: 'Schottky' },
  { tab: 'Basic', category: 'Diodes', type: 'LED', value: '', label: 'LED' },
  { tab: 'Basic', category: 'Diodes', type: 'Photodiode', value: '', label: 'Photodiode' },
  { tab: 'Basic', category: 'Diodes', type: 'VaractorDiode', value: '10p', label: 'Varactor' },
  { tab: 'Basic', category: 'Diodes', type: 'TVSDiode', value: 'P6KE33A', label: 'TVS Diode' },

  { tab: 'Basic', category: 'Switches', type: 'SwitchSPST', value: 'SW1', label: 'SPST Switch' },
  { tab: 'Basic', category: 'Switches', type: 'switch_spst', value: 'SW1', label: 'Interactive Switch' },
  { tab: 'Basic', category: 'Switches', type: 'SPDTSwitch', value: '', label: 'SPDT Switch' },
  { tab: 'Basic', category: 'Switches', type: 'DigitalSwitch', value: '0', label: 'Digital Switch' },
  { tab: 'Basic', category: 'Switches', type: 'PushButton', value: '', label: 'Push Button' },
  { tab: 'Basic', category: 'Switches', type: 'Relay', value: '', label: 'Relay' },

  { tab: 'Basic', category: 'Misc', type: 'Ground', value: '0', label: 'Ground' },
  { tab: 'Basic', category: 'Misc', type: 'Connector', value: '', label: 'Connector' },
  { tab: 'Basic', category: 'Misc', type: 'Junction', value: '', label: 'Junction' },
  { tab: 'Basic', category: 'Misc', type: 'CrystalOscillator', value: '16MHz', label: 'Crystal Osc' },
  { tab: 'Basic', category: 'Misc', type: 'Lamp', value: '', label: 'Lamp' },

  { tab: 'Analog', category: 'Transistors', type: 'TransistorNPN', value: '2N3904', label: 'NPN Transistor' },
  { tab: 'Analog', category: 'Transistors', type: 'TransistorPNP', value: '2N3906', label: 'PNP Transistor' },
  { tab: 'Analog', category: 'Transistors', type: 'MosfetN', value: '2N7000', label: 'NMOS (2N7000)' },
  { tab: 'Analog', category: 'Transistors', type: 'MosfetN', value: 'IRF540', label: 'NMOS (IRF540)' },
  { tab: 'Analog', category: 'Transistors', type: 'MosfetP', value: 'BSS84', label: 'PMOS (BSS84)' },
  { tab: 'Analog', category: 'Transistors', type: 'MosfetP', value: 'IRF9540', label: 'PMOS (IRF9540)' },
  { tab: 'Analog', category: 'Transistors', type: 'MosfetN4', value: 'PTM_45NM_NMOS', label: 'IC NMOS 4-Pin (PTM 45nm)' },
  { tab: 'Analog', category: 'Transistors', type: 'MosfetP4', value: 'PTM_45NM_PMOS', label: 'IC PMOS 4-Pin (PTM 45nm)' },
  { tab: 'Analog', category: 'Transistors', type: 'MosfetN4', value: 'PTM_180NM_NMOS', label: 'IC NMOS 4-Pin (180nm)' },
  { tab: 'Analog', category: 'Transistors', type: 'MosfetP4', value: 'PTM_180NM_PMOS', label: 'IC PMOS 4-Pin (180nm)' },
  { tab: 'Analog', category: 'Transistors', type: 'JFET', value: 'J201', label: 'JFET N' },
  { tab: 'Analog', category: 'Transistors', type: 'IGBT', value: 'FGA25N120', label: 'IGBT' },
  { tab: 'Analog', category: 'Transistors', type: 'Phototransistor', value: '', label: 'Phototransistor' },
  { tab: 'Analog', category: 'Transistors', type: 'Darlington', value: '', label: 'Darlington Pair' },

  { tab: 'Analog', category: 'Op-Amps', type: 'Opamp', value: 'LM324', label: 'Ideal Op-Amp' },
  { tab: 'Analog', category: 'Op-Amps', type: 'Opamp5', value: 'LM741', label: 'LM741' },
  { tab: 'Analog', category: 'Op-Amps', type: 'OpampLM358', value: 'LM358', label: 'LM358' },
  { tab: 'Analog', category: 'Op-Amps', type: 'OpampTL071', value: 'TL071', label: 'TL071' },
  { tab: 'Analog', category: 'Op-Amps', type: 'Comparator', value: 'LM311', label: 'Comparator' },
  { tab: 'Analog', category: 'Op-Amps', type: 'SchmittTrigger', value: '3.3/1.7', label: 'Schmitt Trigger' },
  { tab: 'Analog', category: 'Op-Amps', type: 'VCSwitch', value: '2.5', label: 'VC Switch' },
  { tab: 'Analog', category: 'Op-Amps', type: 'VCCS', value: '0.001', label: 'VCCS' },
  { tab: 'Analog', category: 'Op-Amps', type: 'VCVS', value: '10', label: 'VCVS' },
  { tab: 'Analog', category: 'Op-Amps', type: 'CCCS', value: '10', label: 'CCCS' },
  { tab: 'Analog', category: 'Op-Amps', type: 'CCVS', value: '1000', label: 'CCVS' },
  { tab: 'Analog', category: 'Op-Amps', type: 'InstAmp', value: '100', label: 'Inst. Amp' },

  { tab: 'Analog', category: 'Power', type: 'BridgeRectifier', value: '', label: 'Bridge Rectifier' },
  { tab: 'Analog', category: 'Power', type: 'ThyristorSCR', value: '2N5060', label: 'SCR' },
  { tab: 'Analog', category: 'Power', type: 'TRIAC', value: '', label: 'TRIAC' },
  { tab: 'Analog', category: 'Power', type: 'DIAC', value: '', label: 'DIAC' },
  { tab: 'Analog', category: 'Power', type: 'Optocoupler', value: 'PC817', label: 'Optocoupler' },
  { tab: 'Analog', category: 'Power', type: 'VoltageRegulator7805', value: '', label: '7805 Regulator' },
  { tab: 'Analog', category: 'Power', type: 'VoltageRegulator7809', value: '', label: '7809 Regulator' },
  { tab: 'Analog', category: 'Power', type: 'VoltageRegulator7812', value: '', label: '7812 Regulator' },
  { tab: 'Analog', category: 'Power', type: 'VoltageRegulatorLM317', value: '', label: 'LM317 Regulator' },
  { tab: 'Analog', category: 'Power', type: 'VoltageRegulatorAMS1117', value: '3.3V', label: 'AMS1117 LDO' },
  { tab: 'Analog', category: 'Power', type: 'BuckConverter', value: '0.5', label: 'Buck Converter' },
  { tab: 'Analog', category: 'Power', type: 'CurrentMirror', value: '', label: 'Current Mirror' },

  { tab: 'Analog', category: 'Integrated Circuits', type: 'ic_lm358', value: 'LM358', label: 'LM358 Dual Op-Amp' },
  { tab: 'Analog', category: 'Integrated Circuits', type: 'ic_tl072', value: 'TL072', label: 'TL072 Dual JFET Op-Amp' },
  { tab: 'Analog', category: 'Integrated Circuits', type: 'ic_lm555', value: 'NE555', label: 'LM555 Timer IC' },
  { tab: 'Analog', category: 'Integrated Circuits', type: 'ic_lm317', value: 'LM317', label: 'LM317 Adj. Regulator' },
  { tab: 'Analog', category: 'Integrated Circuits', type: 'ic_zener_ref', value: 'TL431', label: 'TL431 Shunt Ref' },

  { tab: 'Digital', category: 'Logic Gates', type: 'logic_nand2', value: '', label: '74xx NAND (4-pin)' },
  { tab: 'Digital', category: 'Logic Gates', type: 'logic_nor2', value: '', label: '74xx NOR (4-pin)' },
  { tab: 'Digital', category: 'Logic Gates', type: 'logic_not', value: '', label: '74xx NOT (3-pin)' },
  { tab: 'Digital', category: 'Logic Gates', type: 'logic_and2', value: '', label: '74xx AND (4-pin)' },
  { tab: 'Digital', category: 'Logic Gates', type: 'logic_or2', value: '', label: '74xx OR (4-pin)' },
  { tab: 'Digital', category: 'Logic Gates', type: 'logic_xor2', value: '', label: '74xx XOR (4-pin)' },
  { tab: 'Digital', category: 'Logic Gates', type: 'GateAND', value: '', label: 'AND Gate' },
  { tab: 'Digital', category: 'Logic Gates', type: 'GateOR', value: '', label: 'OR Gate' },
  { tab: 'Digital', category: 'Logic Gates', type: 'GateNOT', value: '', label: 'NOT Gate' },
  { tab: 'Digital', category: 'Logic Gates', type: 'GateNAND', value: '', label: 'NAND Gate' },
  { tab: 'Digital', category: 'Logic Gates', type: 'GateNOR', value: '', label: 'NOR Gate' },
  { tab: 'Digital', category: 'Logic Gates', type: 'GateXOR', value: '', label: 'XOR Gate' },
  { tab: 'Digital', category: 'Logic Gates', type: 'GateXNOR', value: '', label: 'XNOR Gate' },
  { tab: 'Digital', category: 'Logic Gates', type: 'GateBuffer', value: '', label: 'Buffer' },
  { tab: 'Digital', category: 'Logic Gates', type: 'IC74HC04', value: '', label: '74HC04' },
  { tab: 'Digital', category: 'Logic Gates', type: 'IC74HC00', value: '', label: '74HC00' },
  { tab: 'Digital', category: 'Logic Gates', type: 'IC74HC86', value: '', label: '74HC86' },
  { tab: 'Digital', category: 'Logic Gates', type: 'IC74HC138', value: '', label: '74HC138' },
  { tab: 'Digital', category: 'Logic Gates', type: 'IC74HC164', value: '', label: '74HC164' },

  { tab: 'Digital', category: 'Timers & Counters', type: 'Timer555', value: 'NE555', label: '555 Timer' },
  { tab: 'Digital', category: 'Timers & Counters', type: 'IC74HC595', value: '', label: '74HC595' },

  { tab: 'Digital', category: 'Flip-Flops', type: 'DFlipFlop', value: '', label: 'D Flip-Flop' },
  { tab: 'Digital', category: 'Flip-Flops', type: 'JKFlipFlop', value: '', label: 'JK Flip-Flop' },
  { tab: 'Digital', category: 'Flip-Flops', type: 'SRFlipFlop', value: '', label: 'SR Flip-Flop' },
  { tab: 'Digital', category: 'Flip-Flops', type: 'TFlipFlop', value: '', label: 'T Flip-Flop' },

  { tab: 'Digital', category: 'Memory', type: 'DIP14', value: '', label: 'DIP-14 IC' },
  { tab: 'Digital', category: 'Memory', type: 'SevenSegment', value: '', label: '7-Segment' },

  { tab: 'Sources', category: 'Voltage Sources', type: 'ACSource', value: '1Vpk 1kHz', label: 'AC Voltage' },
  { tab: 'Sources', category: 'Voltage Sources', type: 'DCSource', value: '5V', label: 'DC Voltage' },
  { tab: 'Sources', category: 'Voltage Sources', type: 'ClockVoltage', value: '5V', label: 'Clock Voltage' },
  { tab: 'Sources', category: 'Voltage Sources', type: 'TriangularVoltage', value: '', label: 'Triangular' },
  { tab: 'Sources', category: 'Voltage Sources', type: 'StepVoltage', value: '', label: 'Step Voltage' },
  { tab: 'Sources', category: 'Voltage Sources', type: 'PulseVoltage', value: '5V', label: 'Pulse Voltage' },
  { tab: 'Sources', category: 'Voltage Sources', type: 'AMVoltage', value: '', label: 'AM Voltage' },
  { tab: 'Sources', category: 'Voltage Sources', type: 'FMVoltage', value: '', label: 'FM Voltage' },
  { tab: 'Sources', category: 'Voltage Sources', type: 'ChirpVoltage', value: '', label: 'Chirp Voltage' },
  { tab: 'Sources', category: 'Voltage Sources', type: 'ThermalNoise', value: '', label: 'Thermal Noise' },
  { tab: 'Sources', category: 'Voltage Sources', type: 'ArbitraryVoltageSource', value: '', label: 'Arb. Voltage' },
  { tab: 'Sources', category: 'Voltage Sources', type: 'ThreePhaseDelta', value: '', label: '3-Ph Delta' },
  { tab: 'Sources', category: 'Voltage Sources', type: 'ThreePhaseWye', value: '', label: '3-Ph Wye' },

  { tab: 'Sources', category: 'Current Sources', type: 'ACCurrent', value: '1A', label: 'AC Current' },
  { tab: 'Sources', category: 'Current Sources', type: 'DCCurrent', value: '1A', label: 'DC Current' },
  { tab: 'Sources', category: 'Current Sources', type: 'ClockCurrent', value: '', label: 'Clock Current' },
  { tab: 'Sources', category: 'Current Sources', type: 'TriangularCurrent', value: '', label: 'Triang. Current' },
  { tab: 'Sources', category: 'Current Sources', type: 'StepCurrent', value: '', label: 'Step Current' },
  { tab: 'Sources', category: 'Current Sources', type: 'PulseCurrent', value: '', label: 'Pulse Current' },
  { tab: 'Sources', category: 'Current Sources', type: 'FMCurrent', value: '', label: 'FM Current' },
  { tab: 'Sources', category: 'Current Sources', type: 'ChirpCurrent', value: '', label: 'Chirp Current' },
  { tab: 'Sources', category: 'Current Sources', type: 'ArbitraryCurrentSource', value: '', label: 'Arb. Current' },

  { tab: 'Instruments', category: 'Probes & Meters', type: 'ProbeVoltage', value: '', label: 'Voltage Probe' },
  { tab: 'Instruments', category: 'Probes & Meters', type: 'ProbeCurrent', value: '', label: 'Current Probe' },
  { tab: 'Instruments', category: 'Probes & Meters', type: 'Voltmeter', value: '', label: 'Voltmeter' },
  { tab: 'Instruments', category: 'Probes & Meters', type: 'Ammeter', value: '', label: 'Ammeter' },
  { tab: 'Instruments', category: 'Probes & Meters', type: 'Wattmeter', value: '', label: 'Wattmeter' },
  { tab: 'Instruments', category: 'Probes & Meters', type: 'TextAnnotation', value: 'Text', label: 'Text Ann.' },
];

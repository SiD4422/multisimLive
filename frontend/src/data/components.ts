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

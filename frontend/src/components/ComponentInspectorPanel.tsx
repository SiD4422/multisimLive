import React, { useState, useEffect } from 'react';
import { useSchematicStore, type SchematicComponent } from '../store/useSchematicStore';
import { useShallow } from 'zustand/react/shallow';
import { X, Zap, Settings, Activity, ActivitySquare, Timer, Waves, SlidersHorizontal, Trash2, ChevronDown, ChevronRight, AlertTriangle } from 'lucide-react';
import { getComponentMetadata } from '../utils/ComponentDescriptions';
import { parseSpiceToFloat } from '../utils/netlister';
import { getPinoutStubNote } from '../data/components';
import { getPresetsForMosfetType, isFourTerminalMosfetType, parseMosfet4Spec } from '../data/ptmModels';

const COMPONENT_DESCRIPTIONS: Record<string, string> = {
  Resistor: 'Two-terminal passive component',
  Capacitor: 'Energy storage — blocks DC, passes AC',
  Inductor: 'Energy storage — opposes current change',
  Diode: 'One-way current valve',
  TransistorNPN: 'NPN bipolar junction transistor',
  TransistorPNP: 'PNP bipolar junction transistor',
  MosfetN: 'N-channel MOSFET switch/amplifier',
  MosfetP: 'P-channel MOSFET switch/amplifier',
  MosfetN4: '4-terminal IC NMOS (D, G, S, Bulk) with W/L sizing',
  MosfetP4: '4-terminal IC PMOS (D, G, S, Bulk) with W/L sizing',
  DCSource: 'Ideal DC voltage source',
  ACSource: 'Sinusoidal AC voltage source',
  Opamp: 'Ideal operational amplifier',
  Ground: 'Reference node (0V)',
};

const UNIT_OPTIONS: Record<string, string[]> = {
  Resistor: ['Ω', 'kΩ', 'MΩ'],
  Capacitor: ['F', 'mF', 'µF', 'nF', 'pF'],
  Inductor: ['H', 'mH', 'µH', 'nH'],
  DCSource: ['V', 'mV'],
  ACSource: ['V', 'mV'],
};

function formatWithUnit(baseValue: number, unitStr: string) {
  if (unitStr === 'Ω' || unitStr === 'F' || unitStr === 'H' || unitStr === 'V') return `${baseValue}`;
  if (unitStr === 'kΩ') return `${baseValue / 1e3}k`;
  if (unitStr === 'MΩ') return `${baseValue / 1e6}Meg`;
  if (unitStr === 'mF' || unitStr === 'mH' || unitStr === 'mV') return `${baseValue * 1e3}m`;
  if (unitStr === 'µF' || unitStr === 'µH') return `${baseValue * 1e6}u`;
  if (unitStr === 'nF' || unitStr === 'nH') return `${baseValue * 1e9}n`;
  if (unitStr === 'pF') return `${baseValue * 1e12}p`;
  return `${baseValue}`;
}

// old import replaced cleanly via single top import
import { AnalysisSettings } from './AnalysisSettings';
import { componentDisplayValue, normalizeValue, validateValue, COMPONENT_UNITS } from '../utils/valueFormatter';
import {
  getAcFrequencyLogSlider,
  getPassiveSliderSpec,
  getVoltageOrCurrentSliderSpec,
  scheduleLiveResimulation,
} from '../utils/liveSimulation';
import { isSweepableComponent } from '../utils/parametricSweep';

function parseValueWithUnit(raw: string): { num: string; unit: string } {
  const m = raw.trim().match(/^([+-]?[\d.]+)\s*([kKmMuU\u00b5nNpP]?)(\u03a9|F|H|ohm|ohms?)?$/i);
  if (!m) return { num: raw, unit: '' };
  const prefix = m[2] || '';
  if (prefix === 'M') return { num: m[1], unit: 'M' };
  if (prefix === 'µ' || prefix === '\u00b5') return { num: m[1], unit: 'u' };
  return { num: m[1], unit: prefix.toLowerCase() };
}

function buildValueString(num: string, unit: string, compType: string): string {
  const suffix = compType === 'Resistor' ? '\u03a9' : compType === 'Capacitor' ? 'F' : 'H';
  return `${num}${unit}${suffix}`;
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function parseValue(type: string, rawVal: string): InspectorFields {
  const val = rawVal || '';
  const parts = val.split(' ');

  switch (type) {
    case 'Resistor':
    case 'Capacitor':
    case 'Inductor':
    case 'Potentiometer':
    case 'DCSource':
    case 'DCCurrent':
    case 'ClockVoltage':
    case 'ClockCurrent':
    case 'DiodeZener':
      return { main: val };
    
    case 'ACSource':
    case 'ACCurrent':
      return {
        amplitude: parts[0] ? parts[0].replace('Vpk', '').replace('Apk', '').replace('V', '').replace('A', '') : '1',
        frequency: parts[1] ? parts[1].replace('Hz', '') : '1k'
      };

    case 'PulseVoltage':
    case 'PulseCurrent':
      if (parts.length >= 7) {
        return { v1: parts[0], v2: parts[1], delay: parts[2], rise: parts[3], fall: parts[4], width: parts[5], period: parts[6] };
      }
      return { main: val };

    case 'AMVoltage': case 'FMVoltage': case 'ChirpVoltage': case 'StepVoltage':
    case 'TriangularVoltage': case 'TriangularCurrent': case 'StepCurrent':
    case 'FMCurrent': case 'ChirpCurrent':
      if (parts.length >= 2) {
        return {
          amplitude: parts[0] ? parts[0].replace('Vpk', '').replace('Apk', '') : '1',
          frequency: parts[1] ? parts[1].replace('Hz', '') : '1k'
        };
      }
      return { main: val };

    default:
      return { main: val };
  }
}

type InspectorFields = Record<string, string>;

interface LocalVisualState {
  showLabel: boolean;
  labelPosition: string;
  color: string;
}

interface InputGroupProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  icon?: React.ComponentType<{ size?: number; style?: React.CSSProperties }>;
  type?: string;
}

function stringifyValue(type: string, fields: InspectorFields) {
  switch (type) {
    case 'ACSource': return `${fields.amplitude || '1'}Vpk ${fields.frequency || '1k'}Hz`;
    case 'ACCurrent': return `${fields.amplitude || '1'}Apk ${fields.frequency || '1k'}Hz`;
    case 'PulseVoltage':
    case 'PulseCurrent':
      if (fields.v1 !== undefined) {
        return `${fields.v1} ${fields.v2} ${fields.delay} ${fields.rise} ${fields.fall} ${fields.width} ${fields.period}`;
      }
      return fields.main || '';
    case 'AMVoltage': case 'FMVoltage': case 'ChirpVoltage': case 'StepVoltage': case 'TriangularVoltage':
      if (fields.amplitude !== undefined) return `${fields.amplitude}Vpk ${fields.frequency}Hz`;
      return fields.main || '';
    case 'TriangularCurrent': case 'StepCurrent': case 'FMCurrent': case 'ChirpCurrent':
      if (fields.amplitude !== undefined) return `${fields.amplitude}Apk ${fields.frequency}Hz`;
      return fields.main || '';
    default:
      return fields.main || '';
  }
}

// Default values per component type
const DEFAULT_VALUES: Record<string, string> = {
  Resistor: '1k',
  Capacitor: '10u',
  Inductor: '1m',
  Potentiometer: '10k',
  DCSource: '5',
  DCCurrent: '1m',
  ACSource: '5Vpk 1kHz',
  ACCurrent: '1Apk 1kHz',
  PulseVoltage: '0 5 0 1u 1u 5m 10m',
  PulseCurrent: '0 1m 0 1u 1u 5m 10m',
  DiodeZener: '5.1',
  ClockVoltage: '5',
  ClockCurrent: '1m',
  MosfetN4: 'PTM_45NM_NMOS',
  MosfetP4: 'PTM_45NM_PMOS',
};

// ── Field Sub-components ─────────────────────────────────────────────────────

const InputGroup = ({ label, value, onChange, placeholder, icon: Icon, type = 'text' }: InputGroupProps) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 12 }}>
    <label style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'flex', alignItems: 'center', gap: 6 }}>
      {Icon && <Icon size={12} style={{ color: '#3b82f6' }} />}
      {label}
    </label>
    <input
      type={type}
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      style={{ width: '100%', border: '1px solid #d1d5db', borderRadius: 6, padding: '8px 12px', fontSize: 13, fontFamily: 'monospace', outline: 'none', boxSizing: 'border-box', background: '#fff' }}
    />
  </div>
);

// ── Main Merged Panel ─────────────────────────────────────────────────────────

export const ComponentInspectorPanel: React.FC = () => {
  const {
    components,
    selectedComponentId,
    isConfigOpen,
    setIsConfigOpen,
    updateComponentProperties,
    deleteComponent,
    configActiveTab: activeTab,
    setConfigActiveTab: setActiveTab,
  } = useSchematicStore(useShallow((s) => ({
    components: s.components,
    selectedComponentId: s.selectedComponentId,
    isConfigOpen: s.isConfigOpen,
    setIsConfigOpen: s.setIsConfigOpen,
    updateComponentProperties: s.updateComponentProperties,
    deleteComponent: s.deleteComponent,
    configActiveTab: s.configActiveTab,
    setConfigActiveTab: s.setConfigActiveTab,
  })));
  const activeComponent = components.find(c => c.id === selectedComponentId);

  if (!isConfigOpen) return null;

  return (
    <div className="right-panel-wrapper" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>

      {/* ── Tab Header ── */}
      <div style={{ display: 'flex', borderBottom: '2px solid #e5e7eb', backgroundColor: '#fff', flexShrink: 0 }}>
        <button
          onClick={() => setActiveTab('properties')}
          style={{
            flex: 1, padding: '12px 8px', fontSize: '12px', fontWeight: 700,
            border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
            borderBottom: activeTab === 'properties' ? '3px solid #2563eb' : '3px solid transparent',
            color: activeTab === 'properties' ? '#2563eb' : '#6b7280',
            backgroundColor: 'transparent', textTransform: 'uppercase', letterSpacing: '0.05em',
            transition: 'all 0.15s'
          }}
        >
          <Zap size={14} /> Properties
        </button>
        <button
          onClick={() => setActiveTab('simulation')}
          style={{
            flex: 1, padding: '12px 8px', fontSize: '12px', fontWeight: 700,
            border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
            borderBottom: activeTab === 'simulation' ? '3px solid #16a34a' : '3px solid transparent',
            color: activeTab === 'simulation' ? '#16a34a' : '#6b7280',
            backgroundColor: 'transparent', textTransform: 'uppercase', letterSpacing: '0.05em',
            transition: 'all 0.15s'
          }}
        >
          <SlidersHorizontal size={14} /> Simulation
        </button>
        <button
          onClick={() => setIsConfigOpen(false)}
          style={{ padding: '12px', border: 'none', cursor: 'pointer', color: '#9ca3af', backgroundColor: 'transparent' }}
        >
          <X size={16} />
        </button>
      </div>

      {/* ── Properties Tab ── */}
      {activeTab === 'properties' && (
        <div style={{ flex: 1, overflowY: 'auto', padding: '16px' }}>
          {!activeComponent ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '220px', gap: 12, color: '#9ca3af', textAlign: 'center', padding: '16px 8px' }}>
              <Settings size={44} style={{ color: '#d1d5db' }} aria-hidden="true" />
              <p style={{ fontSize: '13px', fontWeight: 500, color: '#6b7280', margin: 0 }}>
                Select a component on the canvas to view its detailed properties.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('simulation')}
                style={{
                  marginTop: 4,
                  padding: '7px 12px',
                  borderRadius: 7,
                  border: '1px solid #d1d5db',
                  background: '#ffffff',
                  color: '#16a34a',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Open Simulation Settings →
              </button>
            </div>
          ) : (
            <ComponentPropertiesEditor
              key={activeComponent.id}
              activeComponent={activeComponent}
              updateComponentProperties={updateComponentProperties}
              deleteComponent={deleteComponent}
              setIsConfigOpen={setIsConfigOpen}
            />
          )}
        </div>
      )}

      {/* ── Simulation Tab ── */}
      {activeTab === 'simulation' && (
        <div style={{ flex: 1, overflowY: 'auto' }}>
          <AnalysisSettings isOpen={true} onClose={undefined} />
        </div>
      )}
    </div>
  );
};

interface ComponentPropertiesEditorProps {
  activeComponent: SchematicComponent;
  updateComponentProperties: (id: string, newProps: Partial<SchematicComponent>) => void;
  deleteComponent: (id: string) => void;
  setIsConfigOpen: (isOpen: boolean) => void;
}

const ComponentPropertiesEditor: React.FC<ComponentPropertiesEditorProps> = ({
  activeComponent,
  updateComponentProperties,
  deleteComponent,
  setIsConfigOpen,
}) => {
  const { customModels, updateComponentProp } = useSchematicStore(useShallow((s) => ({
    customModels: s.customModels,
    updateComponentProp: s.updateComponentProp,
  })));
  const isFourPinMosfet = isFourTerminalMosfetType(activeComponent.type);
  const initialMosSpec = isFourPinMosfet ? parseMosfet4Spec(activeComponent, customModels) : null;
  const [mosW, setMosW] = useState<string>(() => (activeComponent.props?.w !== undefined ? String(activeComponent.props.w) : (initialMosSpec?.w || '1u')));
  const [mosL, setMosL] = useState<string>(() => (activeComponent.props?.l !== undefined ? String(activeComponent.props.l) : (initialMosSpec?.l || '45n')));
  const [mosM, setMosM] = useState<string>(() => (activeComponent.props?.m !== undefined ? String(activeComponent.props.m) : (initialMosSpec?.m || '1')));

  const isRCLType = activeComponent.type === 'Resistor' || activeComponent.type === 'Capacitor' || activeComponent.type === 'Inductor';
  const parsedInitialNum = parseValueWithUnit(activeComponent.value || '').num;
  const parsedInitialFloat = parseFloat(parsedInitialNum);
  const needsDefaultRepair = isRCLType && (!parsedInitialNum || isNaN(parsedInitialFloat) || parsedInitialFloat <= 0);
  const effectiveInitialValue = needsDefaultRepair
    ? (DEFAULT_VALUES[activeComponent.type] || '1k')
    : (activeComponent.value || '');

  const [designator] = useState(() => activeComponent.id || '');
  const [fields, setFields] = useState<InspectorFields>(() => parseValue(activeComponent.type, effectiveInitialValue));
  const [rclInput, setRclInput] = useState<string>(() => parseValueWithUnit(effectiveInitialValue).num);
  const [valueError, setValueError] = useState<string | null>(null);

  const [showVisual, setShowVisual] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [localVisual, setLocalVisual] = useState<LocalVisualState>({ showLabel: true, labelPosition: 'Top', color: 'Default' });

  useEffect(() => {
    if (needsDefaultRepair) {
      updateComponentProperties(activeComponent.id, { value: effectiveInitialValue });
    }
  }, [needsDefaultRepair, activeComponent.id, effectiveInitialValue, updateComponentProperties]);

  const updateField = (key: string, val: string) => {
    setFields((prev) => ({ ...prev, [key]: val }));
  };

  const handleSave = () => {
    if (!activeComponent || !designator.trim()) return;
    const isRCLComp = activeComponent.type === 'Resistor' || activeComponent.type === 'Capacitor' || activeComponent.type === 'Inductor';
    if (isRCLComp) {
      const numVal = parseFloat(rclInput);
      if (isNaN(numVal) || numVal <= 0) {
        const prevNum = parseValueWithUnit(activeComponent.value || '').num;
        const prevVal = parseFloat(prevNum);
        const safeNum = (!isNaN(prevVal) && prevVal > 0) ? prevNum : '1';
        setRclInput(safeNum);
        setValueError(null);
        const { unit } = parseValueWithUnit(activeComponent.value || '');
        const valStr = buildValueString(safeNum, unit, activeComponent.type);
        updateComponentProperties(activeComponent.id, { id: designator.trim(), value: valStr });
        updateField('main', valStr);
        return;
      }
    } else if (COMPONENT_UNITS[activeComponent.type]) {
      const res = validateValue(fields.main || '', activeComponent.type);
      if (!res.valid) return;
    }
    const newValue = stringifyValue(activeComponent.type, fields);
    updateComponentProperties(activeComponent.id, {
      id: designator.trim(),
      value: newValue.trim(),
    });
    if (newValue.trim() !== (activeComponent.value || '').trim()) {
      scheduleLiveResimulation();
    }
  };

  const handleSetDefault = () => {
    if (!activeComponent) return;
    const def = DEFAULT_VALUES[activeComponent.type];
    if (def) {
      const parsed = parseValue(activeComponent.type, def);
      setFields(parsed);
      setRclInput(parseValueWithUnit(def).num);
      setValueError(null);
      const newValue = stringifyValue(activeComponent.type, parsed);
      updateComponentProperties(activeComponent.id, { id: designator.trim(), value: newValue.trim() });
      scheduleLiveResimulation();
    }
  };

  const updateComponent = (id: string, newProps: { value: string }) => {
    updateField('main', newProps.value);
    updateComponentProperties(id, newProps);
    scheduleLiveResimulation();
  };

  const updateFieldLive = (key: string, val: string) => {
    const nextFields = { ...fields, [key]: val };
    setFields(nextFields);
    if (!activeComponent) return;
    const nextValue = stringifyValue(activeComponent.type, nextFields).trim();
    if (nextValue) {
      updateComponentProperties(activeComponent.id, { value: nextValue });
      scheduleLiveResimulation();
    }
  };

  const renderFields = () => {
    if (!activeComponent) return null;

    if (fields.amplitude !== undefined && fields.frequency !== undefined) {
      const ampNum = parseFloat(fields.amplitude) || 1;
      const ampMax = Math.max(24, Math.ceil(ampNum * 2));
      const freqSlider = getAcFrequencyLogSlider(fields.frequency);
      const isAcUnitCurrent = activeComponent.type.includes('Current');
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <InputGroup label="Amplitude" value={fields.amplitude} onChange={(v: string) => updateFieldLive('amplitude', v)} placeholder="e.g. 5" icon={Waves} />
            <InputGroup label="Frequency" value={fields.frequency} onChange={(v: string) => updateFieldLive('frequency', v)} placeholder="e.g. 1k" icon={Activity} />
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#6b7280', marginBottom: 2 }}>
              <span>Live Amplitude</span>
              <span style={{ fontFamily: 'monospace', color: '#2563eb' }}>{ampNum}{isAcUnitCurrent ? 'Apk' : 'Vpk'}</span>
            </div>
            <input
              type="range"
              aria-label="Live Amplitude Slider"
              min={0.1}
              max={ampMax}
              step={0.1}
              value={Math.min(ampMax, Math.max(0.1, ampNum))}
              onChange={(e) => updateFieldLive('amplitude', e.target.value)}
              style={{ width: '100%', cursor: 'pointer', accentColor: '#2563eb' }}
            />
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#6b7280', marginBottom: 2 }}>
              <span>Live Frequency (Log)</span>
              <span style={{ fontFamily: 'monospace', color: '#2563eb' }}>{freqSlider.hzFromPos(freqSlider.sliderPos).label}</span>
            </div>
            <input
              type="range"
              aria-label="Live Frequency Slider"
              min={0}
              max={100}
              step={1}
              value={freqSlider.sliderPos}
              onChange={(e) => {
                const next = freqSlider.hzFromPos(Number(e.target.value));
                updateFieldLive('frequency', next.spiceStr);
              }}
              style={{ width: '100%', cursor: 'pointer', accentColor: '#2563eb' }}
            />
          </div>
        </div>
      );
    }

    if (fields.v1 !== undefined) {
      return (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <InputGroup label="V_Initial" value={fields.v1} onChange={(v: string) => updateFieldLive('v1', v)} placeholder="0" />
            <InputGroup label="V_Pulse" value={fields.v2} onChange={(v: string) => updateFieldLive('v2', v)} placeholder="5" />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
            <InputGroup label="Delay" value={fields.delay} onChange={(v: string) => updateFieldLive('delay', v)} placeholder="0" />
            <InputGroup label="Rise Time" value={fields.rise} onChange={(v: string) => updateFieldLive('rise', v)} placeholder="1u" />
            <InputGroup label="Fall Time" value={fields.fall} onChange={(v: string) => updateFieldLive('fall', v)} placeholder="1u" />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <InputGroup label="Pulse Width" value={fields.width} onChange={(v: string) => updateFieldLive('width', v)} placeholder="10u" icon={Timer} />
            <InputGroup label="Period" value={fields.period} onChange={(v: string) => updateFieldLive('period', v)} placeholder="20u" icon={ActivitySquare} />
          </div>
        </>
      );
    }

    if (activeComponent.type === 'potentiometer') {
      const wiper = activeComponent.props?.wiper_position ?? 50;
      const totalR = activeComponent.props?.total_resistance ?? 10000;
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 12 }}>
          <div style={{ padding: '8px 0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#94a3b8' }}>
                Wiper Position: {wiper}%
              </label>
            </div>
            <input
              type="range"
              aria-label="Potentiometer Wiper Position"
              min={0}
              max={100}
              step={1}
              value={wiper}
              onChange={(e) => {
                const newWiper = Number(e.target.value);
                useSchematicStore.getState().updateComponentProp(activeComponent.id, 'wiper_position', newWiper);
              }}
              style={{ width: '100%', marginTop: 4, cursor: 'pointer', accentColor: '#2563eb' }}
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label htmlFor="inspector-pot-total-r" style={{ fontSize: 12, fontWeight: 600, color: '#94a3b8' }}>
              Total Resistance
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <input
                id="inspector-pot-total-r"
                type="number"
                min={0.001}
                step="any"
                value={totalR}
                onChange={(e) => {
                  const newTotal = parseFloat(e.target.value) || 0;
                  useSchematicStore.getState().updateComponentProp(activeComponent.id, 'total_resistance', newTotal);
                }}
                style={{
                  flex: 1, padding: '6px 8px', background: '#1e293b', border: '1px solid #334155',
                  borderRadius: 6, color: '#e2e8f0', fontSize: 13
                }}
              />
              <span style={{ fontSize: 13, color: '#94a3b8', fontWeight: 600 }}>Ω</span>
            </div>
          </div>
        </div>
      );
    }

    if (activeComponent.type === 'switch_spst' || activeComponent.type === 'PushButton' || activeComponent.type === 'SwitchSPST') {
      const isClosed = activeComponent.type === 'switch_spst'
        ? activeComponent.props?.closed === true
        : activeComponent.type === 'PushButton'
          ? (activeComponent.props?.closed === true || /^(closed|on|pressed|1)$/i.test(String(activeComponent.value || '').trim()))
          : activeComponent.value !== 'Open';
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: '#94a3b8' }}>
            Switch State
          </div>
          <button
            type="button"
            onClick={() => {
              const newClosed = !isClosed;
              useSchematicStore.getState().updateComponentProp(activeComponent.id, 'closed', newClosed);
              if (activeComponent.type !== 'switch_spst') {
                useSchematicStore.getState().updateComponentValue(activeComponent.id, newClosed ? 'Closed' : 'Open');
              }
            }}
            style={{
              padding: '8px 12px',
              borderRadius: 6,
              border: 'none',
              fontWeight: 700,
              fontSize: 13,
              cursor: 'pointer',
              background: isClosed ? '#22c55e' : '#ef4444',
              color: '#fff'
            }}
          >
            {isClosed ? 'CLOSED (ON)' : 'OPEN (OFF)'}
          </button>
        </div>
      );
    }

    if (activeComponent.type === 'SPDTSwitch') {
      const isNC = activeComponent.props?.closed === true || /^(nc|closed|on|1)$/i.test(String(activeComponent.value || '').trim());
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: '#94a3b8' }}>
            Switch Position
          </div>
          <button
            type="button"
            onClick={() => {
              const nextNC = !isNC;
              useSchematicStore.getState().updateComponentProp(activeComponent.id, 'closed', nextNC);
              useSchematicStore.getState().updateComponentValue(activeComponent.id, nextNC ? 'NC' : 'NO');
            }}
            style={{
              padding: '8px 12px',
              borderRadius: 6,
              border: 'none',
              fontWeight: 700,
              fontSize: 13,
              cursor: 'pointer',
              background: isNC ? '#f59e0b' : '#22c55e',
              color: '#fff'
            }}
          >
            {isNC ? 'COM → NC' : 'COM → NO'}
          </button>
        </div>
      );
    }

    // Simple single-value component — add normalize-on-blur, validation, live slider, and display hint
    const comp = activeComponent;
    const isRCL = comp.type === 'Resistor' || comp.type === 'Capacitor' || comp.type === 'Inductor';
    const isSimpleType = !!COMPONENT_UNITS[activeComponent.type];
    const displayHint = isSimpleType && fields.main
      ? componentDisplayValue(fields.main, activeComponent.type)
      : null;
    const showHint = displayHint && displayHint !== fields.main;
    
    if (isFourPinMosfet) {
      const comp = activeComponent;
      const presets = getPresetsForMosfetType(comp.type);
      const customKeys = Object.keys(customModels);
      const spec = parseMosfet4Spec(comp, customModels);
      const modelMissing = !spec.builtinPreset && !spec.customModelKey;
      const wNum = parseSpiceToFloat(mosW);
      const lNum = parseSpiceToFloat(mosL);
      const wlRatio = wNum > 0 && lNum > 0 ? (wNum / lNum).toFixed(2).replace(/\.00$/, '') : null;

      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label htmlFor="inspector-mos4-preset" style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Technology / Model Preset
            </label>
            <select
              id="inspector-mos4-preset"
              value={presets.some((p) => p.name.toUpperCase() === spec.modelName.toUpperCase())
                ? spec.modelName.toUpperCase()
                : spec.customModelKey || '__custom__'}
              onChange={(e) => {
                const chosen = e.target.value;
                if (chosen === '__custom__') return;
                const foundPreset = presets.find((p) => p.name === chosen);
                updateField('main', chosen);
                if (foundPreset) {
                  setMosW(foundPreset.defaultW);
                  setMosL(foundPreset.defaultL);
                  updateComponentProperties(comp.id, {
                    value: chosen,
                    props: { ...comp.props, w: foundPreset.defaultW, l: foundPreset.defaultL },
                  });
                } else {
                  updateComponentProperties(comp.id, { value: chosen });
                }
                scheduleLiveResimulation();
              }}
              style={{ width: '100%', border: '1px solid #d1d5db', borderRadius: 6, padding: '8px 10px', fontSize: 12, fontFamily: 'monospace', background: '#fff', color: '#111827' }}
            >
              {presets.map((p) => (
                <option key={p.name} value={p.name}>
                  {p.name} — {p.levelLabel}
                </option>
              ))}
              {customKeys.map((ck) => (
                <option key={`custom_${ck}`} value={ck}>
                  {ck} — Custom .model
                </option>
              ))}
              {!spec.builtinPreset && !spec.customModelKey && (
                <option value="__custom__">{spec.modelName} (Custom)</option>
              )}
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label htmlFor="inspector-mos4-model" style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              SPICE Model Name
            </label>
            <input
              id="inspector-mos4-model"
              type="text"
              value={fields.main || ''}
              placeholder={comp.type === 'MosfetP4' ? 'PTM_45NM_PMOS' : 'PTM_45NM_NMOS'}
              onChange={(e) => {
                const v = e.target.value;
                updateField('main', v);
                if (v.trim()) {
                  updateComponentProperties(comp.id, { value: v.trim() });
                  scheduleLiveResimulation();
                }
              }}
              style={{ width: '100%', border: '1px solid #d1d5db', borderRadius: 6, padding: '8px 10px', fontSize: 13, fontFamily: 'monospace', background: '#fff', color: '#111827', boxSizing: 'border-box' }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 0.7fr', gap: 8 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label htmlFor="inspector-mos4-w" style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase' }}>Width (W)</label>
              <input
                id="inspector-mos4-w"
                type="text"
                value={mosW}
                placeholder="1u"
                onChange={(e) => {
                  const v = e.target.value;
                  setMosW(v);
                  if (v.trim()) {
                    updateComponentProp(comp.id, 'w', v.trim());
                    scheduleLiveResimulation();
                  }
                }}
                style={{ width: '100%', border: '1px solid #d1d5db', borderRadius: 6, padding: '7px 8px', fontSize: 13, fontFamily: 'monospace', background: '#fff', color: '#111827', boxSizing: 'border-box' }}
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label htmlFor="inspector-mos4-l" style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase' }}>Length (L)</label>
              <input
                id="inspector-mos4-l"
                type="text"
                value={mosL}
                placeholder="45n"
                onChange={(e) => {
                  const v = e.target.value;
                  setMosL(v);
                  if (v.trim()) {
                    updateComponentProp(comp.id, 'l', v.trim());
                    scheduleLiveResimulation();
                  }
                }}
                style={{ width: '100%', border: '1px solid #d1d5db', borderRadius: 6, padding: '7px 8px', fontSize: 13, fontFamily: 'monospace', background: '#fff', color: '#111827', boxSizing: 'border-box' }}
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label htmlFor="inspector-mos4-m" style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase' }}>Mult (M)</label>
              <input
                id="inspector-mos4-m"
                type="text"
                value={mosM}
                placeholder="1"
                onChange={(e) => {
                  const v = e.target.value;
                  setMosM(v);
                  updateComponentProp(comp.id, 'm', v.trim() || undefined);
                  scheduleLiveResimulation();
                }}
                style={{ width: '100%', border: '1px solid #d1d5db', borderRadius: 6, padding: '7px 8px', fontSize: 13, fontFamily: 'monospace', background: '#fff', color: '#111827', boxSizing: 'border-box' }}
              />
            </div>
          </div>

          <div style={{
            padding: '8px 10px',
            borderRadius: 8,
            fontSize: 11.5,
            lineHeight: 1.45,
            background: modelMissing ? '#fffbeb' : '#f0fdf4',
            border: `1px solid ${modelMissing ? '#fcd34d' : '#bbf7d0'}`,
            color: modelMissing ? '#92400e' : '#166534',
          }}>
            {spec.customModelKey ? (
              <>Custom SPICE model <strong>{spec.customModelKey}</strong> active{wlRatio ? ` · W/L = ${wlRatio}` : ''}.</>
            ) : spec.builtinPreset ? (
              <><strong>{spec.builtinPreset.levelLabel}</strong> · {spec.builtinPreset.technology}{wlRatio ? ` · W/L = ${wlRatio}` : ''}</>
            ) : (
              <>Model <strong>{spec.modelName}</strong> not found in Custom SPICE Models yet — paste its <code>.model {spec.modelName} ...</code> deck in Custom Models.</>
            )}
          </div>
        </div>
      );
    }

    const units = UNIT_OPTIONS[activeComponent.type];
    const parsedRcl = parseValueWithUnit(comp.value || '');
    const passiveSlider = isRCL ? getPassiveSliderSpec(comp.type, rclInput, parsedRcl.unit) : null;
    const linearVoltageSlider = !isRCL ? getVoltageOrCurrentSliderSpec(comp.type, fields.main || '') : null;

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 12 }}>
        <label style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'flex', alignItems: 'center', gap: 6 }}>
          <Settings size={12} style={{ color: '#3b82f6' }} />
          Value / Parameter
        </label>
        {isRCL ? (
          <>
          <div style={{ display: 'flex', gap: 4 }}>
            <input
              type="number"
              min="0"
              step="any"
              value={rclInput}
              onChange={e => {
                const rawVal = e.target.value;
                setRclInput(rawVal);
                const numericVal = parseFloat(rawVal);
                const { unit } = parseValueWithUnit(comp.value || '');
                const valStr = buildValueString(rawVal, unit, comp.type);

                if (isNaN(numericVal) || numericVal <= 0) {
                  setValueError(`${comp.type} value must be positive and non-zero (> 0)`);
                  return;
                }

                const result = validateValue(valStr, comp.type);
                if (!result.valid) {
                  setValueError(result.error ?? 'Invalid value');
                  return;
                }

                setValueError(null);
                updateComponent(comp.id, { value: valStr });
                updateField('main', valStr);
              }}
              onBlur={() => {
                const numericVal = parseFloat(rclInput);
                if (isNaN(numericVal) || numericVal <= 0) {
                  const prevNum = parseValueWithUnit(comp.value || '').num;
                  const prevVal = parseFloat(prevNum);
                  const safeNum = (!isNaN(prevVal) && prevVal > 0) ? prevNum : '1';
                  setRclInput(safeNum);
                  setValueError(null);
                  const { unit } = parseValueWithUnit(comp.value || '');
                  const valStr = buildValueString(safeNum, unit, comp.type);
                  updateComponent(comp.id, { value: valStr });
                  updateField('main', valStr);
                }
              }}
              style={{ flex: 1, padding: '6px 8px', background: '#1e293b', border: `1px solid ${valueError ? '#ef4444' : '#334155'}`, borderRadius: 6, color: '#e2e8f0', fontSize: 13 }}
            />
            <select
              value={parsedRcl.unit}
              onChange={e => {
                const numericVal = parseFloat(rclInput);
                if (isNaN(numericVal) || numericVal <= 0) {
                  setValueError(`${comp.type} value must be positive and non-zero (> 0)`);
                  return;
                }
                const valStr = buildValueString(rclInput, e.target.value, comp.type);
                const result = validateValue(valStr, comp.type);
                if (!result.valid) {
                  setValueError(result.error ?? 'Invalid value');
                  return;
                }
                setValueError(null);
                updateComponent(comp.id, { value: valStr });
                updateField('main', valStr);
              }}
              style={{ padding: '6px 4px', background: '#1e293b', border: '1px solid #334155', borderRadius: 6, color: '#e2e8f0', fontSize: 13, cursor: 'pointer' }}
            >
              {comp.type === 'Resistor' && (<>
                <option value="">Ω</option>
                <option value="k">kΩ</option>
                <option value="m">mΩ</option>
                <option value="M">MΩ</option>
              </>)}
              {comp.type === 'Capacitor' && (<>
                <option value="u">µF</option>
                <option value="n">nF</option>
                <option value="p">pF</option>
                <option value="m">mF</option>
                <option value="">F</option>
              </>)}
              {comp.type === 'Inductor' && (<>
                <option value="m">mH</option>
                <option value="u">µH</option>
                <option value="n">nH</option>
                <option value="">H</option>
              </>)}
            </select>
          </div>
          {passiveSlider && (
            <div style={{ marginTop: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#6b7280', marginBottom: 2 }}>
                <span>Live Tune (Log)</span>
                <span style={{ fontFamily: 'monospace', color: '#2563eb' }}>{passiveSlider.currentScalar} {passiveSlider.formatValueAtPos(passiveSlider.sliderPos).displayLabel.split(' ').slice(1).join(' ')}</span>
              </div>
              <input
                type="range"
                aria-label={`Live tune ${comp.type} value`}
                min={0}
                max={100}
                step={1}
                value={passiveSlider.sliderPos}
                onChange={(e) => {
                  const next = passiveSlider.formatValueAtPos(Number(e.target.value));
                  setRclInput(next.scalarStr);
                  setValueError(null);
                  updateComponent(comp.id, { value: next.fullValue });
                }}
                style={{ width: '100%', cursor: 'pointer', accentColor: '#2563eb' }}
              />
            </div>
          )}
          </>
        ) : (
          <>
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              type="text"
              value={fields.main || ''}
              onChange={(v) => {
                updateField('main', v.target.value);
                if (isSimpleType) {
                  const result = validateValue(v.target.value, activeComponent.type);
                  setValueError(result.valid ? null : (result.error ?? null));
                  if (result.valid) {
                    updateComponentProperties(activeComponent.id, { value: v.target.value.trim() });
                    scheduleLiveResimulation();
                  }
                }
              }}
              onBlur={() => {
                if (isSimpleType && fields.main) {
                  const normalized = normalizeValue(fields.main, activeComponent.type);
                  if (normalized !== fields.main) {
                    updateField('main', normalized);
                  }
                  const result = validateValue(normalized || fields.main, activeComponent.type);
                  setValueError(result.valid ? null : (result.error ?? null));
                }
              }}
              placeholder={DEFAULT_VALUES[activeComponent.type] ? `Default: ${DEFAULT_VALUES[activeComponent.type]}` : 'e.g. 1k, 5V, 10u'}
              style={{
                flex: 1, border: `1px solid ${valueError ? '#f87171' : '#d1d5db'}`,
                borderRadius: 6, padding: '8px 12px', fontSize: 13, fontFamily: 'monospace',
                outline: 'none', background: '#fff', boxSizing: 'border-box',
              }}
            />
            {units && (
              <select
                style={{ border: '1px solid #d1d5db', borderRadius: 6, padding: '8px', fontSize: 13, background: '#fff' }}
                onChange={(e) => {
                  const val = parseSpiceToFloat(fields.main || '0');
                  if (!isNaN(val)) {
                    const newStr = formatWithUnit(val, e.target.value);
                    updateField('main', newStr);
                    
                    // trigger a save + debounced live update:
                    updateComponentProperties(activeComponent.id, {
                      value: newStr.trim()
                    });
                    scheduleLiveResimulation();
                  }
                }}
              >
                {units.map(u => <option key={u} value={u}>{u}</option>)}
              </select>
            )}
          </div>
          {linearVoltageSlider && (
            <div style={{ marginTop: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#6b7280', marginBottom: 2 }}>
                <span>Live Tune</span>
                <span style={{ fontFamily: 'monospace', color: '#2563eb' }}>{linearVoltageSlider.current.toFixed(1)} {linearVoltageSlider.unitLabel}</span>
              </div>
              <input
                type="range"
                aria-label={`Live tune ${activeComponent.type} value`}
                min={linearVoltageSlider.min}
                max={linearVoltageSlider.max}
                step={linearVoltageSlider.step}
                value={linearVoltageSlider.current}
                onChange={(e) => {
                  const nextStr = `${Number(e.target.value).toFixed(1).replace(/\.0$/, '')}`;
                  setValueError(null);
                  updateComponent(activeComponent.id, { value: nextStr });
                }}
                style={{ width: '100%', cursor: 'pointer', accentColor: '#2563eb' }}
              />
            </div>
          )}
          </>
        )}
        {valueError && (
          <p style={{ fontSize: '11px', color: '#ef4444', margin: '4px 0 0 0', lineHeight: 1.4 }}>
            ⚠ {valueError}
          </p>
        )}
        {!isRCL && !valueError && showHint && (
          <p style={{ fontSize: '11px', color: '#6b7280', margin: '2px 0 0 0', fontFamily: 'monospace' }}>
            = {displayHint}
          </p>
        )}
        
        {activeComponent.type === 'Resistor' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 12 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label htmlFor="inspector-res-tolerance" style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase' }}>Tolerance</label>
              <select
                 id="inspector-res-tolerance"
                 value={activeComponent.metadata?.tolerance || '±5%'} 
                 onChange={e => updateComponentProperties(activeComponent.id, { metadata: { ...activeComponent.metadata, tolerance: e.target.value } })}
                 style={{ width: '100%', border: '1px solid #d1d5db', borderRadius: 6, padding: '8px 12px', fontSize: 13, background: '#fff' }}>
                {['±1%', '±5%', '±10%', '±20%'].map(o => <option key={o}>{o}</option>)}
              </select>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label htmlFor="inspector-res-power" style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase' }}>Power Rating</label>
              <select
                 id="inspector-res-power"
                 value={activeComponent.metadata?.powerRating || '0.25W'} 
                 onChange={e => updateComponentProperties(activeComponent.id, { metadata: { ...activeComponent.metadata, powerRating: e.target.value } })}
                 style={{ width: '100%', border: '1px solid #d1d5db', borderRadius: 6, padding: '8px 12px', fontSize: 13, background: '#fff' }}>
                {['0.125W', '0.25W', '0.5W', '1W', '2W'].map(o => <option key={o}>{o}</option>)}
              </select>
            </div>
          </div>
        )}
        
        {activeComponent.type === 'Capacitor' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 12 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label htmlFor="inspector-cap-tolerance" style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase' }}>Tolerance</label>
              <select
                 id="inspector-cap-tolerance"
                 value={activeComponent.metadata?.tolerance || '±20%'} 
                 onChange={e => updateComponentProperties(activeComponent.id, { metadata: { ...activeComponent.metadata, tolerance: e.target.value } })}
                 style={{ width: '100%', border: '1px solid #d1d5db', borderRadius: 6, padding: '8px 12px', fontSize: 13, background: '#fff' }}>
                {['±5%', '±10%', '±20%'].map(o => <option key={o}>{o}</option>)}
              </select>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <label htmlFor="inspector-cap-voltage" style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase' }}>Voltage Rating</label>
              <input
                 id="inspector-cap-voltage"
                 type="text"
                 value={activeComponent.metadata?.voltageRating || '50V'} 
                 onChange={e => updateComponentProperties(activeComponent.id, { metadata: { ...activeComponent.metadata, voltageRating: e.target.value } })}
                 style={{ width: '100%', border: '1px solid #d1d5db', borderRadius: 6, padding: '8px 12px', fontSize: 13, background: '#fff', boxSizing: 'border-box' }} />
            </div>
          </div>
        )}
      </div>
    );
  };

  const meta = getComponentMetadata(activeComponent.type);
  const pinoutStubNote = getPinoutStubNote(activeComponent.type);

  return (
    <>
              {/* Component Info */}
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16, padding: 16, marginBottom: 16, background: '#fff', border: '1px solid #e5e7eb', borderRadius: 12, boxShadow: '0 1px 3px rgba(0,0,0,0.07)' }}>
                <div style={{ flexShrink: 0, width: 40, height: 40, background: '#eff6ff', color: '#2563eb', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #dbeafe' }}>
                  <Activity size={24} />
                </div>
                <div>
                  <h2 style={{ fontSize: 15, fontWeight: 700, color: '#111827', margin: 0 }}>
                    {meta?.title || activeComponent.type}
                  </h2>
                  <p style={{ fontSize: 12, color: '#6b7280', marginTop: 4, marginBottom: 0, lineHeight: 1.5 }}>
                    {COMPONENT_DESCRIPTIONS[activeComponent.type] || meta?.description || 'Circuit Component'}
                  </p>
                </div>
              </div>

              {pinoutStubNote && (
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '10px 12px', marginBottom: 14, background: '#fffbeb', border: '1px solid #fcd34d', borderRadius: 10, color: '#92400e', fontSize: 12, lineHeight: 1.45 }}>
                  <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2, color: '#d97706' }} />
                  <div>
                    <strong style={{ display: 'block', marginBottom: 2 }}>Pinout Only (No SPICE Model)</strong>
                    {pinoutStubNote}
                  </div>
                </div>
              )}

              {/* Configuration */}
              <div style={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '10px', padding: '14px', marginBottom: '14px' }}>
                <h4 style={{ fontSize: '11px', fontWeight: 800, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.1em', margin: '0 0 12px 0', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Settings size={12} /> Configuration
                </h4>
                <div className="input-group" style={{ marginBottom: '12px' }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                    Label
                  </div>
                  <div style={{ width: '100%', border: '1px solid #e5e7eb', background: '#f9fafb', borderRadius: 6, padding: '8px 12px', fontSize: 13, fontFamily: 'monospace', color: '#374151' }}>
                    {activeComponent.id}
                  </div>
                </div>
                <form
                  onBlur={handleSave}
                  onSubmit={e => {
                    e.preventDefault();
                    handleSave();
                  }}
                >
                  {renderFields()}
                </form>

                {/* Default Value Button */}
                {DEFAULT_VALUES[activeComponent.type] && (
                  <button
                    onClick={handleSetDefault}
                    style={{ marginTop: '4px', width: '100%', padding: '8px', fontSize: '12px', fontWeight: 600, border: '1px dashed #d1d5db', borderRadius: '8px', cursor: 'pointer', backgroundColor: '#f9fafb', color: '#6b7280', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, transition: 'all 0.15s' }}
                    onMouseEnter={e => { (e.target as HTMLElement).style.backgroundColor = '#f3f4f6'; (e.target as HTMLElement).style.color = '#374151'; }}
                    onMouseLeave={e => { (e.target as HTMLElement).style.backgroundColor = '#f9fafb'; (e.target as HTMLElement).style.color = '#6b7280'; }}
                  >
                    ⚡ Set Default Value ({DEFAULT_VALUES[activeComponent.type]})
                  </button>
                )}

                {isSweepableComponent(activeComponent) && (
                  <button
                    type="button"
                    onClick={() => useSchematicStore.getState().openParametricSweepForComponent(activeComponent.id)}
                    style={{ marginTop: '8px', width: '100%', padding: '8px', fontSize: '12px', fontWeight: 700, border: '1px solid #bae6fd', borderRadius: '8px', cursor: 'pointer', backgroundColor: '#f0f9ff', color: '#0369a1', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                  >
                    Parametric Sweep (.step)
                  </button>
                )}
              </div>

                {/* Visual Section */}
                <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid #f3f4f6' }}>
                  <button 
                    onClick={() => setShowVisual(!showVisual)} 
                    style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, fontWeight: 700, color: '#374151', width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                  >
                    {showVisual ? <ChevronDown size={16} style={{ color: '#9ca3af' }} /> : <ChevronRight size={16} style={{ color: '#9ca3af' }} />}
                    Visual
                  </button>
                  {showVisual && (
                    <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 12, paddingLeft: 24 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: 12, fontWeight: 500, color: '#4b5563' }}>Show Label</span>
                        <input type="checkbox" checked={localVisual.showLabel} onChange={e => setLocalVisual({...localVisual, showLabel: e.target.checked})} style={{ width: 16, height: 16 }} />
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: 12, fontWeight: 500, color: '#4b5563' }}>Label Position</span>
                        <select value={localVisual.labelPosition} onChange={e => setLocalVisual({...localVisual, labelPosition: e.target.value})} style={{ border: '1px solid #d1d5db', borderRadius: 4, padding: '4px 8px', fontSize: 12, background: '#fff' }}>
                          <option>Top</option>
                          <option>Bottom</option>
                          <option>Left</option>
                          <option>Right</option>
                        </select>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: 12, fontWeight: 500, color: '#4b5563' }}>Color</span>
                        <select value={localVisual.color} onChange={e => setLocalVisual({...localVisual, color: e.target.value})} style={{ border: '1px solid #d1d5db', borderRadius: 4, padding: '4px 8px', fontSize: 12, background: '#fff' }}>
                          <option>Default</option>
                          <option>Blue</option>
                          <option>Red</option>
                          <option>Orange</option>
                          <option>Purple</option>
                        </select>
                      </div>
                    </div>
                  )}
                </div>

                {/* Advanced Section */}
                <div style={{ marginTop: 8, paddingTop: 16, borderTop: '1px solid #f3f4f6' }}>
                  <button 
                    onClick={() => setShowAdvanced(!showAdvanced)} 
                    style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, fontWeight: 700, color: '#374151', width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                  >
                    {showAdvanced ? <ChevronDown size={16} style={{ color: '#9ca3af' }} /> : <ChevronRight size={16} style={{ color: '#9ca3af' }} />}
                    Advanced
                  </button>
                  {showAdvanced && (
                    <div style={{ marginTop: 12, paddingLeft: 24 }}>
                      <div style={{ background: '#f9fafb', padding: 12, borderRadius: 8, border: '1px solid #e5e7eb' }}>
                        <strong style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', marginBottom: 4 }}>SPICE Format Hint</strong>
                        <div style={{ fontSize: 12, color: '#4b5563', fontFamily: 'monospace', whiteSpace: 'pre-line', lineHeight: 1.6 }}>
                          [value][unit]
                          <br/>Example: 4.7k (4.7kΩ), 100n (100nF)
                          {meta?.parameters && <><br/><br/>Guide:<br/>{meta.parameters}</>}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
                
                {/* Delete Button */}
                <div style={{ marginTop: 24 }}>
                  <button
                    onClick={() => {
                      deleteComponent(activeComponent.id);
                      setIsConfigOpen(false);
                    }}
                    style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '10px 16px', background: '#fff5f5', border: '1px solid #fecaca', borderRadius: 8, color: '#dc2626', fontSize: 14, fontWeight: 700, cursor: 'pointer' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = '#fee2e2'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = '#fff5f5'; }}
                  >
                      <Trash2 size={16} />
                      Delete Component
                    </button>
                  </div>
    </>
  );
};

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, ChevronRight, X } from 'lucide-react';
import { 
  IconProbeVoltage, IconProbeCurrent,
  IconGround, IconConnector, IconJunction,
  IconACVoltage, IconDCVoltage, IconPulseVoltage, IconACCurrent, IconDCCurrent,
  IconResistor, IconLoad, IconCapacitor, IconInductor, IconOpamp, IconOpamp3T, IconOpamp5T, IconComparator, IconTimer555, IconDiode, IconDiodeZener, IconDiodeLED, IconBridgeRectifier, IconThyristor, IconOptocoupler, IconTransistor, IconTransistorNPN, IconTransistorPNP, IconMosfetN, IconMosfetP, IconMosfetN4, IconMosfetP4, IconJFET, IconIGBT, IconSwitch,
  IconPotentiometer, IconFuse, IconTransformer1P1S, IconTransformer1P1S_CT, IconTransformer1P2S, IconTransformer2P1S, IconTransformer2P2S, IconCoupledInductors, 
  IconLossyTransmissionLine, IconLosslessTransmissionLine, IconResistorsPack,
  IconGateAND, IconGateOR, IconGateNOT, IconGateNAND, IconGateNOR, IconGateXOR, IconGateXNOR, IconGateBuffer,
  IconVoltageRegulator, IconBuckConverter, Icon7Segment, IconCrystal, IconPhotodiode, IconPhototransistor,
  IconDIP14, Icon74HC595, IconTriac, IconDiac, IconDarlington, IconCurrentMirror,
  IconDFlipFlop, IconJKFlipFlop, IconSRFlipFlop, IconTFlipFlop, IconLamp,
  IconOpampLM358, IconOpampTL071, IconSchmittTrigger, IconVCSwitch, IconVCCS, IconVCVS, IconCCVS, IconCCCS, IconInstAmp,
  IconVoltmeter, IconAmmeter, IconWattmeter,
  IconThermistor, IconLDR, IconVaristor, IconVaractor, IconTVSDiode
} from './icons/MultisimIcons';
import { ALL_COMPONENTS, getPinoutStubNote, isPinoutStubComponent, PINOUT_STUB_CATEGORY, standardICLibrary } from '../data/components';
import { useSchematicStore } from '../store/useSchematicStore';

export interface ComponentPaletteProps {
  isOpen: boolean;
  onToggle: () => void;
  onSelect: (type: string, value: string) => void;
  isEmbed: boolean;
}

const TAB_CATEGORIES: Record<string, string[]> = {
  Basic: ['Passive', 'Diodes', 'Switches', 'Misc'],
  Analog: ['Transistors', 'Op-Amps', 'Power', 'Integrated Circuits'],
  Digital: ['Logic Gates', 'Timers & Counters', 'Flip-Flops', 'Memory'],
  Sources: ['Voltage Sources', 'Current Sources', 'Signal Generators'],
  Instruments: ['Probes & Meters'],
  'ICs & Modules': [],
};

const TABS = ['Basic', 'Analog', 'Digital', 'Sources', 'Instruments', 'ICs & Modules'] as const;
type TabType = typeof TABS[number];

// Build IC library entries from standardICLibrary
const IC_COMPONENTS = standardICLibrary.map(ic => ({
  tab: 'ICs & Modules' as const,
  category: ic.category || 'ICs',
  type: ic.id,
  value: (ic.defaultProps?.value as string) || '',
  label: ic.name,
}));

// Palette items live in ../data/components (ALL_COMPONENTS) so Fast Refresh only tracks components here.

const renderIcon = (type: string, sizeOverride?: { width?: number; height?: number; size?: number }) => {
  const props = { size: sizeOverride?.size ?? sizeOverride?.width ?? 28, color: '#374151', width: sizeOverride?.width, height: sizeOverride?.height };
  switch(type) {
    case 'Ground': return <IconGround {...props} />;
    case 'ACSource': return <IconACVoltage {...props} />;
    case 'DCSource': return <IconDCVoltage {...props} />;
    case 'ACCurrent': return <IconACCurrent {...props} />;
    case 'DCCurrent': return <IconDCCurrent {...props} />;
    case 'PulseVoltage': 
    case 'ClockVoltage':
    case 'StepVoltage':
    case 'ChirpVoltage': return <IconPulseVoltage {...props} />;
    case 'Resistor': return <IconResistor {...props} />;
    case 'Capacitor': return <IconCapacitor {...props} />;
    case 'Inductor': return <IconInductor {...props} />;
    case 'Diode': return <IconDiode {...props} />;
    case 'DiodeZener':
    case 'ic_zener_ref': return <IconDiodeZener {...props} />;
    case 'TransistorNPN': return <IconTransistorNPN {...props} />;
    case 'TransistorPNP': return <IconTransistorPNP {...props} />;
    case 'MosfetN': return <IconMosfetN {...props} />;
    case 'MosfetP': return <IconMosfetP {...props} />;
    case 'MosfetN4': return <IconMosfetN4 {...props} />;
    case 'MosfetP4': return <IconMosfetP4 {...props} />;
    case 'Opamp': return <IconOpamp {...props} />;
    case 'Timer555':
    case 'ic_lm555': return <IconTimer555 {...props} />;
    case 'GateAND':
    case 'logic_and2': return <IconGateAND {...props} />;
    case 'GateOR':
    case 'logic_or2': return <IconGateOR {...props} />;
    case 'GateNOT':
    case 'logic_not': return <IconGateNOT {...props} />;
    case 'DFlipFlop': return <IconDFlipFlop {...props} />;
    case 'JKFlipFlop': return <IconJKFlipFlop {...props} />;
    case 'Lamp': return <IconLamp {...props} />;
    case 'Potentiometer':
    case 'potentiometer': return <IconPotentiometer {...props} />;
    case 'BridgeRectifier': return <IconBridgeRectifier {...props} />;
    case 'ProbeVoltage': return <IconProbeVoltage {...props} />;
    case 'ProbeCurrent': return <IconProbeCurrent {...props} />;
    case 'Voltmeter': return <IconVoltmeter {...props} />;
    case 'Ammeter': return <IconAmmeter {...props} />;
    case 'Wattmeter': return <IconWattmeter {...props} />;
    case 'Connector': return <IconConnector {...props} />;
    case 'Junction': return <IconJunction {...props} />;
    case 'Load': return <IconLoad {...props} />;
    case 'Opamp3T': return <IconOpamp3T {...props} />;
    case 'Opamp5T': return <IconOpamp5T {...props} />;
    case 'Comparator': return <IconComparator {...props} />;
    case 'LED': return <IconDiodeLED {...props} />;
    case 'ThyristorSCR': return <IconThyristor {...props} />;
    case 'Optocoupler': return <IconOptocoupler {...props} />;
    case 'Transistor': return <IconTransistor {...props} />;
    case 'JFET': return <IconJFET {...props} />;
    case 'IGBT': return <IconIGBT {...props} />;
    case 'SwitchSPST': 
    case 'switch_spst':
    case 'SPDTSwitch': 
    case 'DigitalSwitch':
    case 'PushButton':
    case 'Relay': return <IconSwitch {...props} />;
    case 'Fuse': return <IconFuse {...props} />;
    case 'Transformer1P1S': return <IconTransformer1P1S {...props} />;
    case 'Transformer1P1S_CT': return <IconTransformer1P1S_CT {...props} />;
    case 'Transformer1P2S': return <IconTransformer1P2S {...props} />;
    case 'Transformer2P1S': return <IconTransformer2P1S {...props} />;
    case 'Transformer2P2S': return <IconTransformer2P2S {...props} />;
    case 'CoupledInductors': return <IconCoupledInductors {...props} />;
    case 'LossyTransmissionLine': return <IconLossyTransmissionLine {...props} />;
    case 'LosslessTransmissionLine': return <IconLosslessTransmissionLine {...props} />;
    case 'Resistors': return <IconResistorsPack {...props} />;
    case 'GateNAND':
    case 'logic_nand2': return <IconGateNAND {...props} />;
    case 'GateNOR':
    case 'logic_nor2': return <IconGateNOR {...props} />;
    case 'GateXOR':
    case 'logic_xor2': return <IconGateXOR {...props} />;
    case 'GateXNOR': return <IconGateXNOR {...props} />;
    case 'GateBuffer': return <IconGateBuffer {...props} />;
    case 'SRFlipFlop': return <IconSRFlipFlop {...props} />;
    case 'TFlipFlop': return <IconTFlipFlop {...props} />;
    case 'IC74HC595': return <Icon74HC595 {...props} />;
    case 'VoltageRegulator7805': 
    case 'VoltageRegulator7809':
    case 'VoltageRegulator7812': 
    case 'VoltageRegulatorLM317': 
    case 'VoltageRegulatorAMS1117':
    case 'ic_lm317': return <IconVoltageRegulator {...props} />;
    case 'BuckConverter': return <IconBuckConverter {...props} />;
    case 'SevenSegment': return <Icon7Segment {...props} />;
    case 'CrystalOscillator': return <IconCrystal {...props} />;
    case 'Photodiode': return <IconPhotodiode {...props} />;
    case 'Phototransistor': return <IconPhototransistor {...props} />;
    case 'DIP14': return <IconDIP14 {...props} />;
    case 'TRIAC': return <IconTriac {...props} />;
    case 'DIAC': return <IconDiac {...props} />;
    case 'Darlington': return <IconDarlington {...props} />;
    case 'CurrentMirror': return <IconCurrentMirror {...props} />;
    case 'OpampLM358':
    case 'ic_lm358': return <IconOpampLM358 {...props} />;
    case 'OpampTL071': return <IconOpampTL071 {...props} />;
    case 'SchmittTrigger': return <IconSchmittTrigger {...props} />;
    case 'VCSwitch': return <IconVCSwitch {...props} />;
    case 'VCCS': return <IconVCCS {...props} />;
    case 'VCVS': return <IconVCVS {...props} />;
    case 'CCVS': return <IconCCVS {...props} />;
    case 'CCCS': return <IconCCCS {...props} />;
    case 'InstAmp': return <IconInstAmp {...props} />;
    case 'Thermistor': return <IconThermistor {...props} />;
    case 'LDR': return <IconLDR {...props} />;
    case 'Varistor': return <IconVaristor {...props} />;
    case 'VaractorDiode': return <IconVaractor {...props} />;
    case 'TVSDiode': return <IconTVSDiode {...props} />;
    case 'TextAnnotation': return <span style={{ fontWeight: 'bold', fontSize: 16 }}>Abc</span>;
    default: return <IconResistor {...props} />; 
  }
};

const ALL_COMPONENTS_WITH_ICS = [...ALL_COMPONENTS, ...IC_COMPONENTS];

export const ComponentPalette = React.memo(function ComponentPalette({ isOpen, onToggle, onSelect, isEmbed: _isEmbed }: ComponentPaletteProps) {
  const [activeTab, setActiveTab] = useState<TabType>('Basic');
  const [searchQuery, setSearchQuery] = useState('');
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});
  const [longPressedKey, setLongPressedKey] = useState<string | null>(null);
  const pendingComponent = useSchematicStore(s => s.pendingComponent);
  const setPendingComponent = useSchematicStore(s => s.setPendingComponent);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const touchGestureRef = useRef<{ x: number; y: number; timerId: ReturnType<typeof setTimeout> | null; handledLongPress: boolean }>({
    x: 0,
    y: 0,
    timerId: null,
    handledLongPress: false,
  });

  useEffect(() => {
    const gesture = touchGestureRef.current;
    return () => {
      if (gesture.timerId) clearTimeout(gesture.timerId);
    };
  }, []);

  const cleanQuery = searchQuery.trim().toLowerCase();

  const displaySections = useMemo<{ category: string; components: typeof ALL_COMPONENTS }[]>(() => {
    if (!isOpen) return [];
    if (cleanQuery) {
      const matches = ALL_COMPONENTS_WITH_ICS.filter(c =>
        c.label.toLowerCase().includes(cleanQuery) ||
        c.type.toLowerCase().includes(cleanQuery)
      );
      const grouped: Record<string, typeof ALL_COMPONENTS> = {};
      matches.forEach(c => {
        const key = `${c.tab} > ${c.category}`;
        if (!grouped[key]) grouped[key] = [];
        grouped[key].push(c);
      });
      return Object.keys(grouped)
        .sort((a, b) => {
          const aStub = a.includes(PINOUT_STUB_CATEGORY);
          const bStub = b.includes(PINOUT_STUB_CATEGORY);
          if (aStub !== bStub) return aStub ? 1 : -1;
          return a.localeCompare(b);
        })
        .map(k => ({ category: k, components: grouped[k] }));
    }
    if (activeTab === 'ICs & Modules') {
      const grouped: Record<string, typeof ALL_COMPONENTS> = {};
      IC_COMPONENTS.forEach(c => {
        if (!grouped[c.category]) grouped[c.category] = [];
        grouped[c.category].push(c);
      });
      return Object.keys(grouped)
        .sort((a, b) => {
          if (a === PINOUT_STUB_CATEGORY) return 1;
          if (b === PINOUT_STUB_CATEGORY) return -1;
          return a.localeCompare(b);
        })
        .map(cat => ({ category: cat, components: grouped[cat] }));
    }
    const categories = TAB_CATEGORIES[activeTab] || [];
    return categories
      .map(cat => ({
        category: cat,
        components: ALL_COMPONENTS.filter(c => c.tab === activeTab && c.category === cat),
      }))
      .filter(section => section.components.length > 0);
  }, [isOpen, cleanQuery, activeTab]);

  if (!isOpen) return null;

  const toggleSection = (section: string) => {
    setCollapsedSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const handleDragStart = (e: React.DragEvent<HTMLDivElement>, type: string, value: string) => {
    e.dataTransfer.setData('application/json', JSON.stringify({ type, value }));
    e.dataTransfer.setData('componentType', type);
    e.dataTransfer.setData('componentValue', value);
  };

  const handleSelectComponent = (type: string, value: string) => {
    onSelect(type, value);
  };

  const clearLongPressTimer = () => {
    if (touchGestureRef.current.timerId) {
      clearTimeout(touchGestureRef.current.timerId);
      touchGestureRef.current.timerId = null;
    }
    setLongPressedKey(null);
  };

  return (
    <div 
      className="component-palette" 
      style={{ 
        width: '260px', 
        height: '100%', 
        backgroundColor: '#ffffff', 
        borderRight: '1px solid #e5e7eb', 
        display: 'flex', 
        flexDirection: 'column', 
        fontFamily: 'system-ui, -apple-system, sans-serif',
        flexShrink: 0,
        overflowX: 'hidden',
      }}
    >
      <div style={{ padding: '12px', borderBottom: '1px solid #e5e7eb', backgroundColor: '#f8fafc' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <button
            type="button"
            onClick={() => searchInputRef.current?.focus()}
            title="Click to search components"
            style={{
              fontWeight: 600,
              fontSize: 14,
              color: '#1e293b',
              background: 'transparent',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
            }}
          >
            Component Library
          </button>
          <button
            type="button"
            onClick={onToggle}
            className="mobile-drawer-close"
            aria-label="Close Component Library"
            style={{
              background: '#e2e8f0',
              border: 'none',
              borderRadius: 6,
              width: 30,
              height: 30,
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: '#334155',
            }}
          >
            <X size={16} />
          </button>
        </div>
        
        <div style={{ position: 'relative', marginBottom: 12 }}>
          <Search
            size={16}
            color="#64748b"
            aria-hidden="true"
            style={{ position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
          />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search components..."
            style={{
              width: '100%',
              height: '32px',
              border: '1px solid #cbd5e1',
              borderRadius: 6,
              padding: '0 8px 0 30px',
              outline: 'none',
              fontSize: '13px',
              boxSizing: 'border-box'
            }}
          />
        </div>

        {!cleanQuery && (
          <div style={{ display: 'flex', gap: 4, overflowX: 'auto', paddingBottom: 4 }} className="custom-scrollbar">
            {TABS.map(tab => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                style={{
                  padding: '4px 8px',
                  borderRadius: 4,
                  border: 'none',
                  fontSize: 12,
                  fontWeight: 500,
                  cursor: 'pointer',
                  backgroundColor: activeTab === tab ? '#10b981' : 'transparent',
                  color: activeTab === tab ? '#fff' : '#64748b',
                  transition: 'all 0.15s'
                }}
              >
                {tab}
              </button>
            ))}
          </div>
        )}

        {pendingComponent && (
          <div
            data-testid="palette-active-placement"
            style={{
              marginTop: 8,
              padding: '6px 8px',
              borderRadius: 6,
              background: '#ecfdf5',
              border: '1px solid #86efac',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 6,
              fontSize: 11.5,
              color: '#166534',
              fontWeight: 600,
            }}
          >
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              Placing: {pendingComponent.type} — tap canvas
            </span>
            <button
              type="button"
              onClick={() => setPendingComponent(null)}
              aria-label="Cancel component placement"
              style={{
                background: '#dcfce7',
                border: '1px solid #86efac',
                borderRadius: 4,
                color: '#166534',
                fontSize: 10.5,
                fontWeight: 700,
                padding: '1px 6px',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              Esc
            </button>
          </div>
        )}
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '12px', touchAction: 'pan-y' }} className="custom-scrollbar">
        {displaySections.map(section => {
          const collapsed = collapsedSections[section.category];
          return (
            <div key={section.category} style={{ marginBottom: 16 }}>
              <button
                type="button"
                onClick={() => toggleSection(section.category)}
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: 6, 
                  width: '100%',
                  background: 'transparent',
                  border: 'none',
                  textAlign: 'left',
                  padding: '6px 0', 
                  cursor: 'pointer', 
                  fontSize: 11, 
                  fontWeight: 700, 
                  color: '#64748b', 
                  textTransform: 'uppercase', 
                  letterSpacing: '0.06em',
                  userSelect: 'none'
                }}
              >
                <ChevronRight 
                  size={12} 
                  style={{ 
                    transform: collapsed ? 'rotate(0deg)' : 'rotate(90deg)', 
                    transition: '0.15s',
                    pointerEvents: 'none',
                  }} 
                />
                {section.category === PINOUT_STUB_CATEGORY ? `⚠️ ${section.category}` : section.category}
              </button>
              
              {!collapsed && section.category === PINOUT_STUB_CATEGORY && (
                <div style={{
                  fontSize: 10.5,
                  lineHeight: 1.4,
                  color: '#92400e',
                  background: '#fffbeb',
                  border: '1px solid #fcd34d',
                  borderRadius: 6,
                  padding: '6px 8px',
                  marginBottom: 8,
                }}>
                  Pin layout &amp; passive terminal impedances only. Firmware, displays, and RF/I2C/SPI protocols are not modeled in SPICE.
                </div>
              )}

              {!collapsed && (
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: 8,
                  padding: '4px 0',
                }}>
                  {section.components.map(comp => {
                    const isStub = isPinoutStubComponent(comp.type);
                    const stubNote = getPinoutStubNote(comp.type);
                    const baseBg = isStub ? '#fffbeb' : '#f8fafc';
                    const baseBorder = isStub ? '#fde68a' : '#e2e8f0';
                    const cardKey = comp.type + comp.label;
                    const isLongPressed = longPressedKey === cardKey;
                    const isSelected = pendingComponent?.type === comp.type && (!comp.value || pendingComponent?.value === comp.value);
                    const isActiveCard = isLongPressed || isSelected;
                    return (
                    <div
                      key={cardKey}
                      role="button"
                      tabIndex={0}
                      aria-pressed={isSelected}
                      draggable
                      onDragStart={(e) => handleDragStart(e, comp.type, comp.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleSelectComponent(comp.type, comp.value);
                        }
                      }}
                      onClick={() => {
                        if (touchGestureRef.current.handledLongPress) {
                          touchGestureRef.current.handledLongPress = false;
                          return;
                        }
                        handleSelectComponent(comp.type, comp.value);
                      }}
                      onTouchStart={(e) => {
                        const touch = e.touches[0];
                        if (!touch) return;
                        clearLongPressTimer();
                        touchGestureRef.current.x = touch.clientX;
                        touchGestureRef.current.y = touch.clientY;
                        touchGestureRef.current.handledLongPress = false;
                        touchGestureRef.current.timerId = setTimeout(() => {
                          touchGestureRef.current.handledLongPress = true;
                          touchGestureRef.current.timerId = null;
                          setLongPressedKey(cardKey);
                          if (typeof navigator !== 'undefined' && navigator.vibrate) {
                            navigator.vibrate(15);
                          }
                          handleSelectComponent(comp.type, comp.value);
                        }, 280);
                      }}
                      onTouchMove={(e) => {
                        const touch = e.touches[0];
                        if (!touch) return;
                        if (
                          Math.abs(touch.clientX - touchGestureRef.current.x) > 8 ||
                          Math.abs(touch.clientY - touchGestureRef.current.y) > 8
                        ) {
                          clearLongPressTimer();
                        }
                      }}
                      onTouchEnd={() => clearLongPressTimer()}
                      onTouchCancel={() => clearLongPressTimer()}
                      style={{
                        position: 'relative',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 5,
                        padding: '10px 4px 8px',
                        borderRadius: 8,
                        background: isActiveCard ? '#dcfce7' : baseBg,
                        border: isActiveCard ? '1.5px solid #16a34a' : `1px solid ${baseBorder}`,
                        cursor: 'pointer',
                        fontSize: 11,
                        textAlign: 'center',
                        userSelect: 'none',
                        touchAction: 'pan-y',
                        transition: 'all 0.15s',
                        minHeight: '78px',
                      }}
                      onMouseEnter={e => {
                        if (isActiveCard) return;
                        e.currentTarget.style.background = isStub ? '#fef3c7' : '#ecfdf5';
                        e.currentTarget.style.borderColor = isStub ? '#f59e0b' : '#34d399';
                        e.currentTarget.style.boxShadow = isStub
                          ? '0 2px 8px rgba(245,158,11,0.18)'
                          : '0 2px 8px rgba(52,211,153,0.15)';
                      }}
                      onMouseLeave={e => {
                        e.currentTarget.style.background = isActiveCard ? '#dcfce7' : baseBg;
                        e.currentTarget.style.borderColor = isActiveCard ? '#16a34a' : baseBorder;
                        e.currentTarget.style.boxShadow = 'none';
                      }}
                      title={stubNote ? `${comp.label} — Pin layout only (no SPICE model): ${stubNote}` : comp.label}
                    >
                      {isStub && (
                        <span style={{
                          position: 'absolute',
                          top: 3,
                          right: 3,
                          fontSize: 8,
                          fontWeight: 700,
                          letterSpacing: '0.03em',
                          color: '#92400e',
                          background: '#fde68a',
                          padding: '1px 4px',
                          borderRadius: 4,
                          pointerEvents: 'none',
                        }}>
                          PINOUT
                        </span>
                      )}
                      <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 36, height: 36, pointerEvents: 'none' }}>
                        {renderIcon(comp.type, { width: 32, height: 32 })}
                      </span>
                      <span style={{ color: '#374151', lineHeight: 1.2, fontSize: 10.5, fontWeight: 500, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', textOverflow: 'ellipsis', width: '100%', pointerEvents: 'none' }}>
                        {comp.label}
                      </span>
                    </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
        {cleanQuery && displaySections.length === 0 && (
          <div style={{ color: '#9ca3af', fontSize: 13, textAlign: 'center', marginTop: 20 }}>
            No components found
          </div>
        )}
      </div>
      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 3px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
      `}</style>
    </div>
  );
});

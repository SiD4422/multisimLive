import React, { useEffect, useRef, useState } from 'react';
import { SlidersHorizontal, X, Check } from 'lucide-react';
import type { Point, SchematicComponent } from '../store/useSchematicStore';
import {
  getAcFrequencyLogSlider,
  getPassiveSliderSpec,
  getVoltageOrCurrentSliderSpec,
} from '../utils/liveSimulation';
import { normalizeValue, parseEngineeringValue, validateValue } from '../utils/valueFormatter';

const QUICK_PRESETS: Record<string, string[]> = {
  Resistor: ['100', '1k', '4.7k', '10k', '100k'],
  Load: ['100', '1k', '10k', '100k'],
  Potentiometer: ['1k 50', '10k 50', '50k 50', '100k 50'],
  Capacitor: ['10n', '100n', '1u', '10u', '100u'],
  Inductor: ['10u', '100u', '1m', '10m'],
  DCSource: ['3.3V', '5V', '9V', '12V'],
  ACSource: ['5Vpk 100Hz', '5Vpk 1kHz', '5Vpk 10kHz'],
  ClockVoltage: ['3.3V', '5V'],
  DiodeZener: ['3.3V', '5.1V', '9.1V', '12V'],
  MosfetN4: ['PTM_45NM_NMOS', 'PTM_180NM_NMOS', 'IC_NMOS_L1'],
  MosfetP4: ['PTM_45NM_PMOS', 'PTM_180NM_PMOS', 'IC_PMOS_L1'],
};

function splitSimplePrefix(raw: string): { scalar: string; prefix: string } {
  const m = raw.trim().match(/^([+-]?[\d.]+)\s*([kKmMuU\u00b5nNpP]?)/);
  if (!m) return { scalar: '1', prefix: '' };
  const rawPrefix = m[2] || '';
  const prefix = rawPrefix === '\u00b5' ? 'u' : rawPrefix === 'M' ? 'M' : rawPrefix.toLowerCase();
  return { scalar: m[1], prefix };
}

interface InlineQuickEditorProps {
  component: SchematicComponent;
  stagePos: Point;
  scale: number;
  viewport: { width: number; height: number };
  onCommitValue: (componentId: string, nextValue: string) => void;
  onOpenInspector: (componentId: string) => void;
  onClose: () => void;
}

export function InlineQuickEditor({
  component,
  stagePos,
  scale,
  viewport,
  onCommitValue,
  onOpenInspector,
  onClose,
}: InlineQuickEditorProps) {
  const [draft, setDraft] = useState(() => component.value || '');
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    });
    return () => cancelAnimationFrame(id);
  }, [component.id]);

  const cardWidth = 256;
  const cardHeight = 165;
  const anchorX = stagePos.x + component.position.x * scale;
  const anchorY = stagePos.y + component.position.y * scale;
  const left = Math.max(10, Math.min(Math.max(10, viewport.width - cardWidth - 10), anchorX - cardWidth / 2));
  const top =
    anchorY - cardHeight - 38 >= 10
      ? anchorY - cardHeight - 38
      : Math.min(Math.max(10, viewport.height - cardHeight - 10), anchorY + 46);

  const presets = QUICK_PRESETS[component.type] ?? null;
  const { scalar, prefix } = splitSimplePrefix(draft || '1k');
  const passiveSlider = getPassiveSliderSpec(component.type, scalar, prefix);
  const voltageSlider = getVoltageOrCurrentSliderSpec(component.type, draft);

  const acParts = component.type === 'ACSource' ? (draft || '5Vpk 1kHz').trim().split(/\s+/) : null;
  const acAmpPart = acParts?.[0] || '5Vpk';
  const acFreqRaw = acParts?.[1] || '1kHz';
  const acFreqSlider = component.type === 'ACSource' ? getAcFrequencyLogSlider(acFreqRaw) : null;

  const isMultiTokenType =
    component.type === 'ACSource' ||
    component.type === 'ACCurrent' ||
    component.type === 'PulseVoltage' ||
    component.type === 'PulseCurrent' ||
    component.type === 'ClockVoltage' ||
    component.type === 'ClockCurrent' ||
    component.type === 'StepVoltage' ||
    component.type === 'Potentiometer';

  const commitAndClose = () => {
    const trimmed = draft.trim();
    if (!trimmed) {
      setError('Value cannot be empty');
      return;
    }
    if (!isMultiTokenType) {
      const check = validateValue(trimmed, component.type);
      if (!check.valid) {
        setError(check.error || 'Invalid value');
        return;
      }
      const normalized = normalizeValue(trimmed, component.type);
      onCommitValue(component.id, normalized);
    } else {
      onCommitValue(component.id, trimmed);
    }
    onClose();
  };

  const applyImmediate = (nextVal: string) => {
    setDraft(nextVal);
    setError(null);
    onCommitValue(component.id, nextVal);
  };

  const hasValidEngineeringPreview =
    component.type === 'Resistor' || component.type === 'Capacitor' || component.type === 'Inductor'
      ? Number.isFinite(parseEngineeringValue(draft))
      : true;

  return (
    <div
      role="dialog"
      aria-label={`Quick edit ${component.id}`}
      data-testid="inline-quick-editor"
      onPointerDown={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      style={{
        position: 'absolute',
        left,
        top,
        width: cardWidth,
        background: 'rgba(15, 23, 42, 0.96)',
        backdropFilter: 'blur(8px)',
        border: '1px solid rgba(59, 130, 246, 0.45)',
        borderRadius: 10,
        boxShadow: '0 14px 32px rgba(0, 0, 0, 0.38)',
        padding: '9px 10px',
        zIndex: 1050,
        color: '#f8fafc',
        fontFamily: 'Inter, system-ui, sans-serif',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 7, gap: 6 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
          <span style={{ background: '#16a34a', color: '#fff', fontSize: 10.5, fontWeight: 700, padding: '1px 6px', borderRadius: 4 }}>
            {component.id}
          </span>
          <span style={{ fontSize: 11, color: '#94a3b8', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {component.type}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <button
            type="button"
            title="Open Full Properties Inspector"
            aria-label="Open Full Properties Inspector"
            onClick={() => onOpenInspector(component.id)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              background: 'rgba(255,255,255,0.08)',
              border: '1px solid rgba(255,255,255,0.14)',
              color: '#cbd5e1',
              borderRadius: 5,
              padding: '2px 6px',
              fontSize: 10.5,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <SlidersHorizontal size={11} />
            Props
          </button>
          <button
            type="button"
            aria-label="Close quick editor"
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#94a3b8',
              cursor: 'pointer',
              padding: 2,
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <X size={14} />
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 5, marginBottom: error ? 4 : 7 }}>
        <input
          ref={inputRef}
          type="text"
          aria-label="Component value"
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            if (error) setError(null);
          }}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === 'Enter') {
              e.preventDefault();
              commitAndClose();
            } else if (e.key === 'Escape') {
              e.preventDefault();
              onClose();
            }
          }}
          placeholder="e.g. 4.7k, 100n, 5V"
          style={{
            flex: 1,
            minWidth: 0,
            background: '#1e293b',
            border: `1px solid ${error ? '#f87171' : '#334155'}`,
            borderRadius: 6,
            padding: '5px 8px',
            color: '#f8fafc',
            fontSize: 12.5,
            fontFamily: 'monospace',
            outline: 'none',
          }}
        />
        <button
          type="button"
          aria-label="Apply value"
          onClick={commitAndClose}
          disabled={!hasValidEngineeringPreview && !draft.trim()}
          style={{
            background: '#16a34a',
            border: 'none',
            borderRadius: 6,
            color: '#fff',
            padding: '0 9px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 700,
          }}
        >
          <Check size={14} />
        </button>
      </div>

      {error && (
        <div style={{ fontSize: 10.5, color: '#fca5a5', marginBottom: 6, lineHeight: 1.3 }}>
          {error}
        </div>
      )}

      {passiveSlider && (
        <div style={{ marginBottom: 7 }}>
          <input
            type="range"
            aria-label={`Tune ${component.id} value`}
            min={0}
            max={100}
            value={passiveSlider.sliderPos}
            onChange={(e) => {
              const next = passiveSlider.formatValueAtPos(Number(e.target.value));
              applyImmediate(normalizeValue(next.fullValue, component.type));
            }}
            style={{ width: '100%', accentColor: '#22c55e', cursor: 'pointer', height: 4 }}
          />
        </div>
      )}

      {voltageSlider && (
        <div style={{ marginBottom: 7 }}>
          <input
            type="range"
            aria-label={`Tune ${component.id} voltage`}
            min={voltageSlider.min}
            max={voltageSlider.max}
            step={voltageSlider.step}
            value={voltageSlider.current}
            onChange={(e) => applyImmediate(`${Number(e.target.value).toFixed(1)}V`)}
            style={{ width: '100%', accentColor: '#38bdf8', cursor: 'pointer', height: 4 }}
          />
        </div>
      )}

      {acFreqSlider && (
        <div style={{ marginBottom: 7 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: '#94a3b8', marginBottom: 2 }}>
            <span>Frequency</span>
            <span style={{ fontFamily: 'monospace', color: '#4ade80' }}>{acFreqRaw}</span>
          </div>
          <input
            type="range"
            aria-label={`Tune ${component.id} frequency`}
            min={0}
            max={100}
            value={acFreqSlider.sliderPos}
            onChange={(e) => {
              const f = acFreqSlider.hzFromPos(Number(e.target.value));
              applyImmediate(`${acAmpPart} ${f.spiceStr}Hz`);
            }}
            style={{ width: '100%', accentColor: '#22c55e', cursor: 'pointer', height: 4 }}
          />
        </div>
      )}

      {presets && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
          {presets.map((preset) => {
            const active = draft.trim().toLowerCase() === preset.toLowerCase();
            return (
              <button
                key={preset}
                type="button"
                onClick={() => applyImmediate(preset)}
                style={{
                  background: active ? '#1d4ed8' : 'rgba(255, 255, 255, 0.08)',
                  border: `1px solid ${active ? '#60a5fa' : 'rgba(255, 255, 255, 0.14)'}`,
                  color: active ? '#fff' : '#cbd5e1',
                  borderRadius: 5,
                  padding: '2px 7px',
                  fontSize: 10.5,
                  fontFamily: 'monospace',
                  cursor: 'pointer',
                }}
              >
                {preset}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

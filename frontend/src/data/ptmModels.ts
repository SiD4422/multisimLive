import type { ComponentCustomProps } from '../store/useSchematicStore';

export type MosfetPolarity = 'NMOS' | 'PMOS';

export interface PtmMosfetPreset {
  readonly name: string;
  readonly polarity: MosfetPolarity;
  readonly levelLabel: string;
  readonly technology: string;
  readonly defaultW: string;
  readonly defaultL: string;
  readonly vddNominal: string;
  readonly description: string;
  readonly spiceModel: string;
}

/**
 * Built-in Predictive Technology Model (PTM) BSIM3/BSIM4 and textbook Level-1
 * MOSFET cards verified to compile natively inside ngspice-wasm.
 * Users can override any preset name or supply custom PTM/PDK `.model` decks
 * via the Custom SPICE Models panel or `.cir` import.
 */
export const PTM_MOSFET_PRESETS: readonly PtmMosfetPreset[] = [
  {
    name: 'PTM_45NM_NMOS',
    polarity: 'NMOS',
    levelLabel: 'BSIM4 (LEVEL=54)',
    technology: '45nm Bulk CMOS PTM',
    defaultW: '1u',
    defaultL: '45n',
    vddNominal: '1.0V',
    description: '45nm nominal-Vt NMOS BSIM4 model (Vth0 ≈ +0.46V, Tox = 1.25nm, VDD = 1.0V)',
    spiceModel:
      '.model PTM_45NM_NMOS NMOS (LEVEL=54 VERSION=4.5 BINUNIT=1 PARAMCHK=1 MOBMOD=0 CAPMOD=2 IGCMOD=0 IGBMOD=0 ' +
      'TOXE=1.25e-9 TOXP=1.0e-9 TOXM=1.25e-9 EPSROX=3.9 XJ=1.4e-8 NDEP=2.8e18 ' +
      'VTH0=0.46 K1=0.42 K2=0.01 U0=0.042 UA=1.0e-9 UB=1.8e-18 UC=-2e-11 ' +
      'VSAT=1.5e5 A0=1.2 AGS=0.2 RDSW=150 WINT=0 LINT=3e-9 ' +
      'VOFF=-0.08 NFACTOR=1.8 ETA0=0.08 ETAB=-0.07 DSUB=0.56 PCLM=1.2 ' +
      'CGSO=1.2e-10 CGDO=1.2e-10 CGBO=1e-12)',
  },
  {
    name: 'PTM_45NM_PMOS',
    polarity: 'PMOS',
    levelLabel: 'BSIM4 (LEVEL=54)',
    technology: '45nm Bulk CMOS PTM',
    defaultW: '2u',
    defaultL: '45n',
    vddNominal: '1.0V',
    description: '45nm nominal-Vt PMOS BSIM4 model (Vth0 ≈ -0.45V, Tox = 1.30nm, VDD = 1.0V)',
    spiceModel:
      '.model PTM_45NM_PMOS PMOS (LEVEL=54 VERSION=4.5 BINUNIT=1 PARAMCHK=1 MOBMOD=0 CAPMOD=2 IGCMOD=0 IGBMOD=0 ' +
      'TOXE=1.30e-9 TOXP=1.05e-9 TOXM=1.30e-9 EPSROX=3.9 XJ=1.4e-8 NDEP=2.4e18 ' +
      'VTH0=-0.45 K1=0.40 K2=0.01 U0=0.011 UA=1.4e-9 UB=2.0e-18 UC=-2e-11 ' +
      'VSAT=1.1e5 A0=1.1 AGS=0.2 RDSW=220 WINT=0 LINT=3e-9 ' +
      'VOFF=-0.09 NFACTOR=1.9 ETA0=0.08 ETAB=-0.07 DSUB=0.56 PCLM=1.4 ' +
      'CGSO=1.2e-10 CGDO=1.2e-10 CGBO=1e-12)',
  },
  {
    name: 'PTM_180NM_NMOS',
    polarity: 'NMOS',
    levelLabel: 'BSIM3v3 (LEVEL=49)',
    technology: '180nm Bulk CMOS PTM',
    defaultW: '2u',
    defaultL: '180n',
    vddNominal: '1.8V',
    description: '180nm Bulk CMOS NMOS BSIM3v3 model (Vth0 ≈ +0.42V, Tox = 4.1nm, VDD = 1.8V)',
    spiceModel:
      '.model PTM_180NM_NMOS NMOS (LEVEL=49 VERSION=3.3.0 ' +
      'TOX=4.1e-9 XJ=1.5e-7 NCH=2.4e17 VTH0=0.42 K1=0.58 K2=-0.01 K3=80 K3B=0 W0=1e-7 ' +
      'NLX=1.7e-7 DVT0W=0 DVT1W=0 DVT2W=0 DVT0=2.2 DVT1=0.53 DVT2=-0.032 ' +
      'U0=450 UA=1e-13 UB=1.5e-18 UC=5e-11 VSAT=1.0e5 A0=1.2 AGS=0.1 B0=0 B1=0 KETA=-0.04 ' +
      'RDSW=200 PRWG=0 PRWB=0 WR=1 WINT=5e-9 LINT=1e-8 ' +
      'VOFF=-0.08 NFACTOR=1.1 CIT=0 CDSC=2.4e-4 CDSCD=0 CDSCB=0 ETA0=0.05 ETAB=-0.07 DSUB=0.56 ' +
      'PCLM=1.3 PDIBLC1=0.15 PDIBLC2=0.008 PDIBLCB=0 DROUT=0.6 PSCBE1=4e8 PSCBE2=1e-5 ' +
      'PVAG=0.05 DELTA=0.01 RSH=6.5 MOBMOD=1 CAPMOD=2 ' +
      'CGSO=2.0e-10 CGDO=2.0e-10 CGBO=1e-12 CJ=8e-4 MJ=0.5 PB=0.9 CJSW=2e-10 MJSW=0.33)',
  },
  {
    name: 'PTM_180NM_PMOS',
    polarity: 'PMOS',
    levelLabel: 'BSIM3v3 (LEVEL=49)',
    technology: '180nm Bulk CMOS PTM',
    defaultW: '4u',
    defaultL: '180n',
    vddNominal: '1.8V',
    description: '180nm Bulk CMOS PMOS BSIM3v3 model (Vth0 ≈ -0.44V, Tox = 4.1nm, VDD = 1.8V)',
    spiceModel:
      '.model PTM_180NM_PMOS PMOS (LEVEL=49 VERSION=3.3.0 ' +
      'TOX=4.1e-9 XJ=1.5e-7 NCH=2.0e17 VTH0=-0.44 K1=0.56 K2=0.01 K3=80 K3B=0 W0=1e-7 ' +
      'NLX=1.6e-7 DVT0W=0 DVT1W=0 DVT2W=0 DVT0=2.2 DVT1=0.53 DVT2=-0.032 ' +
      'U0=120 UA=1.4e-13 UB=1.8e-18 UC=-5e-11 VSAT=8.0e4 A0=1.1 AGS=0.1 B0=0 B1=0 KETA=-0.04 ' +
      'RDSW=320 PRWG=0 PRWB=0 WR=1 WINT=5e-9 LINT=1e-8 ' +
      'VOFF=-0.09 NFACTOR=1.2 CIT=0 CDSC=2.4e-4 CDSCD=0 CDSCB=0 ETA0=0.05 ETAB=-0.07 DSUB=0.56 ' +
      'PCLM=1.5 PDIBLC1=0.15 PDIBLC2=0.008 PDIBLCB=0 DROUT=0.6 PSCBE1=4e8 PSCBE2=1e-5 ' +
      'PVAG=0.05 DELTA=0.01 RSH=7.5 MOBMOD=1 CAPMOD=2 ' +
      'CGSO=2.0e-10 CGDO=2.0e-10 CGBO=1e-12 CJ=8e-4 MJ=0.5 PB=0.9 CJSW=2e-10 MJSW=0.33)',
  },
  {
    name: 'IC_NMOS_L1',
    polarity: 'NMOS',
    levelLabel: 'Square-Law (LEVEL=1)',
    technology: 'Textbook 1um CMOS (LEVEL=1)',
    defaultW: '10u',
    defaultL: '1u',
    vddNominal: '5.0V',
    description: 'Textbook Level-1 quadratic NMOS model with body effect (VTO=0.7V, KP=200u, GAMMA=0.45)',
    spiceModel:
      '.model IC_NMOS_L1 NMOS (LEVEL=1 VTO=0.7 KP=200u GAMMA=0.45 PHI=0.7 LAMBDA=0.04 TOX=9n CGSO=200p CGDO=200p CBD=20f CBS=20f)',
  },
  {
    name: 'IC_PMOS_L1',
    polarity: 'PMOS',
    levelLabel: 'Square-Law (LEVEL=1)',
    technology: 'Textbook 1um CMOS (LEVEL=1)',
    defaultW: '25u',
    defaultL: '1u',
    vddNominal: '5.0V',
    description: 'Textbook Level-1 quadratic PMOS model with body effect (VTO=-0.7V, KP=80u, GAMMA=0.40)',
    spiceModel:
      '.model IC_PMOS_L1 PMOS (LEVEL=1 VTO=-0.7 KP=80u GAMMA=0.40 PHI=0.7 LAMBDA=0.05 TOX=9n CGSO=200p CGDO=200p CBD=20f CBS=20f)',
  },
];

const PRESET_MAP = new Map<string, PtmMosfetPreset>(
  PTM_MOSFET_PRESETS.map((p) => [p.name.toUpperCase(), p]),
);

export function isFourTerminalMosfetType(type: string): boolean {
  return type === 'MosfetN4' || type === 'MosfetP4';
}

export function findPtmMosfetPreset(modelName: string): PtmMosfetPreset | undefined {
  return PRESET_MAP.get(modelName.trim().toUpperCase());
}

export function getPresetsForMosfetType(type: string): readonly PtmMosfetPreset[] {
  const polarity: MosfetPolarity = type === 'MosfetP4' ? 'PMOS' : 'NMOS';
  return PTM_MOSFET_PRESETS.filter((p) => p.polarity === polarity);
}

/**
 * Strips any characters that could inject unintended SPICE directives or line breaks.
 */
function sanitizeToken(raw: string, fallback: string): string {
  const cleaned = raw.replace(/[\r\n;]+/g, ' ').trim().split(/\s+/)[0] || '';
  const safe = cleaned.replace(/[^A-Za-z0-9_.+-]/g, '');
  return safe || fallback;
}

function normalizeDimValue(raw: string | number | boolean | undefined, fallback: string): string {
  if (raw === undefined || raw === null || typeof raw === 'boolean') return fallback;
  const s = String(raw).replace(/\s+/g, '').replace(/[μµ]/g, 'u');
  const cleaned = s.replace(/[^A-Za-z0-9_.+-]/g, '');
  return cleaned || fallback;
}

export interface ResolvedMosfet4Spec {
  readonly modelName: string;
  readonly w: string;
  readonly l: string;
  readonly m?: string;
  readonly builtinPreset?: PtmMosfetPreset;
  readonly customModelKey?: string;
}

export function parseMosfet4Spec(
  comp: { type: string; value?: string; props?: ComponentCustomProps },
  customModels: Readonly<Record<string, string>> = {},
): ResolvedMosfet4Spec {
  const isPmos = comp.type === 'MosfetP4';
  const fallbackModel = isPmos ? 'PTM_45NM_PMOS' : 'PTM_45NM_NMOS';
  const rawVal = (comp.value || '').trim();
  const tokens = rawVal ? rawVal.split(/\s+/) : [];

  let inlineModel = '';
  let inlineW = '';
  let inlineL = '';
  let inlineM = '';

  for (const tok of tokens) {
    const kv = tok.match(/^([WwLlMm])=([^\s;]+)$/);
    if (kv) {
      const k = kv[1].toUpperCase();
      if (k === 'W') inlineW = kv[2];
      else if (k === 'L') inlineL = kv[2];
      else if (k === 'M') inlineM = kv[2];
    } else if (!inlineModel) {
      inlineModel = tok;
    }
  }

  const candidateModel = sanitizeToken(inlineModel, fallbackModel);
  const customKey = Object.keys(customModels).find(
    (k) => k.toUpperCase() === candidateModel.toUpperCase(),
  );
  const preset = findPtmMosfetPreset(candidateModel);
  const effectiveModelName = customKey ?? preset?.name ?? candidateModel;

  const w = normalizeDimValue(comp.props?.w, inlineW || preset?.defaultW || (isPmos ? '2u' : '1u'));
  const l = normalizeDimValue(comp.props?.l, inlineL || preset?.defaultL || '180n');

  const rawM = comp.props?.m ?? (inlineM || undefined);
  let m: string | undefined;
  if (rawM !== undefined && rawM !== null && typeof rawM !== 'boolean') {
    const mClean = sanitizeToken(String(rawM), '');
    const mNum = Number.parseFloat(mClean);
    if (mClean && !Number.isNaN(mNum) && mNum > 0 && mNum !== 1) {
      m = mClean;
    }
  }

  return {
    modelName: effectiveModelName,
    w,
    l,
    ...(m ? { m } : {}),
    ...(preset ? { builtinPreset: preset } : {}),
    ...(customKey ? { customModelKey: customKey } : {}),
  };
}

export function formatMosfet4DisplayValue(
  comp: { type: string; value?: string; props?: ComponentCustomProps },
): string {
  const spec = parseMosfet4Spec(comp);
  const multSuffix = spec.m ? ` x${spec.m}` : '';
  return `${spec.modelName} (${spec.w}/${spec.l}${multSuffix})`;
}

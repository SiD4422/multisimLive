import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { demoCircuit } from '../../hooks/useCircuitBoot';
import { generateNetlist, getSpiceNodeForPoint } from '../netlister';
import { shouldShowTourOnMount } from '../welcomeTour';

const FRONTEND_ROOT = resolve(__dirname, '../../..');

describe('Sprint 1 architecture & boot invariants', () => {
  it('removes recharts completely and uses uplot across Grapher', () => {
    const pkg = JSON.parse(readFileSync(resolve(FRONTEND_ROOT, 'package.json'), 'utf8')) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    expect(pkg.dependencies?.recharts).toBeUndefined();
    expect(pkg.devDependencies?.recharts).toBeUndefined();
    expect(pkg.dependencies?.uplot).toBeTruthy();

    const grapherSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/Grapher.tsx'), 'utf8');
    expect(grapherSrc).not.toContain('recharts');
    expect(grapherSrc).toContain('UPlotWaveformChart');

    const chartSrc = readFileSync(
      resolve(FRONTEND_ROOT, 'src/components/grapher/UPlotWaveformChart.tsx'),
      'utf8',
    );
    expect(chartSrc).toContain("import uPlot from 'uplot'");
    expect(chartSrc).toContain("import 'uplot/dist/uPlot.min.css'");
    expect(chartSrc).not.toContain('recharts');
  });

  it('splits konva-vendor and keeps extended IC geometry dynamically loaded', () => {
    const viteCfg = readFileSync(resolve(FRONTEND_ROOT, 'vite.config.ts'), 'utf8');
    expect(viteCfg).toContain('konva-vendor');

    const symbolSrc = readFileSync(
      resolve(FRONTEND_ROOT, 'src/components/symbols/MultisimSymbol.tsx'),
      'utf8',
    );
    expect(symbolSrc).toContain('buildCoreSymbolGeometry');
    expect(symbolSrc).toContain('loadExtendedSymbolBuilder');
    expect(symbolSrc).not.toMatch(/from\s+['"]\.\/geometry\/extendedIcSymbols['"]/);
  });

  it('keeps WelcomeTour non-blocking on default load unless ?tour=1 is requested', () => {
    expect(shouldShowTourOnMount('')).toBe(false);
    expect(shouldShowTourOnMount('?notour=1')).toBe(false);
    expect(shouldShowTourOnMount('?tour=1')).toBe(true);
    expect(shouldShowTourOnMount('?tour=1&embed=true')).toBe(false);
    expect(shouldShowTourOnMount('?tour=1&notour=1')).toBe(false);
  });

  it('generates a clean dual-probed transient netlist for starter demoCircuit', () => {
    const netlist = generateNetlist(demoCircuit.components, demoCircuit.wires, demoCircuit.probes);
    expect(netlist).not.toContain('NC_');
    expect(netlist).toContain('V_V1');
    expect(netlist).toContain('R_R1');
    expect(netlist).toContain('C_C1');
    expect(netlist).toContain('AC 5 SINE(0 5 1.000k)');

    const vinNode = getSpiceNodeForPoint(
      demoCircuit.probes[0].position,
      demoCircuit.components,
      demoCircuit.wires,
    );
    const voutNode = getSpiceNodeForPoint(
      demoCircuit.probes[1].position,
      demoCircuit.components,
      demoCircuit.wires,
    );
    expect(vinNode).not.toBe('0');
    expect(voutNode).not.toBe('0');
    expect(vinNode).not.toBe(voutNode);
  });

  it('wires demo auto-simulation, desktop split view, and Starter Demo banner', () => {
    const bootSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/hooks/useCircuitBoot.ts'), 'utf8');
    expect(bootSrc).toContain("analysisMode: 'transient'");
    expect(bootSrc).toContain('runSimulation(true)');

    const simSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/pages/Simulator.tsx'), 'utf8');
    expect(simSrc).toContain("bootSource === 'demo' && window.innerWidth >= 1024");
    expect(simSrc).toContain('<DemoBanner show={bootSource === \'demo\' && !isEmbed}');

    const bannerSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/DemoBanner.tsx'), 'utf8');
    expect(bannerSrc).toContain('Start Blank Circuit');
    expect(bannerSrc).toContain('Quick Tour');
    expect(bannerSrc).toContain('openWelcomeTour');
  });
});

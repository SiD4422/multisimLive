import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { VERIFIED_BENCHMARKS } from '../../data/verifiedBenchmarks';
import { render } from '../../entry-server';
import { runSpiceSimulationNode } from '../../../scripts/nodeSpiceRunner.mjs';

const FRONTEND_ROOT = resolve(__dirname, '../../..');

describe('Verified SPICE Benchmarks & Authority Quality Gates', () => {
  it('executes every benchmark netlist in @o.z/ngspice-wasm within strict physics bounds', async () => {
    expect(VERIFIED_BENCHMARKS.length).toBe(8);

    const byId = new Map(VERIFIED_BENCHMARKS.map((b) => [b.id, b]));

    // 1. RC Low-Pass AC -3dB / -45 deg check
    const rcAc = await runSpiceSimulationNode(byId.get('rc_lpf_ac')!.netlist);
    expect(Array.isArray(rcAc)).toBe(true);
    expect(rcAc[0]['vp(out)']).toBeCloseTo(-Math.PI / 4, 4);

    // 2. RC Step Response tau = 100us, 5*tau = 500us
    const rcTran = await runSpiceSimulationNode(byId.get('rc_step_tran')!.netlist);
    expect(Array.isArray(rcTran)).toBe(true);
    const pt1Tau = rcTran.reduce((best, cur) =>
      Math.abs(cur.time - 100e-6) < Math.abs(best.time - 100e-6) ? cur : best,
    );
    expect(Math.abs(pt1Tau.time - 100e-6)).toBeLessThan(1e-6);
    expect(pt1Tau['v(out)']).toBeCloseTo(5 * (1 - Math.exp(-pt1Tau.time / 100e-6)), 2);
    expect(rcTran[rcTran.length - 1]['v(out)']).toBeCloseTo(4.9663, 3);

    // 3. Inverting Op-Amp Gain = -10.000
    const opampRows = await runSpiceSimulationNode(byId.get('opamp_inverting')!.netlist);
    expect(Array.isArray(opampRows)).toBe(true);
    const peakSample = opampRows.reduce((best, cur) =>
      Math.abs(cur['v(in)']) > Math.abs(best['v(in)']) ? cur : best,
    );
    const measuredGain = peakSample['v(out)'] / peakSample['v(in)'];
    expect(measuredGain).toBeCloseTo(-10.0, 2);

    // 4. Series RLC Bandpass Peak ~ 1.000
    const rlcRows = await runSpiceSimulationNode(byId.get('rlc_series_resonance')!.netlist);
    expect(Array.isArray(rlcRows)).toBe(true);
    const rlcPeak = rlcRows.reduce((best, cur) => (cur['vm(out)'] > best['vm(out)'] ? cur : best));
    expect(rlcPeak['vm(out)']).toBeGreaterThan(0.999);
    expect(rlcPeak.frequency).toBeGreaterThan(1570);
    expect(rlcPeak.frequency).toBeLessThan(1615);

    // 5. 2N3904 BJT Common-Emitter Active Q-point
    const bjtRows = await runSpiceSimulationNode(byId.get('bjt_ce_qpoint')!.netlist);
    expect(Array.isArray(bjtRows)).toBe(true);
    const q12 = bjtRows[bjtRows.length - 1];
    expect(q12['v(b)']).toBeCloseTo(2.051, 2);
    expect(q12['v(e)']).toBeCloseTo(1.359, 2);
    expect(q12['v(c)']).toBeCloseTo(5.652, 2);

    // 6. Full-Wave 1N4007 Bridge Rectifier Steady Ripple
    const rectRows = await runSpiceSimulationNode(byId.get('bridge_rectifier_ripple')!.netlist);
    expect(Array.isArray(rectRows)).toBe(true);
    const rectV = rectRows.map((r) => r['v(out)']).filter(Number.isFinite);
    const rectAvg = rectV.reduce((a, b) => a + b, 0) / rectV.length;
    const rectRipple = Math.max(...rectV) - Math.min(...rectV);
    expect(rectAvg).toBeGreaterThan(15.5);
    expect(rectAvg).toBeLessThan(16.0);
    expect(rectRipple).toBeGreaterThan(0.2);
    expect(rectRipple).toBeLessThan(0.35);

    // 7. 5.1V Zener Shunt Clamp
    const zenerRows = await runSpiceSimulationNode(byId.get('zener_shunt_reg')!.netlist);
    expect(Array.isArray(zenerRows)).toBe(true);
    expect(zenerRows[0]['v(out)']).toBeLessThan(2.6);
    expect(zenerRows[zenerRows.length - 1]['v(out)']).toBeGreaterThan(5.05);
    expect(zenerRows[zenerRows.length - 1]['v(out)']).toBeLessThan(5.25);

    // 8. 50 kHz Buck Converter Steady State
    const buckRows = await runSpiceSimulationNode(byId.get('buck_converter_50khz')!.netlist);
    expect(Array.isArray(buckRows)).toBe(true);
    const buckV = buckRows.map((r) => r['v(out)']).filter(Number.isFinite);
    const buckAvg = buckV.reduce((a, b) => a + b, 0) / buckV.length;
    expect(buckAvg).toBeGreaterThan(11.1);
    expect(buckAvg).toBeLessThan(11.9);
  }, 30000);

  it('eliminates homepage crawl orphans across every canonical sitemap.xml URL and renders /benchmarks SSR cleanly', async () => {
    const sitemapXml = readFileSync(resolve(FRONTEND_ROOT, 'public/sitemap.xml'), 'utf8');
    const sitemapPaths = [...sitemapXml.matchAll(/<loc>https:\/\/www\.nodesimapp\.com([^<]*)<\/loc>/g)].map((m) => m[1] || '/');
    expect(sitemapPaths).toContain('/benchmarks');

    const homeRes = await render('/');
    for (const p of sitemapPaths) {
      expect(homeRes.html, `Homepage missing crawl link to ${p}`).toContain(`href="${p}"`);
    }

    const benchRes = await render('/benchmarks');
    expect(benchRes.headTags).toContain('Verified SPICE Benchmarks');
    expect(benchRes.html).toContain('Real SPICE Accuracy Benchmarks');
    expect(benchRes.html).toContain('Inverting Op-Amp Closed-Loop Gain');
    expect(benchRes.html).toContain('2N3904 BJT Common-Emitter Voltage-Divider Q-Point');
  }, 20000);

  it('keeps EducatorsPage free of corrupted asterisk math and unverified named-institution testimonials, and upgrades EmbedModal', () => {
    const edSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/pages/EducatorsPage.tsx'), 'utf8');
    const edCatalog = readFileSync(resolve(FRONTEND_ROOT, 'src/data/educatorCatalog.json'), 'utf8');
    const combinedEd = edSrc + '\n' + edCatalog;
    expect(combinedEd).not.toContain('NIT Trichy');
    expect(combinedEd).not.toContain('VIT Vellore');
    expect(combinedEd).not.toContain('Illustrative use cases');
    expect(combinedEd).not.toContain('1 k*');
    expect(combinedEd).not.toContain('0.1 *F');
    expect(combinedEd).not.toContain('100 *s');
    expect(combinedEd).not.toContain('efficiency *');
    expect(combinedEd).not.toContain('Simulate *');
    expect(edSrc).toContain('Copy Lab Link');

    const embedSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/EmbedModal.tsx'), 'utf8');
    expect(embedSrc).toContain('Blog / Docs HTML');
    expect(embedSrc).toContain('LMS Clean Iframe');
    expect(embedSrc).toContain('GitHub Markdown');
    expect(embedSrc).toContain('NodeSim Free Online SPICE Circuit Simulator');

    const prerenderSrc = readFileSync(resolve(FRONTEND_ROOT, 'scripts/prerender.mjs'), 'utf8');
    expect(prerenderSrc).toContain("'/benchmarks'");
    expect(prerenderSrc).toContain('Free Online SPICE Circuit Simulator — NodeSim</h1>');
    expect(prerenderSrc).toContain('SoftwareApplication');
  });
});

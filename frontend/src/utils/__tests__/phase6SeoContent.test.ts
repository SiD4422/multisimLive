import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import LZString from 'lz-string';
import { describe, expect, it } from 'vitest';
import { EXAMPLES } from '../../data/circuitExamples';
import { CIRCUIT_TEMPLATE_THEORY } from '../../data/circuitTemplateTheory';
import type { TutorialSlug } from '../../data/tutorialSimLinks';
import { render } from '../../entry-server';
import type { Probe, SchematicComponent, Wire } from '../../store/useSchematicStore';
import { generateNetlist } from '../netlister';

const FRONTEND_ROOT = resolve(__dirname, '../../..');

const TUTORIAL_SLUGS: readonly TutorialSlug[] = [
  'rc-circuit',
  '555-timer',
  'transistor-amplifier',
  'op-amp',
  'diode-rectifier',
  'rlc-circuit',
  'mosfet-switch',
  'power-supply',
  'differential-amplifier',
  'voltage-follower',
  'colpitts-oscillator',
  'wheatstone-bridge',
  'active-filter',
  'pwm-circuit',
  'logic-gates',
  'darlington-pair',
  'voltage-divider',
  'inverting-op-amp',
  'buck-converter',
  'schmitt-trigger',
  'wien-bridge-oscillator',
];

const COMPARE_ROUTES = [
  '/compare/multisim',
  '/compare/ltspice',
  '/compare/circuitlab',
  '/compare/easyeda',
  '/compare/tinkercad',
  '/compare/tinkercad-circuits',
  '/compare/falstad',
  '/compare/wokwi',
];

const MOJIBAKE_MARKERS = ['â€”', 'â†’', 'âš¡', 'ðŸ', 'Î²', 'â‰ˆ', 'Ã—', 'ã€°', 'â ±'];

function extractMainHtml(fullHtml: string): string {
  const match = fullHtml.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);
  return match ? match[1] : fullHtml;
}

function stripTagsToWords(html: string): string[] {
  const cleaned = html
    .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
    .replace(/<svg\b[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned ? cleaned.split(/\s+/).filter(Boolean) : [];
}

function extractInternalLinks(html: string): string[] {
  const hrefs: string[] = [];
  const regex = /href="(\/[^"#?]*)(?:[?#][^"]*)?"/g;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(html)) !== null) {
    hrefs.push(m[1]);
  }
  return hrefs;
}

function loadRegisteredStaticRoutes(): { staticPaths: Set<string>; dynamicPrefixes: string[] } {
  const routesSource = readFileSync(resolve(FRONTEND_ROOT, 'src/routes/marketingRoutes.tsx'), 'utf8');
  const staticPaths = new Set<string>(['/', '/simulator']);
  const dynamicPrefixes: string[] = [];
  const routeRegex = /<Route\s+path="([^"]+)"/g;
  let m: RegExpExecArray | null;
  while ((m = routeRegex.exec(routesSource)) !== null) {
    const p = m[1];
    if (p.includes(':')) {
      dynamicPrefixes.push(p.split(':')[0]);
    } else {
      staticPaths.add(p);
    }
  }
  return { staticPaths, dynamicPrefixes };
}

function isKnownRoute(
  path: string,
  reg: { staticPaths: Set<string>; dynamicPrefixes: string[] },
): boolean {
  if (reg.staticPaths.has(path)) return true;
  return reg.dynamicPrefixes.some((prefix) => path.startsWith(prefix) && path.length > prefix.length);
}

describe('Phase 6 SEO & Educational Content Quality Gates', () => {
  const routeRegistry = loadRegisteredStaticRoutes();

  it('Phase 6.1: every /circuits/:id template has unique title, unique description, >= 200 words, and >= 3 internal cross-links', async () => {
    const seenTitles = new Set<string>();
    const seenDescriptions = new Set<string>();

    expect(EXAMPLES.length).toBe(24);

    for (const ex of EXAMPLES) {
      expect(CIRCUIT_TEMPLATE_THEORY[ex.id], `Missing theory entry for ${ex.id}`).toBeDefined();
      expect(CIRCUIT_TEMPLATE_THEORY[ex.id].relatedLinks.length).toBeGreaterThanOrEqual(3);

      for (const link of CIRCUIT_TEMPLATE_THEORY[ex.id].relatedLinks) {
        expect(isKnownRoute(link.to, routeRegistry), `Broken cross-link "${link.to}" in ${ex.id}`).toBe(true);
      }

      const route = `/circuits/${ex.id}`;
      const { html, headTags } = await render(route);
      expect(html).not.toContain('Page Not Found');

      const titleMatch = headTags.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      const descMatch = headTags.match(/<meta[^>]*name="description"[^>]*content="([^"]*)"/i);
      expect(titleMatch?.[1], `Missing <title> for ${route}`).toBeTruthy();
      expect(descMatch?.[1], `Missing description for ${route}`).toBeTruthy();

      expect(seenTitles.has(titleMatch![1]), `Duplicate <title> on ${route}`).toBe(false);
      expect(seenDescriptions.has(descMatch![1]), `Duplicate meta description on ${route}`).toBe(false);
      seenTitles.add(titleMatch![1]);
      seenDescriptions.add(descMatch![1]);

      const mainHtml = extractMainHtml(html);
      const wordCount = stripTagsToWords(mainHtml).length;
      expect(wordCount, `${route} word count ${wordCount} < 200`).toBeGreaterThanOrEqual(200);

      const links = extractInternalLinks(mainHtml).filter((href) => href !== '/' && href !== '/circuits' && href !== '/simulator');
      expect(new Set(links).size, `${route} internal cross-links < 3`).toBeGreaterThanOrEqual(3);
    }
  }, 30000);

  it('Phase 6.2: every /compare/* page renders >= 1500 words, FAQPage JSON-LD, verified screenshots, and includes EasyEDA + tinkercad-circuits', async () => {
    expect(existsSync(resolve(FRONTEND_ROOT, 'public/docs/step2_canvas.png'))).toBe(true);
    expect(existsSync(resolve(FRONTEND_ROOT, 'public/docs/step4_grapher.png'))).toBe(true);

    const compareIndexResult = await render('/compare');
    expect(compareIndexResult.html).toContain('/compare/easyeda');

    const sitemapXml = readFileSync(resolve(FRONTEND_ROOT, 'public/sitemap.xml'), 'utf8');
    expect(sitemapXml).toContain('https://www.nodesimapp.com/compare/easyeda');

    const prerenderScript = readFileSync(resolve(FRONTEND_ROOT, 'scripts/prerender.mjs'), 'utf8');
    expect(prerenderScript).toContain("'/compare/easyeda'");
    expect(prerenderScript).toContain("'/compare/tinkercad-circuits'");

    for (const route of COMPARE_ROUTES) {
      const { html, headTags } = await render(route);
      expect(html).not.toContain('Page Not Found');

      const mainHtml = extractMainHtml(html);
      const wordCount = stripTagsToWords(mainHtml).length;
      expect(wordCount, `${route} rendered words (${wordCount}) < 1500`).toBeGreaterThanOrEqual(1500);

      expect(mainHtml).toContain('/docs/step2_canvas.png');
      expect(mainHtml).toContain('/docs/step4_grapher.png');

      const ldMatches = [...headTags.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
      const parsedLds = ldMatches.map((m) => JSON.parse(m[1]) as { '@type'?: string; mainEntity?: unknown[] });
      const faqLd = parsedLds.find((ld) => ld['@type'] === 'FAQPage');
      expect(faqLd, `Missing FAQPage JSON-LD on ${route}`).toBeDefined();
      expect((faqLd!.mainEntity || []).length).toBeGreaterThanOrEqual(3);

      if (route === '/compare/tinkercad-circuits') {
        expect(headTags).toContain('href="https://www.nodesimapp.com/compare/tinkercad"');
      }
    }
  }, 30000);

  it('Phase 6.4: >= 20 tutorial pages exist (21 total), each >= 1000 words with SVG diagram, netlist-valid pre-loaded simulator link, clean links, and zero mojibake', async () => {
    expect(TUTORIAL_SLUGS.length).toBeGreaterThanOrEqual(20);
    expect(TUTORIAL_SLUGS.length).toBe(21);

    const indexResult = await render('/tutorials');
    for (const bad of MOJIBAKE_MARKERS) {
      expect(indexResult.html, `Mojibake "${bad}" in /tutorials`).not.toContain(bad);
      expect(indexResult.headTags, `Mojibake "${bad}" in /tutorials head`).not.toContain(bad);
    }

    const sitemapXml = readFileSync(resolve(FRONTEND_ROOT, 'public/sitemap.xml'), 'utf8');
    const prerenderScript = readFileSync(resolve(FRONTEND_ROOT, 'scripts/prerender.mjs'), 'utf8');
    const seenDescriptions = new Set<string>();

    for (const slug of TUTORIAL_SLUGS) {
      const route = `/tutorials/${slug}`;
      expect(indexResult.html, `TutorialsIndex missing link to ${route}`).toContain(`href="${route}"`);
      expect(sitemapXml, `sitemap.xml missing ${route}`).toContain(`https://www.nodesimapp.com${route}`);
      expect(prerenderScript, `prerender.mjs missing ${route}`).toContain(`'${route}'`);

      const { html, headTags } = await render(route);
      expect(html).not.toContain('Page Not Found');

      for (const bad of MOJIBAKE_MARKERS) {
        expect(html, `Mojibake "${bad}" in ${route}`).not.toContain(bad);
        expect(headTags, `Mojibake "${bad}" in ${route} head`).not.toContain(bad);
      }

      const descMatch = headTags.match(/<meta[^>]*name="description"[^>]*content="([^"]*)"/i);
      expect(descMatch?.[1], `Missing description on ${route}`).toBeTruthy();
      expect(seenDescriptions.has(descMatch![1]), `Duplicate description on ${route}`).toBe(false);
      seenDescriptions.add(descMatch![1]);

      const mainHtml = extractMainHtml(html);
      const wordCount = stripTagsToWords(mainHtml).length;
      expect(wordCount, `${route} rendered words (${wordCount}) < 1000`).toBeGreaterThanOrEqual(1000);

      expect(mainHtml, `Missing inline <svg> diagram on ${route}`).toContain('<svg');

      const simMatch = mainHtml.match(/href="\/simulator#circuit=([A-Za-z0-9+/=_-]+)"/);
      expect(simMatch?.[1], `Missing pre-loaded /simulator#circuit= link on ${route}`).toBeTruthy();

      const jsonStr = LZString.decompressFromEncodedURIComponent(simMatch![1]);
      expect(jsonStr, `Failed LZString decompress on ${route}`).toBeTruthy();
      const parsed = JSON.parse(jsonStr!) as {
        components: SchematicComponent[];
        wires: Wire[];
        probes: Probe[];
      };
      expect(parsed.components.length, `Empty circuit components on ${route}`).toBeGreaterThanOrEqual(2);
      const netlist = generateNetlist(parsed.components, parsed.wires, parsed.probes);
      expect(netlist, `Generated invalid netlist on ${route}`).toContain('.end');

      for (const href of extractInternalLinks(mainHtml)) {
        expect(isKnownRoute(href, routeRegistry), `Broken internal link "${href}" on ${route}`).toBe(true);
      }
    }
  }, 45000);

  it('Sprint 4.1: sitemap contains only canonical URLs and zero orphan routes exist across SSR pages', async () => {
    const sitemapXml = readFileSync(resolve(FRONTEND_ROOT, 'public/sitemap.xml'), 'utf8');
    expect(sitemapXml).not.toContain('https://www.nodesimapp.com/educators/worksheets</loc>');

    const educatorsRes = await render('/educators');
    expect(educatorsRes.html).toContain('href="/educators/worksheets/op-amp-configurations"');
    expect(educatorsRes.html).toContain('href="/educators/worksheets/rectifier-and-filter"');

    for (const route of ['/', '/features']) {
      const res = await render(route);
      expect(res.html).toContain('href="/procedure"');
      expect(res.html).toContain('href="/privacy"');
      expect(res.html).toContain('href="/terms"');
    }
  }, 15000);
});

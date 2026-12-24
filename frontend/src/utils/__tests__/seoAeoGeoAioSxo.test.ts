import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { render } from '../../entry-server';

const FRONTEND_ROOT = resolve(__dirname, '../../..');

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/gi, "'")
    .replace(/&#39;/g, "'");
}

function stripScriptsAndStyles(html: string): string {
  return html
    .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

describe('SEO, AEO, GEO, AIO & SXO Regression Suite', () => {
  it('AIO: llms.txt, llms-full.txt, robots.txt, and index.html discovery tags match verified specs', () => {
    const llmsPath = resolve(FRONTEND_ROOT, 'public/llms.txt');
    const llmsFullPath = resolve(FRONTEND_ROOT, 'public/llms-full.txt');
    const robotsPath = resolve(FRONTEND_ROOT, 'public/robots.txt');
    const indexPath = resolve(FRONTEND_ROOT, 'index.html');

    expect(existsSync(llmsPath)).toBe(true);
    expect(existsSync(llmsFullPath)).toBe(true);

    const llms = readFileSync(llmsPath, 'utf8');
    const llmsFull = readFileSync(llmsFullPath, 'utf8');
    const robots = readFileSync(robotsPath, 'utf8');
    const indexHtml = readFileSync(indexPath, 'utf8');

    expect(llms).toContain('**277** simulated SPICE');
    expect(llms).toContain('`67` microcontroller/display/sensor blocks');
    expect(llms).toContain('BSIM4');
    expect(llms).toContain('llms-full.txt');

    expect(llmsFull).toContain('1591.55 Hz');
    expect(llmsFull).toContain('2N3904');
    expect(llmsFull).toContain('Google Gemini');

    for (const bot of ['GPTBot', 'OAI-SearchBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended']) {
      expect(robots).toContain(`User-agent: ${bot}`);
    }
    expect(robots).toContain('Sitemap: https://www.nodesimapp.com/sitemap.xml');

    expect(indexHtml).toContain('rel="alternate" type="text/plain"');
    expect(indexHtml).toContain('href="https://www.nodesimapp.com/llms.txt"');
    expect(indexHtml).toContain('href="https://www.nodesimapp.com/llms-full.txt"');
    expect(indexHtml).toContain('"@type": "SoftwareApplication"');
    expect(indexHtml).toContain('"@type": "Organization"');
  });

  it('SEO, AEO & GEO: canonical pages have bounded titles/descriptions, visible FAQ parity, and Dataset schema on benchmarks', async () => {
    const aeoRoutes = [
      '/',
      '/features',
      '/benchmarks',
      '/components',
      '/compare',
      '/tutorials',
      '/tools',
      '/circuits',
      '/educators',
      '/procedure',
    ];

    const spotRoutes = [
      ...aeoRoutes,
      '/compare/wokwi',
      '/compare/falstad',
      '/tutorials/op-amp',
      '/tutorials/colpitts-oscillator',
      '/tutorials/power-supply',
      '/circuits/full-wave-rectifier',
      '/circuits/mosfet-switch',
      '/circuits/voltage-divider',
      '/educators/worksheets/rectifier-and-filter',
      '/educators/worksheets/bjt-amplifier',
      '/privacy',
      '/terms',
      '/about',
      '/showcase',
      '/resources',
    ];

    for (const route of spotRoutes) {
      const { html, headTags } = await render(route);
      const titleMatch = headTags.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      const descMatch = headTags.match(/<meta[^>]*name="description"[^>]*content="([^"]*)"/i);
      const title = titleMatch?.[1]?.trim() ?? '';
      const desc = descMatch?.[1]?.trim() ?? '';

      expect(title.length, `Bad title len (${title.length}) on ${route}: ${title}`).toBeGreaterThanOrEqual(25);
      expect(title.length, `Overlong title (${title.length}) on ${route}: ${title}`).toBeLessThanOrEqual(70);
      expect(desc.length, `Short desc (${desc.length}) on ${route}: ${desc}`).toBeGreaterThanOrEqual(110);
      expect(desc.length, `Overlong desc (${desc.length}) on ${route}: ${desc}`).toBeLessThanOrEqual(160);

      // Unique #main landmark for keyboard skip-link
      const mainIdMatches = html.match(/\bid="main"/gi) ?? [];
      expect(mainIdMatches.length, `Expected 1 id="main" on ${route}`).toBe(1);

      if (aeoRoutes.includes(route)) {
        const ldScripts = [...headTags.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
        const parsedLds = ldScripts.map((m) => JSON.parse(m[1]) as { '@type'?: string; '@graph'?: Array<{ '@type'?: string }>; mainEntity?: Array<{ name?: string }> });
        const faqLd = parsedLds.find((ld) => ld['@type'] === 'FAQPage');
        expect(faqLd, `Missing FAQPage JSON-LD on ${route}`).toBeDefined();
        const visibleText = decodeHtmlEntities(stripScriptsAndStyles(html));
        for (const q of faqLd!.mainEntity ?? []) {
          expect(visibleText, `FAQ question not visibly rendered on ${route}: ${q.name}`).toContain(q.name!);
        }
      }

      if (route === '/benchmarks') {
        const ldScripts = [...headTags.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
        const types = ldScripts.flatMap((m) => {
          const obj = JSON.parse(m[1]) as { '@type'?: string; '@graph'?: Array<{ '@type'?: string }> };
          return Array.isArray(obj['@graph']) ? obj['@graph'].map((x) => x['@type']) : [obj['@type']];
        });
        expect(types).toContain('TechArticle');
        expect(types).toContain('Dataset');
      }
    }
  }, 45000);

  it('SXO: ComponentsPage uses real CSS (no dead Tailwind utilities) and simulator shell sets #main and concise meta', () => {
    const componentsSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/pages/ComponentsPage.tsx'), 'utf8');
    expect(componentsSrc).not.toContain('max-w-7xl');
    expect(componentsSrc).not.toContain('bg-gray-800');
    expect(componentsSrc).not.toContain('text-gray-100');

    const prerenderSrc = readFileSync(resolve(FRONTEND_ROOT, 'scripts/prerender.mjs'), 'utf8');
    expect(prerenderSrc).toContain('<main id="main"');
    const simDescMatch = prerenderSrc.match(/<meta name="description" content="([^"]+)"/);
    expect(simDescMatch?.[1]).toBeTruthy();
    expect(simDescMatch![1].length).toBeGreaterThanOrEqual(110);
    expect(simDescMatch![1].length).toBeLessThanOrEqual(160);
  });
});

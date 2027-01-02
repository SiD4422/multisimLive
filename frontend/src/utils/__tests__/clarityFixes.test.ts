import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from '../../entry-server';
import {
  CHUNK_RELOAD_COOLDOWN_MS,
  CHUNK_RELOAD_STORAGE_KEY,
  isChunkLoadError,
  triggerChunkReload,
} from '../lazyWithRetry';

const FRONTEND_ROOT = resolve(__dirname, '../../..');
const REPO_ROOT = resolve(FRONTEND_ROOT, '..');

describe('Production UX, Chunk Skew, Translate & CWV Regression Guards', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  describe('Netlify legacy multisimlivee.netlify.app 301 canonicalization', () => {
    it('forces 301 redirect from multisimlivee.netlify.app in root netlify.toml before SPA fallback', () => {
      const toml = readFileSync(resolve(REPO_ROOT, 'netlify.toml'), 'utf8');
      const idxLegacy = toml.indexOf('https://multisimlivee.netlify.app/*');
      const idxHttpLegacy = toml.indexOf('http://multisimlivee.netlify.app/*');
      const idxFallback = toml.indexOf('from = "/*"');

      expect(idxLegacy).toBeGreaterThan(-1);
      expect(idxHttpLegacy).toBeGreaterThan(-1);
      expect(idxFallback).toBeGreaterThan(idxLegacy);
      expect(toml).toContain('to = "https://www.nodesimapp.com/:splat"');
      expect(toml).toContain('force = true');
    });

    it('forces 301 redirect in frontend/netlify.toml and frontend/public/_redirects before /* fallback', () => {
      const feToml = readFileSync(resolve(FRONTEND_ROOT, 'netlify.toml'), 'utf8');
      const redirects = readFileSync(resolve(FRONTEND_ROOT, 'public/_redirects'), 'utf8');

      expect(feToml).toContain('https://multisimlivee.netlify.app/*');
      expect(feToml).toContain('force = true');
      expect(feToml.indexOf('multisimlivee.netlify.app')).toBeLessThan(feToml.indexOf('from = "/*"'));

      expect(redirects).toContain('https://multisimlivee.netlify.app/* https://www.nodesimapp.com/:splat 301!');
      expect(redirects).toContain('http://multisimlivee.netlify.app/* https://www.nodesimapp.com/:splat 301!');
      expect(redirects.indexOf('multisimlivee.netlify.app')).toBeLessThan(redirects.indexOf('/*    /index.html'));
    });
  });

  describe('Dynamic chunk error detection & bounded reload recovery', () => {
    it('recognizes Chrome, Safari, and Firefox stale chunk import errors without misclassifying app bugs', () => {
      expect(isChunkLoadError(new TypeError('Failed to fetch dynamically imported module: https://www.nodesimapp.com/assets/AiExplainerPanel-CAmHqtWr.js'))).toBe(true);
      expect(isChunkLoadError(new TypeError('Importing a module script failed.'))).toBe(true);
      expect(isChunkLoadError(new Error('error loading dynamically imported module'))).toBe(true);
      expect(isChunkLoadError(new Error('ChunkLoadError: Loading chunk 12 failed.'))).toBe(true);
      expect(isChunkLoadError(new TypeError('Cannot read properties of undefined'))).toBe(false);
    });

    it('reloads once on chunk skew and prevents reload loops within the cooldown window', () => {
      const store = new Map<string, string>();
      const reloadSpy = vi.fn();

      vi.stubGlobal('window', {
        sessionStorage: {
          getItem: (k: string) => store.get(k) ?? null,
          setItem: (k: string, v: string) => {
            store.set(k, v);
          },
        },
        location: { reload: reloadSpy },
      });

      const t0 = 1_700_000_000_000;
      expect(triggerChunkReload(t0)).toBe(true);
      expect(reloadSpy).toHaveBeenCalledTimes(1);
      expect(store.get(CHUNK_RELOAD_STORAGE_KEY)).toBe(String(t0));

      // Within cooldown -> must not reload again
      expect(triggerChunkReload(t0 + CHUNK_RELOAD_COOLDOWN_MS - 500)).toBe(false);
      expect(reloadSpy).toHaveBeenCalledTimes(1);

      // After cooldown expires -> recovers safely on next deploy
      expect(triggerChunkReload(t0 + CHUNK_RELOAD_COOLDOWN_MS + 500)).toBe(true);
      expect(reloadSpy).toHaveBeenCalledTimes(2);
    });
  });

  describe('Auto-translate removeChild safety & dead-click / CWV invariants', () => {
    it('removes conditional fragments from WelcomeTour and uses keyed step/button wrappers', () => {
      const tourSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/WelcomeTour.tsx'), 'utf8');
      expect(tourSrc).not.toContain('<>');
      expect(tourSrc).toContain('key="tour-step-1"');
      expect(tourSrc).toContain('key="tour-step-2"');
      expect(tourSrc).toContain('key="tour-step-3"');
      expect(tourSrc).toContain('key="tour-next"');
      expect(tourSrc).toContain('key="tour-done"');
    });

    it('keeps index.css free of render-blocking remote Google Fonts @import and preserves Simulator button semantics', () => {
      const cssSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/index.css'), 'utf8');
      expect(cssSrc).not.toMatch(/@import\s+url\(/);

      const lpCssSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/pages/LandingPage.css'), 'utf8');
      expect(lpCssSrc).toContain("'Space Grotesk Fallback'");
      expect(lpCssSrc).not.toContain('animation:sim-settle');

      const simSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/pages/Simulator.tsx'), 'utf8');
      expect(simSrc).toContain("import { SimulationControls } from '../components/SimulationControls'");
      expect(simSrc).not.toContain('const SimulationControls = React.lazy');
      expect(simSrc).toContain('<button type="button" role="tab"');
      expect(simSrc).toContain('className="floating-toolbar-zoom"');

      const paletteSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/ComponentPalette.tsx'), 'utf8');
      expect(paletteSrc).toContain("pointerEvents: 'none'");

      const demoSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/LandingInteractiveDemo.tsx'), 'utf8');
      expect(demoSrc).toContain('<select');
      expect(demoSrc).toContain('aria-label="Select live circuit preset"');
    });

    it('permits Firebase OAuth scripts/frames in vercel.json CSP and surfaces feedback in AuthModal and LabReportModal', () => {
      const vercelSrc = readFileSync(resolve(FRONTEND_ROOT, 'vercel.json'), 'utf8');
      expect(vercelSrc).toContain('https://apis.google.com');
      expect(vercelSrc).toContain('https://securetoken.googleapis.com');
      expect(vercelSrc).toContain("frame-src 'self' https://nodesim-2c84b.firebaseapp.com https://accounts.google.com");

      const authSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/AuthModal.tsx'), 'utf8');
      expect(authSrc).toContain('aria-busy={busyProvider');
      expect(authSrc).toContain('popupNotice');

      const labSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/LabReportModal.tsx'), 'utf8');
      expect(labSrc).toContain('disabled={isSimulating || components.length === 0}');
      expect(labSrc).toContain('Running Simulation...');
      expect(labSrc).toContain('{simulationError && (');
    });

    it('renders simulator banners as floating non-shifting overlays, sets explicit image dimensions, and scopes store selectors with useShallow', () => {
      const restoreSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/RestoreBanner.tsx'), 'utf8');
      const demoSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/DemoBanner.tsx'), 'utf8');
      expect(restoreSrc).toContain('sim-floating-banner');
      expect(demoSrc).toContain('sim-floating-banner');

      const procSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/pages/ProcedurePage.tsx'), 'utf8');
      expect(procSrc).toContain('width={1324} height={901}');
      expect(procSrc).toContain('width={1024} height={1024}');

      const simSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/pages/Simulator.tsx'), 'utf8');
      const editorSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/SchematicEditor.tsx'), 'utf8');
      const grapherSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/Grapher.tsx'), 'utf8');
      expect(simSrc).toContain('useShallow');
      expect(editorSrc).toContain('useShallow');
      expect(grapherSrc).toContain('useShallow');
    });

    it('turns static Clarity dead-click traps into real actions in ErrorView, EmbedModal, and Simulator', () => {
      const measSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/grapher/MeasurementsPanel.tsx'), 'utf8');
      expect(measSrc).toContain('Select Ground (GND) to Place');
      expect(measSrc).toContain('nodesim-focus-schematic');

      const embedSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/EmbedModal.tsx'), 'utf8');
      expect(embedSrc).toContain('Live Embed Preview');
      expect(embedSrc).toContain('Preview Here');
      expect(embedSrc).toContain('Open in New Tab');

      const simSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/pages/Simulator.tsx'), 'utf8');
      expect(simSrc).toContain("window.addEventListener('nodesim-focus-schematic'");
      expect(simSrc).toContain('MODAL_LOADING_FALLBACK');
      const labHandlerIdx = simSrc.indexOf('const handleLabReport = useCallback(');
      const labOpenIdx = simSrc.indexOf('setIsLabReportModalOpen(true)', labHandlerIdx);
      const captureIdx = simSrc.indexOf("captureReportSnapshot('export-schematic'", labHandlerIdx);
      expect(labHandlerIdx).toBeGreaterThan(-1);
      expect(labOpenIdx).toBeGreaterThan(labHandlerIdx);
      expect(labOpenIdx).toBeLessThan(captureIdx);

      const aboutSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/pages/AboutPage.tsx'), 'utf8');
      const showcaseSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/pages/ShowcasePage.tsx'), 'utf8');
      const hookSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/hooks/useStaticVideoShowcase.ts'), 'utf8');
      expect(aboutSrc).not.toContain('playVideo(');
      expect(showcaseSrc).not.toContain('playVideo(');
      expect(hookSrc).toContain('button[data-src]');
      expect(hookSrc).toContain('button[data-k]');

      const grapherSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/Grapher.tsx'), 'utf8');
      const demoSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/DemoBanner.tsx'), 'utf8');
      const paletteSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/ComponentPalette.tsx'), 'utf8');
      const routesSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/routes/marketingRoutes.tsx'), 'utf8');
      const dialogSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/VideoPreviewDialog.tsx'), 'utf8');
      const vercelCfg = readFileSync(resolve(FRONTEND_ROOT, 'vercel.json'), 'utf8');
      expect(grapherSrc).toContain("new CustomEvent('open-analysis-settings')");
      expect(demoSrc).toContain("new CustomEvent('open-examples')");
      expect(simSrc).toContain("window.addEventListener('open-analysis-settings'");
      expect(simSrc).toContain("setConfigActiveTab('simulation')");
      expect(simSrc).toContain("window.addEventListener('open-examples'");
      expect(paletteSrc).toContain('searchInputRef.current?.focus()');
      expect(routesSrc).toContain("minHeight: '100vh'");
      expect(dialogSrc).toContain('StaticHtmlContent = React.memo');
      expect(aboutSrc).toContain('StaticHtmlContent');
      expect(showcaseSrc).toContain('StaticHtmlContent');
      expect(vercelCfg).toContain('"/videos/(.*)"');
      expect(vercelCfg).toContain("frame-ancestors 'self'");
    });

    it('links every canonical /circuits/* sitemap route from the homepage and strengthens CTR/crawlability on /features and /compare/multisim', async () => {
      const sitemapXml = readFileSync(resolve(FRONTEND_ROOT, 'public/sitemap.xml'), 'utf8');
      const circuitLocs = [...sitemapXml.matchAll(/<loc>https:\/\/www\.nodesimapp\.com(\/circuits\/[^<]+)<\/loc>/g)].map((m) => m[1]);
      expect(circuitLocs.length).toBe(26);

      const homeRes = await render('/');
      for (const path of circuitLocs) {
        expect(homeRes.html, `Homepage missing direct <Link> to ${path}`).toContain(`href="${path}"`);
      }

      const featuresRes = await render('/features');
      expect(featuresRes.headTags).toContain('Online SPICE Simulator Features: ngspice, AI &amp; PDF | NodeSim');
      expect(featuresRes.html).toContain('250+ Component Library');
      expect(featuresRes.html).toContain('href="/compare/multisim"');
      expect(featuresRes.html).toContain('href="/components"');
      expect(featuresRes.html).toContain('href="/circuits"');

      const multisimRes = await render('/compare/multisim');
      expect(multisimRes.headTags).toContain('Free Multisim Live Alternative Online (No Login) | NodeSim');
      const descMatch = multisimRes.headTags.match(/<meta[^>]*name="description"[^>]*content="([^"]*)"/i);
      expect(descMatch?.[1].length ?? 999).toBeLessThanOrEqual(160);

      const ltspiceRes = await render('/compare/ltspice');
      expect(ltspiceRes.headTags).toContain('LTspice Online Alternative for Linux, Web &amp; Mac | NodeSim');
      const ltDesc = ltspiceRes.headTags.match(/<meta[^>]*name="description"[^>]*content="([^"]*)"/i);
      expect(ltDesc?.[1].length ?? 999).toBeLessThanOrEqual(160);
    });

    it('eliminates asset rewrite HTML fallback, pre-initializes theme before paint, and removes Clarity dead-click traps', () => {
      const vercelCfg = readFileSync(resolve(FRONTEND_ROOT, 'vercel.json'), 'utf8');
      expect(vercelCfg).toContain('/((?!api/|assets/|videos/|docs/|\\\\.well-known/).*)');
      expect(vercelCfg).toContain('"/.well-known/security.txt"');

      const securityTxt = readFileSync(resolve(FRONTEND_ROOT, 'public/.well-known/security.txt'), 'utf8');
      expect(securityTxt).toContain('Canonical: https://www.nodesimapp.com/.well-known/security.txt');
      expect(existsSync(resolve(REPO_ROOT, 'SECURITY.md'))).toBe(true);

      const indexHtml = readFileSync(resolve(FRONTEND_ROOT, 'index.html'), 'utf8');
      expect(indexHtml).toContain("document.documentElement.setAttribute('data-theme'");

      const landingSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/pages/LandingPage.tsx'), 'utf8');
      expect(landingSrc).not.toContain('className="skip-link"');

      const cssSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/index.css'), 'utf8');
      expect(cssSrc).toContain('button svg');
      expect(cssSrc).toContain('pointer-events: none');

      const headerSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/SimulatorHeader.tsx'), 'utf8');
      expect(headerSrc).toContain('aria-disabled={disabled ? true : undefined}');
      expect(headerSrc).toContain('triggerHeaderAction');

      const paletteSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/ComponentPalette.tsx'), 'utf8');
      expect(paletteSrc).toContain('palette-active-placement');
      expect(paletteSrc).toContain('aria-pressed={isSelected}');

      const editorSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/SchematicEditor.tsx'), 'utf8');
      expect(editorSrc).toContain("⚡ Flow: ON");

      const statusSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/StatusBar.tsx'), 'utf8');
      expect(statusSrc).toContain('onOpenGrapher');
      expect(statusSrc).toContain('<button');
    });

    it('guards Vercel Analytics against non-Vercel mirrors and eliminates Clarity dead/rage-click hotspots', async () => {
      const appSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/App.tsx'), 'utf8');
      expect(appSrc).toContain('ConditionalAnalytics');
      expect(appSrc).toContain('isVercelAnalyticsHost');
      expect(appSrc).not.toContain('return (\n    <ThemeProvider>\n      <HelmetProvider>\n        <BrowserRouter>\n          <ConditionalFeedback />\n          <Analytics />');

      const { isVercelAnalyticsHost } = await import('../analyticsHost');
      expect(isVercelAnalyticsHost('www.nodesimapp.com')).toBe(true);
      expect(isVercelAnalyticsHost('nodesimapp.com')).toBe(true);
      expect(isVercelAnalyticsHost('multisim-live.vercel.app')).toBe(true);
      expect(isVercelAnalyticsHost('multisimlivee.netlify.app')).toBe(false);
      expect(isVercelAnalyticsHost('localhost')).toBe(false);

      const demoSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/LandingInteractiveDemo.tsx'), 'utf8');
      expect(demoSrc).toContain('onClick={handleOpenInSimulator}');
      expect(demoSrc).toContain('triggerPreviewRun');
      expect(demoSrc).toContain('isSimPulse');

      const editorSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/SchematicEditor.tsx'), 'utf8');
      expect(editorSrc).toContain("state.setConfigActiveTab('properties')");
      expect(editorSrc).toContain("Start Building Your Circuit");
      expect(editorSrc).toContain("Browse Circuit Examples");

      const controlsSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/SimulationControls.tsx'), 'utf8');
      expect(controlsSrc).toContain('Simulation is running');
      expect(controlsSrc).toContain("pointerEvents: 'none'");

      const zenerRes = await render('/circuits/zener-diode');
      expect(zenerRes.headTags).toContain('rel="canonical" href="https://www.nodesimapp.com/circuits/zener-diode"');
      expect(zenerRes.headTags).toContain('BreadcrumbList');
      expect(zenerRes.headTags).toContain('TechArticle');
      expect(zenerRes.html).toContain('/simulator#circuit=');

      const rectRes = await render('/circuits/full-wave-rectifier');
      expect(rectRes.headTags).toContain('rel="canonical" href="https://www.nodesimapp.com/circuits/full-wave-rectifier"');
      expect(rectRes.headTags).toContain('BreadcrumbList');
      expect(rectRes.headTags).toContain('TechArticle');
      expect(rectRes.html).toContain('/simulator#circuit=');
    });

    it('tags SSR SEO tags for deduplication, updates all 11 circuit articles for dark mode, and avoids Feedback button hero overlap', async () => {
      const homeRes = await render('/');
      expect(homeRes.headTags).toContain('<title data-ssr-seo="true">');
      expect(homeRes.headTags).toMatch(/<meta name="description"[^>]*data-ssr-seo="true"/);
      expect(homeRes.headTags).toMatch(/<link rel="canonical"[^>]*data-ssr-seo="true"/);
      expect(homeRes.headTags).toContain('<script type="application/ld+json" data-ssr-seo="true">');

      const seoSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/SEO.tsx'), 'utf8');
      expect(seoSrc).toContain('data-ssr-seo="true"');

      const feedbackCss = readFileSync(resolve(FRONTEND_ROOT, 'src/components/FeedbackWidget.css'), 'utf8');
      expect(feedbackCss).toContain('right: 20px;');
      expect(feedbackCss).not.toMatch(/\.feedback-float-btn\s*\{[^}]*left:\s*24px/s);

      const { getCircuitArticlePalette, getCircuitSimulatorHref } = await import('../circuitArticleTheme');
      expect(getCircuitArticlePalette(true).heading).toBe('#f8fafc');
      expect(getCircuitArticlePalette(false).heading).toBe('#0f172a');
      expect(getCircuitSimulatorHref('lpf')).toContain('/simulator#circuit=');
      expect(getCircuitSimulatorHref()).toBe('/simulator');

      const circuitsDir = resolve(FRONTEND_ROOT, 'src/pages/circuits');
      const circuitFiles = readdirSync(circuitsDir).filter((f) => f.endsWith('.tsx'));
      expect(circuitFiles.length).toBe(11);
      for (const file of circuitFiles) {
        const src = readFileSync(resolve(circuitsDir, file), 'utf8');
        expect(src, `${file} missing getCircuitArticlePalette`).toContain('getCircuitArticlePalette');
        expect(src, `${file} still contains hardcoded #0f172a`).not.toContain('#0f172a');
        expect(src, `${file} still contains hardcoded #334155`).not.toContain('#334155');
        expect(src, `${file} still contains hardcoded #1e293b`).not.toContain('#1e293b');
      }

      const sitemapXml = readFileSync(resolve(FRONTEND_ROOT, 'public/sitemap.xml'), 'utf8');
      const marketingSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/routes/marketingRoutes.tsx'), 'utf8');
      const staticRoutes = [...marketingSrc.matchAll(/<Route path="([^"]+)"/g)]
        .map((m) => m[1])
        .filter((r) => !r.includes(':') && r !== '/educators/worksheets' && r !== '/compare/tinkercad-circuits');
      for (const route of staticRoutes) {
        const expectedLoc = route === '/' ? 'https://www.nodesimapp.com/</loc>' : `https://www.nodesimapp.com${route}</loc>`;
        expect(sitemapXml, `Missing canonical route in sitemap.xml: ${route}`).toContain(expectedLoc);
      }
    });
  });

  describe('Open-source sponsorship & community readiness', () => {
    it('ships root CODE_OF_CONDUCT.md linked from CONTRIBUTING.md and subtle GitHub Star CTAs', async () => {
      const cocPath = resolve(REPO_ROOT, 'CODE_OF_CONDUCT.md');
      expect(existsSync(cocPath)).toBe(true);
      const coc = readFileSync(cocPath, 'utf8');
      expect(coc).toContain('Contributor Covenant');
      expect(coc).toContain('siddharth@nodesimapp.com');

      const contrib = readFileSync(resolve(REPO_ROOT, 'CONTRIBUTING.md'), 'utf8');
      expect(contrib).toContain('CODE_OF_CONDUCT.md');

      const ssrLanding = await render('/');
      expect(ssrLanding.html).toContain('https://github.com/SiD4422/multisimLive');
      expect(ssrLanding.html).toContain('Star NodeSim on GitHub');
      expect(ssrLanding.html).toContain('Star on GitHub');

      for (const rel of ['src/pages/LandingPage.tsx', 'src/pages/Layout.tsx', 'src/components/SiteFooter.tsx']) {
        const src = readFileSync(resolve(FRONTEND_ROOT, rel), 'utf8');
        expect(src).toContain('https://github.com/SiD4422/multisimLive');
        expect(src).toContain('rel="noopener noreferrer"');
        expect(src).toContain('Star on GitHub');
      }
    });
  });

  describe('Clarity Dec 30 UX & array/scale safety hardening', () => {
    it('guards FFT against NaN time bounds, non-finite samples, and oversized lengths', async () => {
      const { computeFFT } = await import('../fftAnalyzer');
      expect(computeFFT([NaN, 1, 2, 3], [0, 1, 0, -1])).toEqual([]);
      expect(computeFFT([0, 0.001, 0.002, 0.003], [0, NaN, 1, Infinity]).every((b) => Number.isFinite(b.frequency) && Number.isFinite(b.db))).toBe(true);
      expect(computeFFT([0, 0.001, 0.002, 0.003], [0, 1, 0, -1], 0)).toEqual(computeFFT([0, 0.001, 0.002, 0.003], [0, 1, 0, -1], 512));
    });

    it('removes tap-through overlay traps, makes time readout interactive, and preloads Simulator on hover', () => {
      const editorSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/SchematicEditor.tsx'), 'utf8');
      expect(editorSrc).toContain('Tap canvas to place');
      expect(editorSrc).toContain("pointerEvents: 'auto'");
      const tapBannerIdx = editorSrc.indexOf('Mobile Tap-to-Place Guidance Banner');
      expect(editorSrc.slice(tapBannerIdx, tapBannerIdx + 420)).toContain("pointerEvents: 'none'");

      const controlsSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/SimulationControls.tsx'), 'utf8');
      expect(controlsSrc).toContain('title="Configure transient stop time and step size"');

      const simSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/pages/Simulator.tsx'), 'utf8');
      expect(simSrc).toContain('aria-disabled={isSimulating || undefined}');
      const toastIdx = simSrc.indexOf('{/* Toast Notification */}');
      expect(simSrc.slice(toastIdx, toastIdx + 300)).toContain("pointerEvents: 'none'");

      const demoSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/LandingInteractiveDemo.tsx'), 'utf8');
      expect(demoSrc).toContain('preloadSimulator');
      expect(demoSrc).toContain('<button\n              type="button"\n              className="sim-canvas-body"');

      const landingSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/pages/LandingPage.tsx'), 'utf8');
      expect(landingSrc).toContain('to="/tutorials"');
      expect(landingSrc).toContain('to="/benchmarks"');
    });

    it('eliminates Jan 2 Clarity dead-click hotspots across ShareModal, MeasurementsPanel, Grapher, and Simulator', () => {
      const shareSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/ShareModal.tsx'), 'utf8');
      expect(shareSrc).not.toContain('disabled={!shareUrl || isGenerating}');
      expect(shareSrc).toContain('title={shareUrl ? \'Click to copy share URL\' : \'Creating short share URL...\'}');
      expect(shareSrc).toContain('Shortening');

      const measSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/grapher/MeasurementsPanel.tsx'), 'utf8');
      expect(measSrc).toContain('title={`Click to copy ${displayName} metrics`}');
      expect(measSrc).toContain('Copied ${summaryText}');

      const grapherSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/Grapher.tsx'), 'utf8');
      expect(grapherSrc).toContain('title="Click to configure Transient stop time & step size"');
      expect(grapherSrc).toContain('title="Edit parameter or temperature sweep settings"');
      expect(grapherSrc).toContain('minHeight: 30, padding: \'4px 10px\'');

      const simSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/pages/Simulator.tsx'), 'utf8');
      expect(simSrc).toContain('Schematic view active — drag components or click Run.');
      expect(simSrc).toContain('<span style={{ pointerEvents: \'none\' }}>Schematic</span>');

      const editorSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/SchematicEditor.tsx'), 'utf8');
      expect(editorSrc).toContain("Simulation in progress — current flow will appear when ready.");
      expect(editorSrc).toContain("<span style={{ pointerEvents: 'none' }}>{isFlowMode ? '⚡ Flow: ON' : '⚡ Flow'}</span>");

      const cssSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/index.css'), 'utf8');
      expect(cssSrc).toContain('.tab > span');
      expect(cssSrc).toContain('.mobile-bar-btn > span');
      expect(cssSrc).toContain('.floating-flow-btn button > span');
    });

    it('wires post-simulation GitHub Star nudge, FUNDING.yml, and Educator 2026-27 Department Lab Pack CTA', async () => {
      const fundingYml = readFileSync(resolve(REPO_ROOT, '.github/FUNDING.yml'), 'utf8');
      expect(fundingYml).toContain('https://www.nodesimapp.com/educators#pilot');

      const starSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/components/PostSimStarBanner.tsx'), 'utf8');
      const starUtilSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/utils/starNudge.ts'), 'utf8');
      expect(starSrc).toContain('https://github.com/SiD4422/multisimLive');
      expect(starUtilSrc).toContain('nodesim-star-nudge-dismissed-v1');
      expect(starSrc).toContain('GitHub_Star_Nudge_Clicked');

      const simSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/pages/Simulator.tsx'), 'utf8');
      expect(simSrc).toContain('PostSimStarBanner');
      expect(simSrc).toContain('simSuccessCount');

      const edSrc = readFileSync(resolve(FRONTEND_ROOT, 'src/pages/EducatorsPage.tsx'), 'utf8');
      expect(edSrc).toContain('2026-2027 Academic Pilot Program');
      expect(edSrc).toContain('Sponsor / Dept Lab Pack Inquiry');

      const { isStarNudgeDismissed, persistStarNudgeDismissal } = await import('../starNudge');
      const store = new Map<string, string>();
      vi.stubGlobal('window', {
        localStorage: {
          getItem: (k: string) => store.get(k) ?? null,
          setItem: (k: string, v: string) => { store.set(k, v); },
        },
      });
      expect(isStarNudgeDismissed()).toBe(false);
      persistStarNudgeDismissal();
      expect(isStarNudgeDismissed()).toBe(true);
    });
  });
});

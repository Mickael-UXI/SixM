/** Abre o navegador e cenas limpas: cada cena tem contexto próprio, relógio opcional e nada sai para a internet. */
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { installPageTools } from './pagina.mjs';

export const VIEWS = {
  computador: { width: 1280, height: 800 },
  'computador grande': { width: 1440, height: 900 },
  celular: { width: 390, height: 844, touch: true },
  'celular estreito': { width: 320, height: 568, touch: true },
  'celular deitado': { width: 844, height: 390, touch: true },
};
const LOAD_LIMIT_MS = 15_000;
/** 1 Mbps. */
const SLOW_BYTES = 125_000;
/** With a weak connection script files come after the first paint; without this it happens only now and then. */
const SLOW_SCRIPT_MS = 1200;
const ACTION_LIMIT_MS = 5000;
/** Timers of the page do not run without JavaScript, so this one case waits on the outside for the fonts to paint. */
const STILL_PAGE_MS = 200;

/** Looks where the command runs, next to this file and in the usual global folders. Never installs anything. */
export function findPlaywright() {
  const places = [join(process.cwd(), 'here.js'), import.meta.url, join(process.execPath, '..', '..', 'lib', 'node_modules', 'here.js'), ...(process.env.NODE_PATH ?? '').split(':').filter(Boolean).map((folder) => join(folder, 'here.js'))];
  for (const place of places) {
    for (const name of ['playwright', '@playwright/test', 'playwright-core']) {
      try { return createRequire(place.startsWith('file:') ? place : pathToFileURL(place))(name); } catch { /* next place */ }
    }
  }
  return null;
}
export async function launch(engine = 'chromium') {
  const playwright = findPlaywright();
  if (!playwright) return { reason: 'Playwright não encontrado. Para conferir no navegador, numa pasta de trabalho: npm i -D playwright && npx playwright install chromium' };
  if (!playwright[engine]) return { reason: `navegador desconhecido: ${engine} (use chromium, firefox ou webkit)` };
  try {
    return { browser: await playwright[engine].launch() };
  } catch (error) {
    return { reason: `o Playwright não abriu o ${engine}: ${error.message.split('\n')[0]}. Rode: npx playwright install ${engine}` };
  }
}

const isLocal = (address, base) => address.startsWith(base) || /^(?:data|blob|about|file):/.test(address);

/**
 * Opens one page in a clean context.
 * page.errors: script errors, failed files; page.outside: addresses the page tried to open elsewhere.
 */
export async function openScene(browser, base, { view = 'computador', at, zone, reduced = false, dark = false, js = true, path = '', scale = 1, engine = 'chromium', prepare, offline = false, slow = false } = {}) {
  const { width, height, touch = false } = typeof view === 'string' ? VIEWS[view] : view;
  const context = await browser.newContext({
    serviceWorkers: 'block',
    viewport: { width, height },
    deviceScaleFactor: scale,
    hasTouch: touch,
    ...(engine === 'firefox' ? {} : { isMobile: touch }),
    javaScriptEnabled: js,
    reducedMotion: reduced ? 'reduce' : 'no-preference',
    colorScheme: dark ? 'dark' : 'light',
    locale: 'pt-BR',
    ...(zone ? { timezoneId: zone } : {}),
  });
  context.setDefaultTimeout(ACTION_LIMIT_MS);
  const outside = [];
  const errors = [];
  await context.route((url) => !isLocal(url.href, base), (route) => {
    outside.push(route.request().url());
    return route.fulfill({ status: 200, contentType: 'text/html', body: '<title>destino externo interceptado</title>' });
  });
  if (js) {
    await context.addInitScript(() => {
      // Windows opened by the page are recorded instead of opened.
      globalThis.__opened = [];
      window.open = (address) => { globalThis.__opened.push(String(address)); return null; };
      const native = window.requestAnimationFrame.bind(window);
      globalThis.__frames = 0;
      window.requestAnimationFrame = (task) => native((time) => { globalThis.__frames += 1; task(time); });
    });
  }
  if (prepare) await prepare(context);
  const page = await context.newPage();
  if (slow) {
    await context.route((url) => isLocal(url.href, base) && url.pathname.endsWith('.js'), async (route) => { await delay(SLOW_SCRIPT_MS); await route.continue(); });
    // A weak mobile connection, and a list of what moved while the page arrived.
    await page.addInitScript(() => {
      globalThis.__moves = [];
      const name = (node) => (node?.nodeType === 3 ? node.parentElement : node);
      new PerformanceObserver((list) => {
        for (const { value, sources } of list.getEntries()) globalThis.__moves.push({ value, nodes: sources.map(({ node }) => name(node)).filter(Boolean).map((node) => node.localName + (node.id ? `#${node.id}` : node.classList.length ? `.${node.classList[0]}` : '')) });
      }).observe({ type: 'layout-shift', buffered: true });
    });
    const network = await context.newCDPSession(page);
    await network.send('Network.enable');
    await network.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: SLOW_BYTES, uploadThroughput: SLOW_BYTES });
  }
  if (at) await page.clock.setFixedTime(new Date(at));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(`erro no console: ${message.text()}`); });
  page.on('pageerror', (error) => errors.push(`erro de script: ${error.message}`));
  page.on('response', (answer) => { if (answer.status() >= 400) errors.push(`arquivo não carregou (${answer.status()}): ${answer.url().replace(base, '')}`); });
  page.on('requestfailed', (request) => { if (isLocal(request.url(), base) && !/ERR_ABORTED|NS_BINDING_ABORTED|cancelled/i.test(request.failure()?.errorText ?? '')) errors.push(`arquivo não carregou: ${request.url().replace(base, '')}`); });
  page.on('dialog', (dialog) => dialog.dismiss().catch(() => {}));
  const scene = {
    page, context, errors, outside, view, touch,
    /** Waits for the page, its fonts and the images already on screen; no fixed pause. */
    async load(address = path) {
      await page.goto(new URL(address, base).href, { waitUntil: 'load', timeout: LOAD_LIMIT_MS });
      await scene.ready();
    },
    async ready() {
      await page.evaluate(installPageTools);
      if (!js) { await page.waitForTimeout(STILL_PAGE_MS); return; }
      await page.evaluate(async (limit) => {
        await Promise.race([document.fonts?.ready, new Promise((done) => { setTimeout(done, limit); })]);
        await globalThis.__sixm.settle();
      }, LOAD_LIMIT_MS);
    },
    settle: (limit) => (js ? page.evaluate((value) => globalThis.__sixm.settle(value), limit) : Promise.resolve()),
    opened: () => page.evaluate(() => globalThis.__opened ?? []),
    close: () => context.close(),
  };
  if (offline) await context.setOffline(true);
  await scene.load();
  return scene;
}

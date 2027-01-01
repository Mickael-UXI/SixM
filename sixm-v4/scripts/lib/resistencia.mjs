/**
 * O que acontece fora das condições ideais: pasta copiada para outro lugar, aberta com dois cliques,
 * letra que demora ou não chega, imagem ausente, título e marca compridos, navegador que nega armazenamento ou recurso opcional,
 * e a pessoa ligando e desligando "menos movimento" com a página aberta.
 */
import { cp, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadScript } from './conferir.mjs';
import { readSite, registry, SKILL } from './estatico.mjs';
import { openScene } from './navegador.mjs';
import { createScript } from './roteiro.mjs';
import { serve } from './servidor.mjs';
import { createReport } from './relato.mjs';

const LANES = 3;
const FOLDER = 'Meu site, cópia nº 2 (ação)';
const FONT_DELAY_MS = 2500;
const WATCH_MS = 400;
const TOGGLES = 3;
const LONG_BRAND = 'Companhia das Encomendas da Serra';
const LONG_TITLE = 'Responsabilidade compartilhada com toda a vizinhança';
/** Losing a file on purpose makes the browser complain about it; anything else is still a problem. */
const others = (errors, lost) => [...new Set(errors)].filter((text) => !lost.test(text) && !/Failed to load resource/.test(text));

const looks = (page) => page.evaluate(() => {
  const tools = globalThis.__sixm;
  const wide = tools.sideways();
  return [...(wide ? [wide] : []), ...tools.cutTexts()];
});
const motion = (page) => page.evaluate(async (time) => {
  const from = globalThis.__frames;
  await new Promise((done) => { setTimeout(done, time); });
  return { loops: globalThis.__sixm.endless().length, frames: globalThis.__frames - from };
}, WATCH_MS);

async function alone(browser, folder, base, report, { name, path, how }) {
  const problems = [];
  const scene = await openScene(browser, base, { path });
  try {
    problems.push(...await scene.page.evaluate(async () => {
      const found = [];
      if (!document.documentElement.classList.contains('js')) found.push('os scripts não iniciaram');
      for (const image of document.images) { image.loading = 'eager'; await image.decode().catch(() => found.push(`imagem não abriu: ${image.getAttribute('src')}`)); }
      // "Reserva" is a font of the device: a machine without it just uses the next one.
      for (const face of document.fonts) if (face.status === 'error' && !/reserva/i.test(face.family)) found.push(`letra não carregou: ${face.family}`);
      if (document.fonts.size && ![...document.fonts].some((face) => face.status === 'loaded')) found.push('nenhuma letra própria carregou');
      return found;
    }), ...scene.errors, ...scene.outside.map((address) => `pediu à internet: ${new URL(address).host}`));
  } finally {
    await scene.close();
  }
  report.list(`${name}: ${how}`, [...new Set(problems)]);
}

async function letters(browser, base, report, name) {
  const lost = /\.woff2?/;
  for (const view of ['computador', 'celular']) {
    const scene = await openScene(browser, base, { view, prepare: (context) => context.route(lost, (route) => route.abort()) });
    try {
      report.list(`${name}: sem as letras próprias`, [...await looks(scene.page), ...others(scene.errors, lost)], { viewport: view });
    } finally {
      await scene.close();
    }
  }
  const late = await openScene(browser, base, { view: 'celular', prepare: (context) => context.route(lost, async (route) => { await new Promise((done) => { setTimeout(done, FONT_DELAY_MS); }); await route.continue().catch(() => {}); }) });
  try {
    const seen = await late.page.evaluate(() => Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? Infinity));
    report.list(`${name}: letra lenta não esconde o texto`, seen < FONT_DELAY_MS ? [] : [`o texto só apareceu aos ${seen} ms`], { viewport: 'celular', observado: `${seen} ms` });
  } finally {
    await late.close();
  }
}

async function pictures(browser, base, report, name) {
  const lost = /\.(?:jpe?g|png|webp|avif)(?:$|\?)/;
  const scene = await openScene(browser, base, { view: 'celular', prepare: (context) => context.route(lost, (route) => route.abort()) });
  try {
    report.list(`${name}: sem as imagens`, [...await looks(scene.page), ...others(scene.errors, lost)], { viewport: 'celular' });
  } finally {
    await scene.close();
  }
}

/** A long headline with a very long word and a long brand, in the place of the sample ones. */
async function longTexts(browser, folder, report, name) {
  const { source } = (await readSite(folder)).main;
  const { marca } = registry.modelos[name];
  const edited = source.replace(/(<strong data-marca>).*?(<\/strong>)/, (all,start,end) => start + LONG_BRAND + end).replaceAll(`>${marca}<`, `>${LONG_BRAND}<`).replace(/(<h1[^>]*>)\s*(?=[^<\s])/, `$1${LONG_TITLE} `);
  if (!edited.includes(LONG_TITLE) || !edited.includes(LONG_BRAND)) throw new Error('não achei onde pôr os textos compridos');
  const server = await serve(folder, { overlay: { 'index.html': edited } });
  try {
    for (const view of ['computador', 'celular', 'celular estreito', 'celular deitado']) {
      const scene = await openScene(browser, server.url, { view });
      try {
        report.list(`${name}: título e marca compridos`, [...await looks(scene.page), ...await scene.page.evaluate(() => globalThis.__sixm.cutTails()), ...scene.errors], { viewport: view });
      } finally {
        await scene.close();
      }
    }
  } finally {
    await server.close();
  }
}

/** The preference changes with the page open, more than once: nothing keeps moving and nothing piles up. */
async function preference(browser, base, report, name) {
  const scene = await openScene(browser, base, {});
  const { page } = scene;
  const problems = [];
  try {
    const first = await motion(page);
    for (let i = 0; i < TOGGLES; i += 1) {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await scene.settle();
      const calm = await motion(page);
      if (calm.loops || calm.frames > 1) problems.push(`com menos movimento ainda há ${calm.loops} animação(ões) e ${calm.frames} quadros de script`);
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await scene.settle();
    }
    const last = await motion(page);
    if (last.loops !== first.loops) problems.push(`animações contínuas: ${first.loops} no começo, ${last.loops} depois de alternar`);
    // One loop draws once per screen refresh; twice as many frames means a second copy is running.
    if (last.frames > first.frames * 1.5 + 6) problems.push(`quadros de script: ${first.frames} no começo, ${last.frames} depois de alternar`);
    report.list(`${name}: ligar e desligar "menos movimento"`, [...new Set([...problems, ...scene.errors])], { observado: `${first.loops} animação(ões), ${first.frames} quadros` });
  } finally {
    await scene.close();
  }
}

/** The main action again, in a browser that refuses storage and lacks optional resources. */
async function refused(browser, folder, base, report, name) {
  const site = await readSite(folder);
  // A site that keeps something on the device has its own scenario for refusal, with the notice it must show.
  const keeps = [...site.pages.values()].some((page) => /localStorage|sessionStorage/.test(page.source));
  if (keeps) report.skip(`${name}: armazenamento negado`, 'coberto pelo roteiro do modelo, no cenário "aparelho que não guarda"');
  const prepare = (context) => context.addInitScript((deny) => {
    if (deny) for (const store of ['localStorage', 'sessionStorage']) Object.defineProperty(window, store, { configurable: true, get() { throw new DOMException('negado', 'SecurityError'); } });
    delete Document.prototype.startViewTransition;
    delete window.AudioContext;
    delete navigator.__proto__.clipboard;
  }, !keeps);
  const own = createReport({ modelo: name, modo: 'recurso negado' });
  const { default: walk } = await loadScript(name);
  await createScript({ browser, folder, base, site, report: own, prepare }).run(name, walk, ['celular']);
  for (const result of own.results) report.add({ ...result, cenario: `${name}, com recursos negados: ${result.cenario}` });
}

export async function checkResistance(browser, report, { names = Object.keys(registry.modelos) } = {}) {
  const work = await mkdtemp(join(tmpdir(), 'sixm-copia-'));
  const line = [...names];
  const one = async (name) => {
    const parent = join(work, name);
    const folder = join(parent, FOLDER);
    await cp(join(SKILL, 'assets', 'modelos', name), folder, { recursive: true });
    const server = await serve(parent);
    const base = new URL(`${encodeURIComponent(FOLDER)}/`, server.url).href;
    try {
      await alone(browser, folder, `${pathToFileURL(folder).href}/`, report, { name, path: 'index.html', how: 'aberto com dois cliques, em pasta com espaço e acento' });
      await alone(browser, folder, base, report, { name, path: '', how: 'publicado numa subpasta' });
      await letters(browser, base, report, name);
      await pictures(browser, base, report, name);
      await longTexts(browser, folder, report, name);
      await preference(browser, base, report, name);
      await refused(browser, folder, base, report, name);
    } catch (error) {
      report.fail(`${name}: resistência`, `parou no meio: ${error.message.split('\n')[0]}`);
    } finally {
      await server.close();
    }
  };
  try {
    await Promise.all(Array.from({ length: LANES }, async () => { while (line.length) await one(line.shift()); }));
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}

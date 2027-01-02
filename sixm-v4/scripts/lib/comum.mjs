/** Conferências que valem para qualquer página, no navegador. */
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { whatsappProblem } from './estatico.mjs';
import { medirTela } from "./acabamento.mjs";
import { VIEWS, openScene } from './navegador.mjs';
import { blend, contrast, decodePng } from './png.mjs';

const MIN_TARGET_PX = 44;
/** How many times the words are photographed again when something came or went meanwhile. */
const MEASURE_ATTEMPTS = 3;
const MIN_OPACITY = 0.9;
/** WCAG 2.x level AA. */
const CONTRAST = { text: 4.5, large: 3, focus: 3 };
const LARGE_PX = 24;
const LARGE_BOLD_PX = 18.66;
/** A letter changes at least this much of its box, by at least this much, when it is really painted. */
const PAINTED = { share: 0.01, change: 24, trace: 6 };
const SCROLL_STEP = 0.55;
const MAX_STEPS = 60;
const MAX_TABS = 160;
const FOCUS_MS = 4000;
/** The limit web.dev calls good for Cumulative Layout Shift. */
const MAX_SHIFT = 0.1;
const NO_TEXT = '*, *::before, *::after { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; transition: none !important; caret-color: transparent !important; } svg text, svg tspan { fill: transparent !important; }';
const FROZEN = '*, *::before, *::after { animation-play-state: paused !important; }';

const parseColor = (text) => {
  const parts = text.match(/[\d.]+/g)?.map(Number) ?? [];
  if (/^color\(srgb/.test(text)) return { rgb: parts.slice(0, 3).map((value) => value * 255), alpha: parts[3] ?? 1 };
  return parts.length >= 3 ? { rgb: parts.slice(0, 3), alpha: parts[3] ?? 1 } : null;
};
/** Works with JavaScript turned off too, when a style tag never reports that it loaded. */
const addStyle = (page, id, content) => page.evaluate(([name, text]) => { const node = document.createElement('style'); node.id = name; node.textContent = text; document.head.append(node); }, [id, content]);
const median = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
const slug = (text) => text.normalize('NFD').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').toLowerCase().slice(0, 60);

/** Saves a picture next to the report and returns its short name. */
export async function shot(scene, out, name, options = {}) {
  if (!out) return null;
  await mkdir(out, { recursive: true });
  const file = `${slug(name)}.png`;
  await writeFile(join(out, file), await scene.page.screenshot({ animations: 'allow', ...options }));
  return file;
}

/**
 * Measures the words on screen by comparing the page with and without them:
 * painted (someone can see it) and contrast (color of the text against the pixels behind it).
 */
export async function measureTexts(scene, selector) {
  let measured = [];
  // A bar that comes or goes between the two photos would be compared with the wrong background: then the measure is repeated.
  for (let attempt = 0; attempt < MEASURE_ATTEMPTS; attempt += 1) {
    const { items, stable } = await photograph(scene, selector ?? null);
    measured = items;
    if (stable) break;
    await scene.settle(900);
  }
  return measured;
}

const wordsOnScreen = (page, selector) => page.evaluate((target) => {
  const root = target ? document.querySelector(target) : document.body;
  return globalThis.__sixm.texts(root ?? document.body).filter(({ rects }) => rects.some(globalThis.__sixm.inViewport));
}, selector);

async function photograph(scene, selector) {
  const { page } = scene;
  const list = await wordsOnScreen(page, selector);
  if (!list.length) return { items: [], stable: true };
  await addStyle(page, 'sixm-freeze', FROZEN);
  const full = decodePng(await page.screenshot({ animations: 'allow' }));
  await addStyle(page, 'sixm-mask', NO_TEXT);
  const bare = decodePng(await page.screenshot({ animations: 'allow' }));
  // Transitions stay off while the colors come back, or the next measure would catch them halfway.
  await addStyle(page, 'sixm-still', '*, *::before, *::after { transition: none !important; }');
  await page.evaluate(() => {
    for (const id of ['sixm-mask', 'sixm-freeze', 'sixm-still']) {
      document.getElementById(id)?.remove();
      document.body.getBoundingClientRect();
    }
  });
  const present = new Set((await wordsOnScreen(page, selector)).map(({ id }) => id));
  const stable = present.size === list.length && list.every(({ id }) => present.has(id));
  const { width, height } = typeof scene.view === 'string' ? VIEWS[scene.view] : scene.view;
  const ratio = full.width / width;

  const items = list.map((item) => {
    const color = parseColor(item.color);
    let seen = 0;
    let total = 0;
    let onScreen = 0;
    let area = 0;
    const ratios = [];
    for (const rect of item.rects) {
      const size = (rect.right - rect.left) * (rect.bottom - rect.top);
      area += size;
      const left = Math.max(0, rect.left);
      const top = Math.max(0, rect.top);
      const right = Math.min(width, rect.right);
      const bottom = Math.min(height, rect.bottom);
      if (right <= left || bottom <= top) continue;
      onScreen += (right - left) * (bottom - top);
      const stepX = Math.max(1 / ratio, (right - left) / 90);
      const stepY = Math.max(1 / ratio, (bottom - top) / 24);
      for (let y = top; y < bottom; y += stepY) {
        for (let x = left; x < right; x += stepX) {
          const px = Math.min(full.width - 1, Math.floor(x * ratio));
          const py = Math.min(full.height - 1, Math.floor(y * ratio));
          const under = bare.at(px, py);
          const over = full.at(px, py);
          total += 1;
          const change = Math.max(Math.abs(over[0] - under[0]), Math.abs(over[1] - under[1]), Math.abs(over[2] - under[2]));
          if (change >= PAINTED.change) seen += 1;
          // Only where letters really are: a bar passing over the words is not their background.
          if (color && change >= PAINTED.trace) ratios.push(contrast(blend(color.rgb, under, color.alpha * item.opacity), under));
        }
      }
    }
    ratios.sort((a, b) => a - b);
    return {
      ...item,
      visible: area ? onScreen / area : 0,
      painted: total > 0 && seen / total >= PAINTED.share,
      contrast: ratios.length && !item.gradient ? median(ratios) : null,
      worst: ratios.length && !item.gradient ? ratios[Math.floor(ratios.length * 0.05)] : null,
      needs: item.size >= LARGE_PX || (item.size >= LARGE_BOLD_PX && item.weight >= 700) ? CONTRAST.large : CONTRAST.text,
    };
  });
  return { items, stable };
}

function judgeContrast(measured, low, unsure) {
  for (const item of measured) {
    if (item.disabled || item.overlapped || !item.painted || item.opacity < MIN_OPACITY) continue;
    if (item.gradient) { unsure.set(item.text, `"${item.text}" usa degradê na letra`); continue; }
    if (item.contrast === null) continue;
    const label = `"${item.text}" ${item.name.split(' ')[0]}`;
    if (item.contrast < item.needs - 0.05) low.set(label, { causa: `contraste baixo em ${label}`, esperado: `${item.needs}`, observado: item.contrast.toFixed(2) });
    else if (item.worst < item.needs - 0.05) unsure.set(label, `${label} passa na média (${item.contrast.toFixed(1)}) e cai a ${item.worst.toFixed(1)} em parte do fundo`);
  }
}

/** Reads the page from top to bottom like a visitor and says which words were never legible. */
async function readPage(scene) {
  const { page } = scene;
  const legible = new Set();
  const known = new Map();
  const low = new Map();
  const unsure = new Map();
  const note = (measured) => {
    for (const item of measured) {
      known.set(item.id, item);
      if (item.visible >= 0.9 && (item.gradient || item.painted) && item.opacity >= MIN_OPACITY) legible.add(item.id);
    }
    judgeContrast(measured, low, unsure);
  };
  const goTo = async (top) => {
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), top);
    await scene.settle(900);
  };
  const { height } = page.viewportSize();
  const total = await page.evaluate(() => document.documentElement.scrollHeight);
  const step = Math.max(height * SCROLL_STEP, total / MAX_STEPS);
  for (let y = 0; y < total; y += step) {
    await goTo(y);
    note(await measureTexts(scene));
  }
  // Words inside shelves that scroll on their own, or that fell between two stops.
  const every = await page.evaluate(() => globalThis.__sixm.texts().map(({ id, text, name }) => ({ id, text, name })));
  const missing = [];
  for (const item of every) {
    if (legible.has(item.id)) continue;
    await page.evaluate((id) => globalThis.__sixm.nodes[id].scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }), item.id);
    await scene.settle(900);
    const measured = await measureTexts(scene);
    note(measured);
    if (!legible.has(item.id) && await page.evaluate((id) => globalThis.__sixm.onFocus(globalThis.__sixm.nodes[id]), item.id)) continue;
    if (!legible.has(item.id)) missing.push(`"${item.text}" ${item.name.split(' ')[0]} não fica legível em nenhum ponto da rolagem`);
  }
  await goTo(0);
  return { missing, low: [...low.values()], unsure: [...unsure.values()], total: every.length };
}

/** Presses Tab from the top and looks at what a keyboard user sees. */
export async function walkWithKeyboard(scene) {
  const { page } = scene;
  await page.evaluate(() => { document.activeElement?.blur(); window.scrollTo({ top: 0, behavior: 'instant' }); });
  const hidden = [];
  const unmarked = [];
  const reached = new Set();
  let previous = null;
  let stuck = null;
  let inFrame = 0;
  for (let i = 0; i < MAX_TABS; i += 1) {
    await page.keyboard.press('Tab');
    await scene.settle(6000);
    // A smooth scroll may begin late on a busy machine; a focus that never comes into view still fails.
    await page.waitForFunction(() => { const node = document.activeElement; return !node || node === document.body || globalThis.__sixm.inViewport(globalThis.__sixm.targetOf(node).getBoundingClientRect()); }, null, { timeout: FOCUS_MS }).catch(() => {});
    await scene.settle();
    const stop = await page.evaluate(() => {
      const tools = globalThis.__sixm;
      const node = document.activeElement;
      if (!node || node === document.body || node === document.documentElement) return null;
      const target = tools.targetOf(node);
      const box = target.getBoundingClientRect();
      const x = Math.min(innerWidth - 1, Math.max(0, (box.left + box.right) / 2));
      const y = Math.min(innerHeight - 1, Math.max(0, (box.top + box.bottom) / 2));
      const hit = tools.hitAt(x, y);
      return { id: tools.idOf(node), frame: node.tagName === 'IFRAME', name: tools.describe(target), onScreen: tools.inViewport(box) && box.width > 0, covered: tools.belongs(hit, target) ? null : tools.describe(hit), box: { x: box.x, y: box.y, width: box.width, height: box.height } };
    });
    if (!stop) break;
    if (stop.id === previous) {
      // Inside a frame the outer page keeps naming the frame while its own controls take each Tab.
      if (stop.frame && inFrame < MAX_TABS) { inFrame += 1; continue; }
      stuck = stop.name;
      break;
    }
    inFrame = 0;
    if (reached.has(stop.id)) break;
    previous = stop.id;
    reached.add(stop.id);
    // What is inside a frame is another page, with its own check.
    if (stop.frame) continue;
    if (!stop.onScreen || stop.covered) { hidden.push(`${stop.name} recebe o foco ${stop.onScreen ? `por baixo de ${stop.covered}` : 'fora da tela'}`); continue; }
    const { width, height } = page.viewportSize();
    const pad = 8;
    const clip = { x: Math.max(0, stop.box.x - pad), y: Math.max(0, stop.box.y - pad) };
    clip.width = Math.min(width, stop.box.x + stop.box.width + pad) - clip.x;
    clip.height = Math.min(height, stop.box.y + stop.box.height + pad) - clip.y;
    if (clip.width < 2 || clip.height < 2) continue;
    const on = decodePng(await page.screenshot({ clip, animations: 'allow', caret: 'hide' }));
    await page.evaluate(() => { globalThis.__focused = document.activeElement; globalThis.__focused.blur(); });
    await scene.settle(500);
    const off = decodePng(await page.screenshot({ clip, animations: 'allow', caret: 'hide' }));
    await page.evaluate(() => globalThis.__focused.focus({ preventScroll: true }));
    let strong = 0;
    for (let y = 0; y < on.height; y += 1) for (let x = 0; x < on.width; x += 1) if (contrast(on.at(x, y), off.at(x, y)) >= CONTRAST.focus) strong += 1;
    // About one pixel around the control is the least that can be noticed.
    if (strong < (on.width + on.height) * 0.9) unmarked.push(`${stop.name} não mostra o foco com contraste de ${CONTRAST.focus} para 1`);
  }
  const lost = stuck ? [] : await page.evaluate((seen) => {
    const tools = globalThis.__sixm;
    return tools.controls().filter((node) => node.matches('a, button, select, summary, textarea') && node.tabIndex >= 0 && !node.matches(':disabled') && !seen.includes(tools.idOf(node))).map((node) => `${tools.describe(node)} não é alcançado com Tab`);
  }, [...reached]);
  return { hidden, unmarked, lost: reached.size >= MAX_TABS ? [] : lost, stuck, stops: reached.size };
}

/** Follows every in-page link and checks that its destination is really on screen. */
async function followAnchors(scene) {
  const { page } = scene;
  const problems = [];
  const addresses = await page.evaluate(() => {
    const seen = new Set();
    for (const node of globalThis.__sixm.controls().filter((item) => item.matches('a[href^="#"]') && item.hash.length > 1)) {
      const address = node.getAttribute('href');
      if (seen.has(address) || !globalThis.__sixm.reach(node)?.middle) continue;
      seen.add(address);
      node.dataset.sixmLink = address;
    }
    return [...seen];
  });
  for (const address of addresses) {
    const link = page.locator(`a[data-sixm-link="${address}"]`);
    if (!(await link.isVisible())) continue;
    try { await link.click(); } catch { problems.push(`o link para ${address} não aceita clique`); continue; }
    await scene.settle(6000);
    const problem = await page.evaluate((id) => {
      const tools = globalThis.__sixm;
      const target = document.getElementById(id);
      if (!target) return 'não existe na página aberta';
      if (!tools.rendered(target)) return 'está escondido';
      const box = target.getBoundingClientRect();
      if (box.bottom <= 0 || box.top >= innerHeight) return 'não aparece na tela depois do clique';
      const title = target.matches('h1, h2, h3') ? target : target.querySelector('h1, h2, h3');
      if (!title || !tools.rendered(title) || tools.readerOnly(title)) return null;
      const head = title.getBoundingClientRect();
      if (head.top < 0 && head.bottom < innerHeight / 2) return 'para com o título acima da tela';
      if (head.top >= innerHeight || head.top < 0) return null;
      const hit = tools.hitAt(Math.min(innerWidth - 1, head.left + Math.min(20, head.width / 2)), head.top + head.height / 2);
      return tools.belongs(hit, title) || hit?.contains(title) ? null : `para com o título por baixo de ${tools.describe(hit)}`;
    }, decodeURIComponent(address.slice(1)));
    if (problem) problems.push(`${address} ${problem}`);
  }
  return { problems, count: addresses.length };
}

/** Every address the page is offering now, including the ones written by scripts. */
export async function checkLinks(scene, declared) {
  const links = await scene.page.evaluate(() => ({
    all: [...document.querySelectorAll('a[href]')].map((node) => ({ href: node.href, blank: node.target === '_blank', rel: node.rel })),
    dead: globalThis.__sixm.controls().filter((node) => node.tagName === 'A' && ['', '#'].includes(node.getAttribute('href') ?? '')).map((node) => globalThis.__sixm.describe(node)),
  }));
  const opened = await scene.opened().catch(() => []);
  const problems = [...links.all.map(({ href }) => href), ...opened].map((href) => whatsappProblem(href, declared)).filter(Boolean);
  problems.push(...links.dead.map((name) => `${name} não leva a lugar nenhum`));
  return [...new Set(problems)];
}

/** Clicks each kind of button on a fresh page. Changing only its own attribute is not a result. */
async function pressButtons(scene, base) {
  const { page } = scene;
  const problems = [];
  const doubts = [];
  const list = await page.evaluate(() => {
    const seen = new Set();
    return globalThis.__sixm.controls().filter((node) => node.matches('button, [role="button"], summary') && !node.matches(':disabled') && node.getAttribute('aria-disabled') !== 'true').map((node) => {
      const path = [];
      for (let at = node; at && at !== document.body; at = at.parentElement) path.unshift(`${at.tagName.toLowerCase()}:nth-child(${[...at.parentElement.children].indexOf(at) + 1})`);
      const kind = `${node.tagName}.${node.className}|${Object.keys(node.dataset).join()}|${node.type}|${node.dataset.acao ?? ''}|${node.form ? node.form.id : ''}`;
      const repeated = seen.has(kind);
      seen.add(kind);
      return { selector: `body > ${path.join(' > ')}`, name: globalThis.__sixm.describe(node), repeated, pressed: node.getAttribute('aria-pressed') === 'true' };
    });
  });
  for (const { selector, name, repeated, pressed } of list) {
    if (repeated || pressed) continue;
    await scene.load(new URL(page.url()).pathname + new URL(page.url()).search);
    const button = page.locator(selector);
    if (!(await button.count()) || !(await button.isVisible())) continue;
    await button.scrollIntoViewIfNeeded();
    await scene.settle();
    const box = await button.boundingBox();
    const look = async () => ({ words: await page.evaluate(() => globalThis.__sixm.signature()), opened: (await scene.opened()).length, picture: decodePng(await page.screenshot({ animations: 'allow', caret: 'hide' })) });
    const before = await look();
    try { await button.click(); } catch { problems.push(`${name} não aceita clique`); continue; }
    await page.mouse.move(1, 1);
    if (!page.url().startsWith(base)) { await scene.load('/'); continue; }
    await page.evaluate(() => document.activeElement?.blur()).catch(() => {});
    await scene.settle();
    const after = await look();
    if (after.words !== before.words || after.opened !== before.opened) continue;
    let elsewhere = 0;
    let own = 0;
    for (let y = 0; y < after.picture.height; y += 2) {
      for (let x = 0; x < after.picture.width; x += 2) {
        const a = before.picture.at(x, y);
        const b = after.picture.at(x, y);
        if (Math.max(...a.map((value, i) => Math.abs(value - b[i]))) < PAINTED.change) continue;
        if (box && x >= box.x - 4 && x <= box.x + box.width + 4 && y >= box.y - 4 && y <= box.y + box.height + 4) own += 1;
        else elsewhere += 1;
      }
    }
    if (elsewhere > 40) continue;
    if (own > 10) doubts.push(`clicar em ${name} só mudou o próprio botão: confira se o efeito aconteceu`);
    else problems.push(`clicar em ${name} não mudou nada visível`);
  }
  return { problems, doubts };
}

const MODES = [
  { name: 'computador', view: 'computador' },
  { name: 'celular', view: 'celular' },
  { name: '360 px', view: {width:360,height:800,touch:true} },
  { name: 'celular estreito', view: 'celular estreito' },
  { name: 'celular deitado', view: 'celular deitado' },
  { name: 'sem movimento', view: 'computador', reduced: true },
  { name: 'sem movimento no celular', view: 'celular', reduced: true },
  { name: 'sem JavaScript', view: 'computador', js: false },
  { name: 'sem JavaScript no celular', view: 'celular', js: false },
];
/** Only for pages that change with the device: `prefers-color-scheme` in the styles. */
const DARK = { name: 'aparelho no modo escuro', view: 'celular', dark: true };
const MATRIX = [768, 1024, 1440, 1920, 3840].map((width) => ({ name: `${width} px`, view: { width, height: width < 500 ? 800 : Math.min(2160, Math.round(width * 0.62)), touch: width < 800 } }))
  // 200% zoom of a 1280 px window gives the page half the room.
  .concat({ name: 'ampliado a 200%', view: { width: 640, height: 400 }, scale: 2 });

async function checkMode(browser, base, path, mode, report, { out, engine, phone, group }) {
  const extra = { viewport: mode.name };
  const scripted = mode.js !== false;
  const touch = (typeof mode.view === 'string' ? VIEWS[mode.view] : mode.view).touch ?? false;
  const scene = await openScene(browser, base, { ...mode, path, engine });
  const { page } = scene;
  const label = `${group}${mode.name}`;
  try {
    const top = await shot(scene, out, `${label} topo`);
    const wide = await page.evaluate(() => globalThis.__sixm.sideways());
    report.list('sem rolagem lateral', wide ? [wide] : [], { ...extra, evidencia: wide ? top : null });

    const tela=await page.evaluate(medirTela);
    report.list('largura por seção',tela.falhas.filter(x=>x.regra===13).map(x=>x.elemento+' · '+x.motivo),{...extra,observado:tela.secoes.length+' seções',evidencia:top});
    for(const x of tela.falhas.filter(x=>x.regra!==13))report.manual('acabamento '+x.regra,x.elemento+' · '+x.motivo,extra);
    const read = await readPage(scene);
    report.list('todo texto pode ser lido', read.missing, { ...extra, observado: `${read.total} textos` });
    report.list('contraste do texto', read.low, extra);
    for (const doubt of read.unsure) report.manual('contraste do texto', doubt, { ...extra, evidencia: top });
    report.list('textos inteiros', await page.evaluate(() => [...globalThis.__sixm.cutTexts(), ...globalThis.__sixm.cutTails()]), extra);

    const controls = await page.evaluate((options) => globalThis.__sixm.checkControls(options), { minimum: MIN_TARGET_PX, touch });
    const evidence = controls.covered.length ? await shot(scene, out, `${label} coberto`) : null;
    report.list('nada cobre botões, campos e links', controls.covered, { ...extra, evidencia: evidence });
    report.list('botões, campos e links têm nome', controls.nameless, extra);
    report.list('o nome falado contém o texto do botão', controls.mute, extra);
    report.list('nenhuma caixa rola por dentro sem barra', await page.evaluate(() => globalThis.__sixm.shifted()), extra);
    if (touch) report.list(`alvos de toque de ${MIN_TARGET_PX} px`, controls.small, extra);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));

    if (scripted) {
      await scene.settle();
      const moving = await page.evaluate(() => ({ count: globalThis.__sixm.endless().length, pause: [...document.querySelectorAll('button')].some((node) => /paus|parar|stop/i.test(node.textContent + (node.getAttribute('aria-label') ?? ''))) }));
      if (mode.reduced) report.list('respeita o pedido de menos movimento', moving.count ? [`${moving.count} animação(ões) contínua(s) continuam`] : [], extra);
      else if (moving.count && !moving.pause) report.manual('movimento contínuo', `${moving.count} animação(ões) sem fim e nenhum botão de pausa`, extra);
    } else {
      const inert = await page.evaluate(() => globalThis.__sixm.controls().filter((node) => node.matches('button, [role="button"]') && !node.matches('form[action] button, details button, [popovertarget], [commandfor]')).map((node) => `${globalThis.__sixm.describe(node)} aparece e não funciona`));
      report.list('nenhum botão morto sem JavaScript', inert, extra);
    }
    await page.screenshot({ fullPage: true, animations: 'allow' }).then(async (image) => { if (out) await writeFile(join(out, `${slug(`${label} inteira`)}.png`), image); });

    if (mode.name === 'computador' || mode.name === 'celular') {
      if (scripted) report.list('links desta página chegam ao destino', (await followAnchors(scene)).problems, extra);
      report.list('endereços gerados', await checkLinks(scene, phone), extra);
    }
    if (mode.name === 'computador' && scripted) {
      await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
      await scene.settle();
      const frames = await page.evaluate(async () => { const from = globalThis.__frames; await new Promise((done) => { setTimeout(done, 500); }); return globalThis.__frames - from; });
      if (frames > 5) report.manual('descanso no fim da página', `um script continua desenhando (${frames} quadros em meio segundo) com a página parada`, extra);
      else report.pass('descanso no fim da página', extra);
    }
  } finally {
    report.list('sem erros nem arquivos faltando', [...new Set(scene.errors)], extra);
    await scene.close();
  }
}

/** Keyboard and mouse, each on a page nobody touched yet. */
async function checkKeyboard(browser, base, path, report, { engine }) {
  const scene = await openScene(browser, base, { path, engine });
  const extra = { viewport: 'computador' };
  try {
    const keys = await walkWithKeyboard(scene);
    report.list('teclado: o foco não prende', keys.stuck ? [`o Tab não sai de ${keys.stuck}`] : [], extra);
    report.list('teclado: tudo é alcançado', keys.lost, { ...extra, observado: `${keys.stops} paradas` });
    report.list('teclado: foco à vista', [...keys.hidden, ...keys.unmarked], extra);
  } finally {
    await scene.close();
  }
}

async function checkHover(browser, base, path, report, { engine }) {
  const scene = await openScene(browser, base, { path, engine });
  const extra = { viewport: 'computador' };

  const { page } = scene;
  const low = new Map();
  const unsure = new Map();
  const kinds = await page.evaluate(() => {
    const seen = new Set();
    return globalThis.__sixm.controls().filter((node) => {
      const kind = `${node.tagName}.${node.getAttribute('class')}.${node.parentElement.getAttribute('class')}`;
      if (!node.matches('a, button, label') || seen.has(kind)) return false;
      seen.add(kind);
      return true;
    }).slice(0, 24).map((node, i) => { node.dataset.sixmHover = i; return i; });
  });
  for (const i of kinds) {
    const target = page.locator(`[data-sixm-hover="${i}"]`);
    try { await target.hover({ timeout: 1500 }); } catch { continue; }
    await scene.settle(500);
    judgeContrast(await measureTexts(scene, `[data-sixm-hover="${i}"]`), low, unsure);
  }
  await page.mouse.move(0, 0);
  report.list('contraste com o mouse em cima', [...low.values()], extra);
  for (const doubt of unsure.values()) report.manual('contraste com o mouse em cima', doubt, extra);
  await scene.close();
}

/** With a weak connection the page is painted in pieces: what was already read must not be pushed around. */
async function checkArrival(browser, base, path, view, report) {
  const scenario = 'a página não pula enquanto carrega';
  let scene;
  try {
    scene = await openScene(browser, base, { path, view, slow: true });
  } catch (error) {
    report.manual(scenario, `não terminou de carregar com a internet lenta: ${error.message.split('\n')[0]}`, { viewport: view });
    return;
  }
  try {
    const moves = await scene.page.evaluate(() => globalThis.__moves);
    const total = moves.reduce((sum, { value }) => sum + value, 0);
    const [worst] = moves.toSorted((a, b) => b.value - a.value);
    report.list(scenario, total > MAX_SHIFT ? [`deslocamento de ${total.toFixed(2)}: ${[...new Set(worst.nodes)].slice(0, 4).join(', ')} mudou de lugar`] : [], { viewport: view, esperado: `até ${MAX_SHIFT}`, observado: total.toFixed(3) });
  } finally {
    await scene.close();
  }
}

/** Colors only: the whole page from top to bottom and, when given, the screen that `open` leaves on. */
export async function checkColors(browser, base, path, { view = 'celular', at, dark, open } = {}) {
  const scene = await openScene(browser, base, { path, view, at, dark, reduced: true });
  try {
    const { low, unsure, missing } = await readPage(scene);
    const measured = new Map();
    const doubts = new Map();
    if (open) {
      await open(scene);
      await scene.settle();
      judgeContrast(await measureTexts(scene), measured, doubts);
    }
    return { low: [...missing, ...low, ...measured.values()], unsure: [...unsure, ...doubts.values()], errors: scene.errors };
  } finally {
    await scene.close();
  }
}

/** Runs the modes a few at a time: each has its own context, so they do not touch each other. */
export async function checkCommon(browser, base, path, report, { out, engine, phone, matrix = false, dark = false, group = '', parallel = 4, press = true, modes } = {}) {
  const queue = [...MODES, ...(dark ? [DARK] : []), ...(matrix ? MATRIX : [])].filter(({ name }) => !modes || modes.includes(name)).map((mode) => () => checkMode(browser, base, path, mode, report, { out, engine, phone, group }));
  if (!modes || modes.includes('computador')) {
    queue.unshift(() => checkKeyboard(browser, base, path, report, { engine }));
    queue.push(() => checkHover(browser, base, path, report, { engine }));
  }
  // Only Chromium measures layout shifts.
  if (!engine || engine === 'chromium') for (const view of ['computador', 'celular']) if (!modes || modes.includes(view)) queue.push(() => checkArrival(browser, base, path, view, report));
  if (press && (!modes || modes.includes('computador'))) {
    queue.push(async () => {
      const scene = await openScene(browser, base, { path, engine });
      try {
        const { problems, doubts } = await pressButtons(scene, base);
        report.list('cada botão faz algo que se vê', problems, { viewport: 'computador' });
        for (const doubt of doubts) report.manual('cada botão faz algo que se vê', doubt, { viewport: 'computador' });
        report.list('sem erros ao clicar', [...new Set(scene.errors)], { viewport: 'computador' });
      } finally {
        await scene.close();
      }
    });
  }
  const worker = async () => {
    while (queue.length) {
      const task = queue.shift();
      try { await task(); } catch (error) { report.fail('a conferência terminou', `parou no meio: ${error.message.split('\n')[0]}`); }
    }
  };
  await Promise.all(Array.from({ length: parallel }, worker));
}

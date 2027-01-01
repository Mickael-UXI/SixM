/**
 * Apoio dos roteiros. Um roteiro usa o site como um visitante e compara o resultado com contas
 * feitas aqui, a partir dos dados escritos no HTML, sem reaproveitar o script da página.
 *
 *   export default async function (t) {}             confere qualquer site feito com o modelo
 *   export const variacoes = [{ nome, editar, conferir }]   casos-limite do próprio modelo (test-all)
 */
import { join } from 'node:path';
import { centsIn, readWhatsapp, whatsappProblem } from './estatico.mjs';
import { shot } from './comum.mjs';
import { openScene } from './navegador.mjs';
import { serve } from './servidor.mjs';

export { centsIn };
/** Isole o preço localizado na linha de uma mensagem. A validação de rótulos continua estrita. */
export function totalInMessage(text) {
  const match=String(text).match(/(?:^|\n)(?:Total(?: dos produtos)?|Subtotal):[ \t]*([^\n]+?)(?:\.(?:[ \t]+Frete[^\n]*)?)?$/i);
  return match?centsIn(match[1]):null;
}
export function serviceInMessage(text) {
  const match=String(text).match(/\((?:\d+\s*min|\d+h(?:\d+)?)\s*,\s*([^)\n]+)\)/i);
  return match?centsIn(match[1]):null;
}
/** Both ways a visitor comes: finger on a phone, mouse and keyboard on a computer. */
export const BOTH = ['celular', 'computador grande'];
/** Pages answer at once; this only covers a slow machine. */
const APPEAR_MS = 3000;
const squeeze = (text) => String(text ?? '').replace(/[\u00a0\u202f\s]+/g, ' ').trim();
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/* ---------- time of the business, computed apart from the page ---------- */
export const toMinutes = (text) => { const [h, m = '0'] = text.split(':'); return Number(h) * 60 + Number(m); };
/** A shift that ends before it starts goes past midnight. */
export const shifts = (text) => (text ?? '').split(/\s+/).filter(Boolean).map((part) => part.split('-').map(toMinutes)).map(([from, to]) => [from, to < from ? to + 1440 : to]);
export const dayAfter = (date, days) => new Date(Date.parse(`${date}T12:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
export const weekdayOf = (date) => new Date(`${date}T12:00:00Z`).getUTCDay();
/** The instant in which the wall clock of `zone` shows that date and time. */
export function instantAt(date, minutes, zone) {
  const guess = Date.parse(`${date}T00:00:00Z`) + minutes * 60_000;
  const shown = new Date(new Date(guess).toLocaleString('en-US', { timeZone: zone })).getTime();
  const plain = new Date(new Date(guess).toLocaleString('en-US', { timeZone: 'UTC' })).getTime();
  return new Date(guess - (shown - plain)).toISOString();
}

/**
 * Follows every live region frame by frame. A screen reader only reads a change in a region it already
 * knew, so "ready" is false when the region appears with the text inside. An alert speaks either way.
 */
function followRegions() {
  const known = new Map();
  const list = [];
  globalThis.__heard = list;
  const exposed = (node) => {
    const modal = [...document.querySelectorAll('dialog:modal')].at(-1);
    return node.checkVisibility({ visibilityProperty: true }) && !node.closest('[aria-hidden="true"], [inert]') && (!modal || modal.contains(node));
  };
  const look = () => {
    if (globalThis.__heard !== list) return;
    for (const node of document.querySelectorAll('[role="status"], [role="alert"], [aria-live="polite"], [aria-live="assertive"]')) {
      const now = { on: exposed(node), text: node.textContent.replace(/\s+/g, ' ').trim() };
      const before = known.get(node);
      if (before && now.on && now.text && (now.text !== before.text || !before.on)) list.push({ text: now.text, ready: before.on || node.getAttribute('role') === 'alert' });
      known.set(node, now);
    }
    requestAnimationFrame(look);
  };
  look();
}

export function createScript({ browser, folder, base, site, report, out, engine, prepare }) {
  const phone = site.phone;
  let count = 0;

  function tools(view, url, declared) {
    const extra = { viewport: view };
    const t = {
      view, phone: declared,
      base: url,
      ok(cenario, condition, { esperado, observado, scene } = {}) {
        if (condition) report.pass(cenario, extra);
        else report.fail(cenario, 'o resultado não foi o esperado', { ...extra, esperado, observado });
        if (!condition && scene) t.keep(scene, cenario);
        return Boolean(condition);
      },
      equal(cenario, observado, esperado, scene) {
        const good = same(observado, esperado);
        report.add({ ...extra, cenario, estado: good ? 'aprovado' : 'reprovado', causa: good ? null : 'o resultado não foi o esperado', esperado, observado });
        return good;
      },
      /** A required piece: its absence is a failure, never a reason to skip. */
      need(cenario, found) {
        if (!found) report.fail(cenario, 'não está na página; se a interação saiu de propósito, apague data-modelo do <html>', extra);
        return Boolean(found);
      },
      skip: (cenario, causa) => report.skip(cenario, causa, extra),
      manual: (cenario, causa) => report.manual(cenario, causa, extra),
      keep: (scene, name) => { count += 1; return shot(scene, out, `${site.models.join('-')} ${view} ${count} ${name}`).catch(() => null); },

      /** Data as written in the HTML, read without running the page scripts. */
      async read(collect, value) {
        const scene = await openScene(browser, url, { js: false, engine, prepare });
        try { return await scene.page.evaluate(collect, value); } finally { await scene.close(); }
      },
      async open(options = {}) {
        const scene = await openScene(browser, url, { view, engine, prepare, ...options });
        const { page } = scene;
        const find = (target) => (typeof target === 'string' ? page.locator(target).first() : target);
        Object.assign(scene, {
          find,
          /** Touch or click like a visitor. A button that only says it is off (aria-disabled) can still be pressed. */
          press: async (target) => {
            const node = find(target);
            await node.waitFor({ state: 'visible', timeout: APPEAR_MS }).catch(async () => { throw new Error(`${await node.count() ? 'não está à vista' : 'não existe na página'}: ${typeof target === 'string' ? target : node.toString().replace(/^locator\(|\)(?:\.first\(\))?$/g, '')}`); });
            const options = await node.getAttribute('aria-disabled') === 'true' ? { force: true } : {};
            await (scene.touch ? node.tap(options) : node.click(options));
            await scene.settle();
          },
          text: async (target) => squeeze(await find(target).innerText()),
          shows: (target) => find(target).isVisible(),
          all: (selector, collect, value) => page.locator(selector).evaluateAll(collect, value),
          focused: () => page.evaluate(() => { const node = document.activeElement; return node && node !== document.body ? node.id || node.getAttribute('aria-label') || node.textContent.trim() : ''; }),
          /** Address of a contact link, checked and decoded once. Nothing is opened. */
          message: async (target) => {
            const href = typeof target === 'string' && /^(?:https?|whatsapp):/.test(target) ? target : await find(target).getAttribute('href');
            const problem = whatsappProblem(href ?? '', declared);
            return { problem: href ? problem : 'link sem endereço', text: readWhatsapp(href ?? '')?.message ?? '' };
          },
          tick: async (iso) => { await page.clock.setFixedTime(new Date(iso)); await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await scene.settle(); },
          end: async () => {
            const errors = [...new Set(scene.errors)];
            await scene.close();
            return errors;
          },
        });
        return scene;
      },
      /** The step has to be told to a screen reader: "wanted" shows up in a live region that was ready. */
      async announces(cenario, scene, wanted, step) {
        await scene.page.evaluate(followRegions);
        await scene.page.evaluate(() => new Promise((done) => { requestAnimationFrame(() => requestAnimationFrame(done)); }));
        await step();
        const said = (text) => globalThis.__heard.some((item) => item.ready && item.text.includes(text));
        await scene.page.waitForFunction(said, wanted, { timeout: APPEAR_MS }).catch(() => {});
        const heard = await scene.page.evaluate(() => { const list = globalThis.__heard; globalThis.__heard = null; return list; });
        const good = heard.some(({ text, ready }) => ready && text.includes(wanted));
        const late = heard.some(({ text }) => text.includes(wanted));
        if (good) report.pass(`${cenario}: avisa o leitor de tela`, extra);
        else report.fail(`${cenario}: avisa o leitor de tela`, late ? 'o aviso aparece já escrito; a região precisa estar na página antes do texto' : 'nenhuma região role="status" mudou', { ...extra, esperado: wanted, observado: heard.map(({ text }) => text) });
        return good;
      },
      /** One scene from start to finish: errors of the page count, and it always closes. */
      async visit(cenario, options, steps) {
        const scene = await t.open(options);
        try {
          await steps(scene);
        } catch (error) {
          await t.keep(scene, cenario);
          report.fail(cenario, `não deu para terminar: ${error.message.split('\n').slice(0, 2).join(' ')}`, extra);
        } finally {
          const errors = await scene.end();
          const wanted = options?.accept ? errors.filter((text) => !options.accept.test(text)) : errors;
          if (wanted.length) report.fail(`${cenario}: sem erros`, wanted[0], extra);
        }
      },
    };
    return t;
  }

  const guard = async (name, view, task) => {
    try { await task(); } catch (error) { report.fail(name, `o roteiro parou: ${error.message.split('\n')[0]}`, { viewport: view }); }
  };
  return {
    run: (name, script, views = BOTH) => Promise.all(views.map((view) => guard(`roteiro ${name}`, view, () => script(tools(view, base, phone))))),
    /** Runs each variation on a copy in memory; the folder on disk is never touched. */
    async variations(name, list, source, { parallel = 4 } = {}) {
      const queue = list.flatMap((item) => (item.telas ?? ['computador']).map((view) => ({ item, view })));
      const worker = async () => {
        while (queue.length) {
          const { item, view } = queue.shift();
          await guard(`${name}: ${item.nome}`, view, async () => {
            const edited = item.editar ? item.editar(source) : source;
            if (item.editar && edited === source) throw new Error('a variação não mudou nada no HTML');
            const server = await serve(folder, { overlay: { 'index.html': edited, ...(item.arquivos ?? {}) } });
            const declared = (edited.match(/data-whatsapp="(\d*)"/) ?? [])[1] ?? phone;
            const t = tools(view, server.url, declared);
            const named = Object.create(t, { ok: { value: (cenario, ...rest) => t.ok(`${item.nome}: ${cenario}`, ...rest) }, equal: { value: (cenario, ...rest) => t.equal(`${item.nome}: ${cenario}`, ...rest) } });
            try { await item.conferir(named); } finally { await server.close(); }
          });
        }
      };
      await Promise.all(Array.from({ length: parallel }, worker));
    },
  };
}

export const scriptFile = (name) => join('..', 'roteiros', `${name}.mjs`);
/** Swaps text and fails when it was not there, so a variation never tests the untouched page by mistake. */
export const swap = (source, from, to) => {
  const next = typeof from === 'string' ? source.replace(from, () => to) : source.replace(from, to);
  if (next === source) throw new Error(`trecho não encontrado: ${String(from).slice(0, 60)}`);
  return next;
};

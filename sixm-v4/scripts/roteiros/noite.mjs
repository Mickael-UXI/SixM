/** Efeitos sobre a página: menu, camadas, pausa, música, título e falha isolada de um arquivo. */
import { swap } from '../lib/roteiro.mjs';

const readPage = (t) => t.read(() => ({
  title: document.querySelector('h1')?.textContent.replace(/\s+/g, ' ').trim() ?? '',
  menu: document.querySelector('[data-menu]') ? [...document.querySelectorAll(`#${document.querySelector('[data-menu]').getAttribute('aria-controls')} a`)].map((link) => link.textContent.trim()) : [],
  stack: Boolean(document.querySelector('[data-stack]')), open: Boolean(document.querySelector('[data-stack-open]')),
  pause: Boolean(document.querySelector('[data-pausar]')), music: Boolean(document.querySelector('[data-music]')),
  steps: document.querySelectorAll('[data-steps] > *').length,
  main: document.querySelector('main a.btn-launch')?.textContent.trim() ?? '',
}));
const titleFits = (scene) => scene.page.evaluate(() => {
  const title = document.querySelector('h1');
  const box = title.getBoundingClientRect();
  const words = [...title.querySelectorAll('.focus-word')].map((node) => node.getBoundingClientRect());
  return box.left >= -1 && box.right <= window.innerWidth + 1 && words.every((word) => word.left >= -1 && word.right <= window.innerWidth + 1);
});
const spoken = (scene) => scene.page.evaluate(() => document.querySelector('h1').textContent.replace(/\s+/g, ' ').trim());
/** The page is still a page: headline, main button and text in place. */
async function checkWhole(t, scene, name, page) {
  t.equal(`${name}: título inteiro`, await spoken(scene), page.title, scene);
  t.ok(`${name}: título cabe na tela`, await titleFits(scene), { scene });
  if (page.main) t.ok(`${name}: botão principal à vista`, await scene.page.locator('main a.btn-launch').first().isVisible() && await scene.page.evaluate(() => { const box = document.querySelector('main a.btn-launch').getBoundingClientRect(); return document.querySelector('main a.btn-launch').contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)); }), { scene });
}

export default async function (t) {
  const page = await readPage(t);
  if (!t.need('título principal', page.title)) return;
  await t.visit('ao abrir', {}, async (scene) => {
    await checkWhole(t, scene, 'ao abrir', page);
    t.equal('nenhum som nem arquivo de som sem pedido', await scene.page.evaluate(() => performance.getEntriesByType('resource').filter(({ name }) => name.includes('music.js')).length), 0);
    // At every stop, whatever is on screen has to show up on its own.
    t.equal('nada fica escondido na rolagem', await scene.page.evaluate(async () => {
      const LIMIT_MS = 3000;
      const hidden = () => [...document.querySelectorAll('.waiting')].filter((node) => { const box = node.getBoundingClientRect(); return box.bottom > 40 && box.top < window.innerHeight - 40; });
      const stuck = new Set();
      for (let y = 0; y < document.documentElement.scrollHeight; y += window.innerHeight * 0.6) {
        window.scrollTo({ top: y, behavior: 'instant' });
        const until = performance.now() + LIMIT_MS;
        do await new Promise((done) => { setTimeout(done, 30); }); while (hidden().length && performance.now() < until);
        for (const node of hidden()) stuck.add(node.textContent.trim().slice(0, 40));
      }
      return [...stuck];
    }), [], scene);
  });

  if (page.menu.length) {
    const button = '[data-menu]';
    await t.visit('menu', {}, async (scene) => {
      if (!await scene.shows(button)) { t.equal('na tela larga, os links ficam à vista', await scene.all('header nav a', (list) => list.filter((link) => link.offsetParent).length), page.menu.length, scene); return; }
      await scene.press(button);
      t.equal('abre', await scene.find(button).getAttribute('aria-expanded'), 'true', scene);
      t.equal('todos os links à vista', await scene.all('header nav a', (list) => list.filter((link) => { const box = link.getBoundingClientRect(); return link.offsetParent && box.bottom <= window.innerHeight; }).length), page.menu.length, scene);
      await scene.page.keyboard.press('Escape');
      await scene.settle();
      t.equal('Escape fecha e devolve o foco', [await scene.find(button).getAttribute('aria-expanded'), await scene.page.evaluate(() => 'menu' in document.activeElement.dataset)], ['false', true]);
      await scene.page.keyboard.press('Enter');
      await scene.settle();
      await scene.page.keyboard.press('Tab');
      t.equal('o Tab seguinte chega ao primeiro link', await scene.focused(), page.menu[0], scene);
      await scene.press(scene.page.locator('header nav a').last());
      t.equal('escolher um link fecha o menu', await scene.find(button).getAttribute('aria-expanded'), 'false');
    });
  } else t.skip('menu', 'este site não tem menu');

  if (page.stack) {
    await t.visit('camadas', {}, async (scene) => {
      if (page.open) {
        await scene.press('[data-stack-open]');
        t.ok('o botão abre', /Fechar/.test(await scene.text('[data-stack-open]')), { scene });
        await scene.press('[data-stack-open]');
      }
      const turned = await scene.page.evaluate(async () => {
        const stage = document.querySelector('.stack-stage');
        const world = document.querySelector('.stack-world');
        stage.setPointerCapture = () => {};
        const box = stage.getBoundingClientRect();
        const send = (type, x) => stage.dispatchEvent(new PointerEvent(type, { pointerId: 3, pointerType: 'touch', clientX: box.x + x, clientY: box.y + 40, bubbles: true }));
        const angle = () => Number(world.style.transform.match(/rotateZ\(([-\d.]+)deg/)?.[1] ?? 0);
        const before = angle();
        send('pointerdown', 20); for (let x = 40; x <= 220; x += 20) send('pointermove', x); send('pointerup', 220);
        const until = performance.now() + 4000;
        while (Math.abs(angle() - before) <= 15 && performance.now() < until) await new Promise((done) => { setTimeout(done, 30); });
        return Math.abs(angle() - before);
      });
      t.ok('arrastar gira', turned > 15, { observado: turned, scene });
      if (page.open) t.ok('arrastar não conta como clique', /Abrir/.test(await scene.text('[data-stack-open]')), { scene });
    });
  } else t.skip('camadas', 'este site não tem a cena de camadas');

  if (page.pause) {
    await t.visit('pausar', {}, async (scene) => {
      await scene.press('[data-pausar]');
      const frames = await scene.page.evaluate(async () => { const before = globalThis.__frames; await new Promise((done) => { setTimeout(done, 500); }); return globalThis.__frames - before; });
      t.ok('nada continua desenhando', frames <= 3, { esperado: 'até 3 quadros', observado: frames, scene });
      t.equal('o botão diz como voltar', /Retomar/.test(await scene.text('[data-pausar]')), true);
      await scene.press('[data-pausar]');
      const again = await scene.page.evaluate(() => globalThis.__frames);
      const moved = await scene.page.waitForFunction((from) => globalThis.__frames - from > 3, again, { timeout: 5000 }).then(() => true, () => false);
      t.ok('retomar volta a mover', moved, { esperado: 'mais de 3 quadros em até 5 s', scene });
    });
  } else t.manual('pausar', 'há movimento contínuo e nenhum botão de pausa: confira se algum efeito passa de cinco segundos');

  if (page.music) {
    await t.visit('música', {}, async (scene) => {
      const button = scene.page.locator('[data-music]').first();
      if (!await button.isVisible()) { t.skip('música nesta tela', 'o botão não aparece nesta largura'); return; }
      t.equal('começa desligada', await button.getAttribute('aria-pressed'), 'false');
      await scene.press(button);
      await scene.page.waitForFunction(() => document.querySelector('[data-music]').hidden || document.querySelector('[data-music]').getAttribute('aria-pressed') === 'true');
      if (await button.isHidden()) { t.ok('sem áudio no navegador, o botão some', true); return; }
      t.ok('o som existe, não só o botão', await scene.page.evaluate(() => typeof window.ambient?.level === 'function'));
      await scene.press(button);
      await scene.page.waitForFunction(() => document.querySelector('[data-music]').getAttribute('aria-pressed') === 'false');
      t.ok('desliga', true);
    });
    const mute = (context) => context.addInitScript(() => { AudioContext.prototype.resume = () => new Promise(() => {}); });
    await t.visit('aparelho sem saída de som', { prepare: mute }, async (scene) => {
      const button = scene.page.locator('[data-music]').first();
      if (!await button.isVisible()) return;
      await scene.press(button);
      await button.waitFor({ state: 'hidden' });
      t.ok('sem som, o botão some em vez de ficar mudo', true);
    });
  }

  await t.visit('ligar e desligar duas vezes', {}, async (scene) => {
    if (!await scene.page.evaluate(() => Boolean(window.noite))) { t.need('window.noite', false); return; }
    const count = () => scene.page.evaluate(() => document.querySelectorAll('body *').length);
    const on = await count();
    await scene.page.evaluate(() => window.noite.unmount());
    const off = await count();
    t.equal('desligada, a página fica como no HTML', await spoken(scene), page.title);
    await scene.page.evaluate(() => { window.noite.mount(); window.noite.mount(); });
    await scene.settle();
    const twice = await count();
    await scene.page.evaluate(() => window.noite.unmount());
    t.equal('nada se acumula', [twice, await count()], [on, off], scene);
  });

  await t.visit('céu', { reduced: true }, async (scene) => {
    if (!await scene.page.locator('canvas[data-sky]').count()) { t.skip('céu', 'este site não tem céu'); return; }
    // Painting the clouds is the slow part: a font that moves the page one pixel must not do it again.
    const clouds = (pixels) => scene.page.evaluate(async (amount) => {
      const { prototype } = CanvasRenderingContext2D;
      const native = prototype.createRadialGradient;
      let painted = 0;
      prototype.createRadialGradient = function count(...values) { painted += 1; return native.apply(this, values); };
      const host = document.querySelector('canvas[data-sky]').parentElement;
      host.style.height = `${host.offsetHeight + amount}px`;
      await new Promise((done) => { requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done))); });
      prototype.createRadialGradient = native;
      return painted;
    }, pixels);
    t.equal('um pixel a mais não repinta as nuvens', await clouds(1), 0);
    t.ok('um tamanho novo repinta', await clouds(300) > 0);
  });
  await t.visit('sem movimento', { reduced: true }, async (scene) => {
    await checkWhole(t, scene, 'sem movimento', page);
    if (page.steps) t.equal('etapas já completas', await scene.all('[data-steps] > *', (list) => list.filter((item) => item.classList.contains('done')).length), page.steps);
    const frames = await scene.page.evaluate(async () => { const before = globalThis.__frames; await new Promise((done) => { setTimeout(done, 400); }); return globalThis.__frames - before; });
    t.ok('nada se move sozinho', frames <= 3, { observado: frames });
  });
}

const general = async (t) => (await import('./noite.mjs')).default(t);
export const variacoes = [
  { nome: 'nome comprido em destaque', telas: ['computador', 'celular', 'celular estreito'], editar: (html) => swap(swap(html, 'Seu negócio com cara de <span data-cover>lançamento</span>', 'Oficina de Desenvolvimento Independente em <span data-cover>desenvolvimento</span>'), 'data-marca><span class="brand-mark" aria-hidden="true"></span>Aurora<', 'data-marca><span class="brand-mark" aria-hidden="true"></span>Oficina de Desenvolvimento Independente<'), conferir: async (t) => {
    const page = await readPage(t);
    await t.visit('título', {}, async (scene) => { await checkWhole(t, scene, 'com movimento', page); t.equal('nada para os lados', await scene.page.evaluate(() => globalThis.__sixm.sideways()), null, scene); });
    await t.visit('título parado', { reduced: true }, async (scene) => checkWhole(t, scene, 'sem movimento', page));
    // The font arrives after the first measure: the title has to be measured again.
    const slow = (context) => context.route(/\.woff2/, async (route) => { await new Promise((done) => { setTimeout(done, 900); }); await route.continue(); });
    await t.visit('fonte que demora', { reduced: true, prepare: slow }, async (scene) => {
      await scene.page.waitForFunction(() => document.fonts.status === 'loaded' && [...document.fonts].some(({ status }) => status === 'loaded'));
      await scene.settle();
      await checkWhole(t, scene, 'fonte que demora', page);
    });
  } },
  { nome: 'menu estreito', telas: ['celular estreito'], conferir: general },
  ...['sky.js', 'stack.js', 'effects.js'].map((file) => ({
    nome: `sem ${file}`, editar: (html) => swap(html, new RegExp(`(<script[^>]*src=")${file}`), '$1nao-existe.js'), conferir: async (t) => {
      const page = await readPage(t);
      await t.visit(`a página segue sem ${file}`, { accept: /nao-existe|404/ }, async (scene) => { await checkWhole(t, scene, file, page); t.equal('nenhum texto escondido', await scene.page.evaluate(() => [...document.querySelectorAll('main h2, main h3, main p')].filter((node) => !node.closest('.waiting') && globalThis.__sixm.opacity(node) < 0.1).length), 0, scene); });
    },
  })),
];

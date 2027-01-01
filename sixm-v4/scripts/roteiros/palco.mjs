/** Produto na rolagem: cada legenda com a sua peça, cores, quantidade e mensagem. */
import { swap } from '../lib/roteiro.mjs';

const readProduct = (t) => t.read(() => ({
  ready: Boolean(document.querySelector('.story .captions')),
  product: document.querySelector('[data-produto]')?.textContent.trim() ?? '',
  captions: [...document.querySelectorAll('.story .captions li')].map((item) => ({ title: item.querySelector('h2, h3')?.textContent.trim() ?? '', part: item.dataset.peca ?? '' })),
  parts: [...document.querySelectorAll('.story .part')].map((part) => part.dataset.peca ?? ''),
  colors: [...document.querySelectorAll('#swatches [data-cor]')].map((item) => ({ name: item.dataset.cor, tone: item.style.getPropertyValue('--fabric') })),
}));
/** Scrolls to the middle of each caption's share and reports what a visitor can read there. */
async function eachCaption(scene, captions) {
  const seen = [];
  for (let i = 0; i < captions.length; i += 1) {
    await scene.page.evaluate(([index, count]) => {
      const story = document.querySelector('.story');
      const room = story.offsetHeight - document.querySelector('.pin').offsetHeight;
      const top = story.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: top + room * ((index + 0.6) / count), behavior: 'instant' });
    }, [i, captions.length]);
    await scene.settle();
    seen.push(await scene.page.evaluate(() => {
      const visible = (node) => { let value = 1; for (let n = node; n; n = n.parentElement) value *= Number(getComputedStyle(n).opacity); const box = node.getBoundingClientRect(); return value > 0.9 && box.top >= 0 && box.bottom <= window.innerHeight + 1; };
      return {
        readable: [...document.querySelectorAll('.story .captions li')].filter(visible).map((item) => item.querySelector('h2, h3').textContent.trim()),
        bright: [...document.querySelectorAll('.story .part')].filter((part) => Number(getComputedStyle(part).opacity) > 0.9).map((part) => part.dataset.peca ?? ''),
      };
    }));
  }
  return seen;
}

export default async function (t) {
  const { ready, product, captions, parts, colors } = await readProduct(t);
  if (!t.need('cena do produto', ready && captions.length)) return;
  await t.visit('legendas na rolagem', {}, async (scene) => {
    const fixed = await scene.page.evaluate(() => document.documentElement.classList.contains('fixo'));
    if (!fixed) {
      const all = await scene.all('.story .captions li', (list) => list.filter((item) => getComputedStyle(item).opacity === '1' && item.getBoundingClientRect().height > 20).length);
      t.equal('sem espaço para a cena, todas em lista', all, captions.length, scene);
      return;
    }
    const seen = await eachCaption(scene, captions);
    t.equal('uma legenda por vez, na ordem', seen.map(({ readable }) => readable), captions.map(({ title }) => [title]), scene);
    t.equal('a peça acesa é a da legenda', seen.map(({ bright }) => bright), captions.map(({ part }) => (parts.includes(part) && part ? [part] : parts)));
  });
  await t.visit('sem movimento, tudo legível', { reduced: true }, async (scene) => {
    t.equal('todas as legendas em lista', await scene.all('.story .captions li', (list) => list.filter((item) => getComputedStyle(item).opacity === '1').length), captions.length, scene);
    const sizes = await scene.all('.story .captions li', (list) => list.map((item) => item.getBoundingClientRect()).every((box, i, boxes) => !i || box.top >= boxes[i - 1].bottom - 1 || box.left >= boxes[i - 1].right - 1));
    t.ok('nenhuma por cima da outra', sizes, { scene });
  });
  if (colors.length) {
    await t.visit('cores e pedido', {}, async (scene) => {
      for (const { name, tone } of colors) {
        await scene.press(scene.page.locator('#swatches button').filter({ hasText: name }));
        t.equal(`${name}: escolhida`, await scene.all('#swatches [aria-pressed="true"]', (list) => list.map((node) => node.textContent.trim())), [name]);
        t.equal(`${name}: aplicada no produto`, await scene.page.evaluate(() => getComputedStyle(document.querySelector('#cores svg use')).getPropertyValue('--fabric').trim()), tone.trim(), scene);
      }
      const last = colors.at(-1).name;
      const buys = scene.page.locator('button[data-comprar]');
      const many = await buys.count();
      if (!t.need('botão de pedido', many)) return;
      for (let i = 0; i < many; i += 1) {
        if (!await buys.nth(i).isVisible()) continue;
        await scene.press(buys.nth(i));
        t.equal(`botão ${i + 1} abre o pedido`, await scene.page.locator('#order[open]').count(), 1, scene);
        t.ok(`botão ${i + 1} mostra produto e cor`, (await scene.text('#order')).includes(product) && (await scene.text('#order')).includes(last), { observado: await scene.text('#order') });
        await scene.press('#order [data-fechar]');
        t.equal(`botão ${i + 1} fecha`, await scene.page.locator('#order[open]').count(), 0);
      }
    });
  } else t.skip('cores', 'este produto não tem cores');
  await t.visit('quantidade e mensagem', {}, async (scene) => {
    const buy = scene.page.locator('button[data-comprar]').first();
    if (!t.need('botão de pedido', await buy.count())) return;
    await buy.focus();
    await scene.page.keyboard.press('Enter');
    await scene.settle();
    const [less, more] = [scene.page.locator('#order [data-passo="-1"]'), scene.page.locator('#order [data-passo="1"]')];
    await scene.press(less);
    t.equal('não passa de 1 para baixo', await scene.text('#qty'), '1');
    await t.announces('mudar a quantidade', scene, '2', () => scene.press(more));
    for (let i = 0; i < 9; i += 1) await scene.press(more);
    const most = Number(await scene.text('#qty'));
    t.ok('para no limite', most >= 2 && most <= 11 && await more.getAttribute('aria-disabled') === 'true', { observado: most, scene });
    if (t.phone) {
      const { problem, text } = await scene.message('#order-link');
      t.equal('endereço da conversa', problem, null);
      t.ok('mensagem com quantidade, produto e cor', text.includes(`${most} × ${product}`) && (!colors.length || text.includes(colors[0].name)), { observado: text });
    }
    await scene.page.keyboard.press('Escape');
    await scene.settle();
    t.equal('Escape fecha e o foco volta', [await scene.page.locator('#order[open]').count(), await scene.page.evaluate(() => 'comprar' in document.activeElement.dataset)], [0, true], scene);
  });
}

const general = async (t) => (await import('./palco.mjs')).default(t);
const CAPTION = /\s*<li(?: data-peca="\w+")?><h2>[\s\S]*?<\/li>/g;
const extra = '<li data-peca="nova"><h2>Peça que ainda não foi desenhada.</h2><p>A legenda mostra o conjunto inteiro.</p></li>';
export const variacoes = [
  { nome: 'três etapas', telas: ['computador', 'celular'], editar: (html) => { let i = 0; return swap(html, CAPTION, (all) => { i += 1; return i <= 3 ? all : ''; }); }, conferir: general },
  { nome: 'seis etapas, uma sem desenho', telas: ['computador', 'celular'], editar: (html) => swap(html, '      </ol>\n      <svg', `        ${extra}\n      </ol>\n      <svg`), conferir: general },
  { nome: 'uma etapa', editar: (html) => { let i = 0; return swap(html, CAPTION, (all) => { i += 1; return i === 2 ? all : ''; }); }, conferir: general },
  { nome: 'outra cor em primeiro', editar: (html) => { const items = html.match(/<li data-cor=[\s\S]*?<\/li>/g); return swap(swap(html, items[0], '@1'), items[2], items[0]).replace('@1', () => items[2]); }, conferir: async (t) => { await general(t); await t.visit('primeira cor', {}, async (scene) => { t.equal('Brasa ao abrir', await scene.all('#swatches [aria-pressed="true"]', (list) => list.map((node) => node.textContent.trim())), ['Brasa'], scene); await scene.press('button[data-comprar]'); t.ok('mensagem com Brasa', /Brasa/.test((await scene.message('#order-link')).text)); }); } },
  {
    nome: 'girar o aparelho', telas: ['celular'], conferir: (t) => t.visit('rotação', {}, async (scene) => {
      const { captions } = await readProduct(t);
      for (const size of [{ width: 844, height: 390 }, { width: 390, height: 844 }]) {
        await scene.page.setViewportSize(size);
        await scene.settle();
        const fixed = await scene.page.evaluate(() => document.documentElement.classList.contains('fixo'));
        if (fixed) t.equal(`${size.width} de largura: legendas`, (await eachCaption(scene, captions)).map(({ readable }) => readable), captions.map(({ title }) => [title]), scene);
        else t.equal(`${size.width} de largura: lista`, await scene.all('.story .captions li', (list) => list.filter((item) => getComputedStyle(item).opacity === '1').length), captions.length, scene);
      }
    }),
  },
  {
    nome: 'preferência trocada com a página aberta', conferir: (t) => t.visit('alternar', {}, async (scene) => {
      const { captions } = await readProduct(t);
      await scene.page.emulateMedia({ reducedMotion: 'reduce' });
      await scene.settle();
      t.equal('vira lista', await scene.all('.story .captions li', (list) => list.filter((item) => getComputedStyle(item).opacity === '1').length), captions.length, scene);
      await scene.page.emulateMedia({ reducedMotion: 'no-preference' });
      await scene.settle();
      t.equal('volta à cena', (await eachCaption(scene, captions)).map(({ readable }) => readable), captions.map(({ title }) => [title]));
    }),
  },
];

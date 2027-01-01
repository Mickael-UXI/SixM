/** Exposição: coleções, sala de visita, ordem, teclado, foco e listas incomuns. */
import { swap } from '../lib/roteiro.mjs';

const readWall = (t) => t.read(() => ({
  ready: Boolean(document.querySelector('#wall')),
  works: [...document.querySelectorAll('#wall [data-obra]')].map((item) => ({ name: item.querySelector('[data-nome]')?.textContent.trim() ?? '', text: item.querySelector('[data-legenda]')?.textContent.trim().replace(/\s+/g, ' ') ?? '', set: item.dataset.colecao, image: Boolean(item.querySelector('img')) })),
  filters: [...document.querySelectorAll('[data-filtro]')].map((button) => button.dataset.filtro),
}));
const listed = (scene) => scene.all('#wall [data-obra]:not([hidden]) [data-nome]', (list) => list.map((node) => node.textContent.trim()));
const title = (scene) => scene.text('#room-title');
const isOpen = async (scene) => await scene.page.locator('#room[open]').count() === 1;

export default async function (t) {
  const { ready, works, filters } = await readWall(t);
  if (!t.need('parede de obras', ready)) return;
  if (!works.length) {
    await t.visit('sem obras', {}, async (scene) => t.ok('a página explica', (await scene.text('#none')).length > 10, { scene }));
    return;
  }
  const opener = (scene, work) => scene.page.locator('#wall [data-obra]:not([hidden]) > button').nth(work);
  const hasFocus = (scene, work) => opener(scene, work).evaluate((node) => node === document.activeElement);

  await t.visit('ampliar e percorrer', {}, async (scene) => {
    await scene.press(opener(scene, 0));
    t.ok('abre a sala', await isOpen(scene), { scene });
    t.equal('obra certa', [await title(scene), await scene.text('#room-text')], [works[0].name, works[0].text]);
    if (works.length > 1) {
      const names = [];
      await t.announces('próxima obra', scene, `2 de ${works.length}`, () => scene.press('#next'));
      names.push(await title(scene));
      for (let i = 2; i <= works.length; i += 1) { await scene.press('#next'); names.push(await title(scene)); }
      t.equal('próxima percorre todas e volta', names, [...works.slice(1), works[0]].map(({ name }) => name), scene);
      await scene.press('#previous');
      t.equal('anterior dá a volta', await title(scene), works.at(-1).name);
      t.equal('contagem', await scene.text('#count'), `${works.length} de ${works.length}`);
    } else t.equal('uma obra só: sem setas', await scene.shows('#bar'), false, scene);
    if (t.phone && await scene.page.locator('#ask').count()) {
      const { problem, text } = await scene.message('#ask');
      t.equal('endereço da conversa', problem, null);
      t.ok('a mensagem leva a obra', text.includes(await title(scene)), { observado: text });
    }
    await scene.press('#close');
    t.equal('fechar volta ao mesmo quadro', [await isOpen(scene), await hasFocus(scene, 0)], [false, true], scene);
  });

  if (works.length > 1 && filters.length) {
    await t.visit('coleções', {}, async (scene) => {
      for (const kind of [...filters.filter((name) => name !== 'todas'), 'todas']) {
        if (!filters.includes(kind)) continue;
        const expected = works.filter((work) => kind === 'todas' || work.set === kind);
        const choose = () => scene.press(`[data-filtro="${kind}"]`);
        if (expected.length) await choose(); else await t.announces(`${kind}: coleção vazia`, scene, 'Nenhuma obra', choose);
        t.equal(`${kind}: obras`, await listed(scene), expected.map(({ name }) => name), scene);
        t.equal(`${kind}: número no botão`, Number((await scene.text(`[data-filtro="${kind}"] small`)).match(/\d+/)?.[0]), expected.length);
        if (!expected.length) { t.ok(`${kind}: coleção vazia explica`, (await scene.text('#none')).length > 10, { scene }); continue; }
        if (expected.length < 2) continue;
        await scene.press(opener(scene, expected.length - 1));
        await scene.press('#next');
        t.equal(`${kind}: a sala anda só pela coleção`, await title(scene), expected[0].name);
        await scene.press('#close');
      }
    });
  } else t.skip('coleções', 'não há o que filtrar');

  if (t.view.startsWith('celular')) {
    if (works.length < 2) return;
    await t.visit('arrastar o dedo', {}, async (scene) => {
      await scene.press(opener(scene, 0));
      const swipe = (from, to) => scene.page.evaluate(([a, b]) => {
        const view = document.querySelector('#view');
        const send = (type, x) => view.dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType: 'touch', clientX: x, clientY: 200, bubbles: true }));
        send('pointerdown', a); send('pointerup', b);
      }, [from, to]);
      await swipe(300, 80);
      await scene.settle();
      t.equal('para a esquerda, próxima', await title(scene), works[1].name, scene);
      await swipe(80, 300);
      await scene.settle();
      t.equal('para a direita, anterior', await title(scene), works[0].name);
      await swipe(200, 190);
      await scene.settle();
      t.equal('toque curto não muda', await title(scene), works[0].name);
    });
    return;
  }
  await t.visit('só com o teclado', {}, async (scene) => {
    const { page } = scene;
    await opener(scene, works.length - 1).focus();
    await page.keyboard.press('Enter');
    await scene.settle();
    t.equal('Enter abre', [await isOpen(scene), await title(scene)], [true, works.at(-1).name], scene);
    if (works.length > 1) {
      await page.keyboard.press('ArrowRight');
      await scene.settle();
      t.equal('seta avança', await title(scene), works[0].name);
      await page.keyboard.press('ArrowLeft');
      await scene.settle();
      t.equal('seta volta', await title(scene), works.at(-1).name);
    }
    for (let i = 0; i < 8; i += 1) await page.keyboard.press('Tab');
    t.ok('o Tab não sai da sala', await page.evaluate(() => document.activeElement === document.body || document.querySelector('#room').contains(document.activeElement)), { observado: await scene.focused(), scene });
    await page.keyboard.press('Escape');
    await scene.settle();
    t.equal('Escape fecha e devolve o foco', [await isOpen(scene), await hasFocus(scene, works.length - 1)], [false, true]);
  });
}

const general = async (t) => (await import('./ensaio.mjs')).default(t);
const WORK = /\s*<li data-obra[\s\S]*?<\/li>/g;
const keep = (html, test) => { let i = -1; return swap(html, WORK, (all) => { i += 1; return test(i) ? all : ''; }); };
const long = 'Uma legenda comprida, com a história da obra, o lugar onde ela foi feita, quem estava junto e por que a luz daquele dia mudou o plano. '.repeat(12);
export const variacoes = [
  { nome: 'uma obra', editar: (html) => keep(html, (i) => i === 0), conferir: general },
  { nome: 'nenhuma obra', editar: (html) => keep(html, () => false), conferir: general },
  { nome: 'coleção vazia', editar: (html) => html.replaceAll('data-colecao="sobreposicoes"', 'data-colecao="janelas"'), conferir: general },
  {
    nome: 'legenda comprida', telas: ['computador', 'celular', 'celular estreito', 'celular deitado'], editar: (html) => swap(html, /(<p data-legenda>)[^<]*/, `$1${long}`), conferir: (t) => t.visit('ler até o fim', {}, async (scene) => {
      await scene.press('#wall [data-obra] > button');
      const text = await scene.page.evaluate(() => {
        const node = document.querySelector('#room-text');
        let box = node; while (box && box.scrollHeight <= box.clientHeight + 1) box = box.parentElement;
        if (box) box.scrollTop = box.scrollHeight;
        const last = node.getBoundingClientRect();
        const bar = document.querySelector('#bar').getBoundingClientRect();
        return { end: last.bottom <= window.innerHeight + 1, bar: bar.top >= 0 && bar.bottom <= window.innerHeight + 1 };
      });
      t.equal('fim do texto e setas alcançáveis', text, { end: true, bar: true }, scene);
    }),
  },
  {
    nome: 'imagem que não carrega', editar: (html) => html.replaceAll('obras/persiana.svg', 'obras/nao-existe.svg'), conferir: (t) => t.visit('sem imagem', { accept: /nao-existe|404/ }, async (scene) => {
      await scene.press('#wall [data-obra] > button');
      t.ok('o nome ocupa o lugar', /em preparação/i.test(await scene.text('#view')), { observado: await scene.text('#view'), scene });
    }),
  },
];

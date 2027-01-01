/** Sacola: soma, variações, nomes difíceis, foco e mensagem. */
import { centsIn, swap } from '../lib/roteiro.mjs';

const readShelf = (t) => t.read(() => [...document.querySelectorAll('[data-item]')].map((node, index) => ({
  index,
  name: node.querySelector('[data-nome]')?.textContent.trim() ?? '',
  options: node.querySelectorAll('.variants input').length
    ? [...node.querySelectorAll('.variants input')].map((input) => ({ variant: input.value, cents: Number(input.dataset.centavos) }))
    : [{ variant: node.dataset.variante ?? '', cents: node.dataset.centavos === undefined ? null : Number(node.dataset.centavos) }],
})));

/** Adds and closes, the way someone fills a bag; returns with the shelf in view. */
async function add(scene, product, option, close = true) {
  const item = scene.page.locator('[data-item]').nth(product.index);
  if (product.options.length > 1) await scene.press(item.locator('.variants label').nth(option));
  await scene.press(item.locator('[data-add]'));
  if (close) await scene.press('#bag [data-close]');
}
const linesOf = (text) => text.split('\n').filter((line) => /^\d+x /.test(line));
async function checkBag(t, scene, name, wanted) {
  const total = wanted.reduce((sum, { qty, cents }) => sum + qty * cents, 0);
  const count = wanted.reduce((sum, { qty }) => sum + qty, 0);
  t.equal(`${name}: total na tela`, centsIn(await scene.text('#total')), total, scene);
  t.equal(`${name}: quantidade no topo`, Number(await scene.find('#count').textContent()), count);
  t.equal(`${name}: linhas na sacola`, await scene.page.locator('#lines li').count(), wanted.length);
  if (!t.phone) return;
  const { problem, text } = await scene.message('#send');
  t.equal(`${name}: endereço da conversa`, problem, null);
  t.equal(`${name}: linhas da mensagem`, linesOf(text).map((line) => [line.slice(0, line.lastIndexOf(':')), centsIn(line.slice(line.lastIndexOf(':')))]), wanted.map(({ label, qty, cents }) => [`${qty}x ${label}`, qty * cents]));
  t.equal(`${name}: total da mensagem`, centsIn(text.slice(text.indexOf('Total'))), total);
}
const labelOf = (product, option) => [product.name, product.options[option].variant].filter(Boolean).join(', ');

export default async function (t) {
  const shelf = await readShelf(t);
  if (!t.need('produtos na página', shelf.length)) return;
  const sold = shelf.filter(({ options }) => options.every(({ cents }) => cents !== null));
  if (!t.need('algum produto com preço', sold.length)) return;

  await t.visit('encher a sacola', {}, async (scene) => {
    const wanted = [];
    for (const product of sold) {
      for (let option = 0; option < product.options.length; option += 1) {
        await add(scene, product, option);
        wanted.push({ label: labelOf(product, option), qty: 1, cents: product.options[option].cents });
      }
    }
    await scene.press('[data-bag]');
    await checkBag(t, scene, 'um de cada', wanted);
    const more = scene.page.locator('#lines li').first().locator('[data-by="1"]');
    await more.focus();
    const label = await scene.focused();
    if (scene.touch) await scene.press(more); else { await scene.page.keyboard.press('Enter'); await scene.settle(); }
    wanted[0].qty += 1;
    await checkBag(t, scene, 'mais um', wanted);
    t.equal('o foco fica no mesmo botão', await scene.focused(), label, scene);
  });

  await t.visit('esvaziar e recomeçar', {}, async (scene) => {
    const [product] = sold;
    await t.announces('colocar na sacola', scene, '1 na sacola', () => add(scene, product, 0, false));
    await t.announces('tirar da sacola', scene, 'A sacola está vazia', () => scene.press('#lines [data-by="-1"]'));
    t.equal('sacola vazia', Number(await scene.find('#count').textContent()), 0);
    t.ok('explica que está vazia', await scene.shows('#bag-empty'), { scene });
    t.equal('sem pedido vazio', await scene.shows('#send'), false);
    t.ok('o foco continua na sacola', await scene.page.evaluate(() => document.querySelector('#bag').contains(document.activeElement)), { observado: await scene.focused() });
    await scene.press('#browse');
    t.equal('volta para a estante', await scene.page.locator('#bag[open]').count(), 0);
    await add(scene, product, 0, false);
    await checkBag(t, scene, 'colocar de novo', [{ label: labelOf(product, 0), qty: 1, cents: product.options[0].cents }]);
  });

  await t.visit('fechar com Escape', {}, async (scene) => {
    const item = scene.page.locator('[data-item]').nth(sold[0].index).locator('[data-add]');
    await item.focus();
    const label = await scene.focused();
    await scene.page.keyboard.press('Enter');
    await scene.settle();
    t.equal('Enter abre a sacola', await scene.page.locator('#bag[open]').count(), 1);
    await scene.page.keyboard.press('Escape');
    await scene.settle();
    t.equal('Escape fecha', await scene.page.locator('#bag[open]').count(), 0);
    t.equal('o foco volta ao produto', await scene.focused(), label);
  });
}

const product = (code, name, cents, variant = '1 un.') => `<li data-item="${code}" data-variante="${variant}" data-centavos="${cents}" style="--field:var(--field-1)"><div class="field"></div><div class="info"><h3 data-nome>${name}</h3><p>Teste.</p><div class="buy"><button type="button" class="com-js" data-add>Colocar na sacola</button><span class="price" data-preco></span></div></div></li>`;
const shelfWith = (...items) => (html) => swap(html, /<ul class="products">[\s\S]*?<\/ul>/, () => `<ul class="products">${items.join('')}</ul>`);
const times = async (scene, items, index, qty) => { for (let i = 0; i < qty; i += 1) await add(scene, items[index], 0); };
export const variacoes = [
  {
    nome: 'dois produtos com o mesmo código', editar: shelfWith(product('igual', 'Sabonete', 4800), product('igual', 'Óleo', 6200)), telas: ['computador', 'celular'], conferir: (t) => t.visit('homônimos', {}, async (scene) => {
      const items = await readShelf(t);
      await times(scene, items, 0, 1);
      await times(scene, items, 1, 1);
      await scene.press('[data-bag]');
      await checkBag(t, scene, '48 + 62', [{ label: 'Sabonete, 1 un.', qty: 1, cents: 4800 }, { label: 'Óleo, 1 un.', qty: 1, cents: 6200 }]);
      t.equal('48 + 62 dá R$ 110,00', centsIn(await scene.text('#total')), 11000);
      await scene.press('#lines li:first-child [data-by="1"]');
      t.equal('2 × 48 + 62 dá R$ 158,00', centsIn(await scene.text('#total')), 15800);
    }),
  },
  {
    nome: 'preço quebrado', editar: shelfWith(product('a', 'Vela', 1990)), conferir: (t) => t.visit('centavos', {}, async (scene) => {
      await times(scene, await readShelf(t), 0, 3);
      await scene.press('[data-bag]');
      t.equal('3 × 19,90 dá R$ 59,70', await scene.text('#total'), 'R$ 59,70', scene);
    }),
  },
  {
    nome: 'nomes difíceis', editar: shelfWith(product('x&quot;y', 'Óleo &quot;d’água&quot; d\'ouro &amp; côco &lt;b&gt;', 1000, '100 ml &quot;novo&quot;')), conferir: (t) => t.visit('nomes', {}, async (scene) => {
      const items = await readShelf(t);
      await times(scene, items, 0, 2);
      await scene.press('[data-bag]');
      await checkBag(t, scene, 'nome', [{ label: 'Óleo "d’água" d\'ouro & côco <b>, 100 ml "novo"', qty: 2, cents: 1000 }]);
      await scene.press('#lines [data-by="-1"]');
      await scene.press('#lines [data-by="-1"]');
      t.ok('remover tudo funciona', await scene.shows('#bag-empty'), { scene });
    }),
  },
  {
    nome: 'produto sem preço', editar: shelfWith(product('a', 'Kit', 1000), product('b', 'Sob encomenda', 0).replace('data-centavos="0"', '')), conferir: (t) => t.visit('consulte', {}, async (scene) => {
      t.equal('mostra Consulte', await scene.text('[data-item="b"] [data-preco]'), 'Consulte', scene);
      t.equal('não vai para a sacola', await scene.shows('[data-item="b"] [data-add]'), false);
    }),
  },
  {
    nome: 'marca comprida', editar: (html) => swap(html, 'data-marca>Casa Alecrim<', 'data-marca>Botica da Serra Azul<'), conferir: (t) => t.visit('rótulos', {}, async (scene) => {
      t.equal('todos os rótulos com a marca nova', await scene.all('[data-rotulo-marca]', (list) => [...new Set(list.map((node) => node.textContent))]), ['Botica da Serra Azul']);
    }),
  },
];

/** Demonstração de pedidos: total do dia, colunas, cardápio, reinício e teclado. */
import { centsIn, swap } from '../lib/roteiro.mjs';

const readBoard = (t) => t.read(() => {
  const menu = Object.fromEntries([...document.querySelectorAll('#menu [data-item]')].map((row) => [row.dataset.item, Number(row.dataset.centavos)]));
  return {
    menu, off: [...document.querySelectorAll('#menu [data-disponivel="nao"]')].map((row) => row.dataset.item),
    stages: [...document.querySelectorAll('#board [data-etapa]')].map((list) => ({ name: list.dataset.etapa, orders: [...list.querySelectorAll('[data-pedido]')].map((node) => node.dataset.itens.split(' ').filter((id) => id in menu).reduce((sum, id) => sum + menu[id], 0)) })),
  };
});
const counts = (scene) => scene.all('#board h2 span', (list) => list.map((node) => Number(node.textContent)));
const day = async (scene) => { const text = await scene.text('#day'); return { orders: Number(text.match(/\d+/)?.[0]), cents: centsIn(text.slice(text.indexOf(',') + 1)) }; };
/** What the cards on screen add up to, read apart from the summary. */
const cards = (scene) => scene.all('#board .order footer span', (list) => list.map((node) => node.textContent));
const useStage = async (scene, index) => { const tab = scene.page.locator('#stages button').nth(index); if (await tab.isVisible()) await scene.press(tab); };

export default async function (t) {
  const board = await readBoard(t);
  if (!t.need('painel na página', board.stages.length)) return;
  const start = board.stages.map(({ orders }) => orders.length);
  const money = board.stages.flatMap(({ orders }) => orders).reduce((sum, cents) => sum + cents, 0);
  const total = start.reduce((sum, count) => sum + count, 0);

  await t.visit('do pedido novo à entrega', {}, async (scene) => {
    t.equal('colunas no começo', await counts(scene), start, scene);
    t.equal('resumo no começo', await day(scene), { orders: total, cents: money });
    await t.announces('criar pedido', scene, 'criado', () => scene.press('#new'));
    const after = await day(scene);
    const added = (await cards(scene)).map(centsIn).reduce((sum, cents) => sum + cents, 0);
    t.equal('novo pedido conta uma vez', { orders: after.orders, cents: after.cents }, { orders: total + 1, cents: added });
    t.ok('o valor subiu', after.cents > money, { esperado: `mais que ${money}`, observado: after.cents });
    t.equal('entrou na primeira etapa', await counts(scene), start.map((count, i) => count + (i === 0 ? 1 : 0)));
    for (let stage = 0; stage < board.stages.length; stage += 1) {
      await useStage(scene, stage);
      await scene.press(scene.page.locator(`#board [data-etapa="${board.stages[stage].name}"] [data-avancar]`).first());
      t.equal(`avançar em ${board.stages[stage].name} não muda o dia`, await day(scene), after, scene);
    }
    t.equal('um entregue', await scene.text('#done'), '1');
    t.equal('a fila diminuiu', Number(await scene.text('#queue')), total);
  });

  await t.visit('cardápio desligado', {}, async (scene) => {
    const switches = scene.page.locator('#menu [role="switch"]');
    const many = await switches.count();
    if (!t.need('chaves do cardápio', many)) return;
    for (let i = 0; i < many; i += 1) if (await switches.nth(i).getAttribute('aria-checked') === 'true') await scene.press(switches.nth(i));
    const before = await day(scene);
    await scene.press('#new');
    t.equal('tudo em falta: nenhum pedido', await day(scene), before, scene);
    t.ok('explica o motivo', /falta|cardápio/i.test(await scene.text('#hint')), { observado: await scene.text('#hint') });
    await scene.press(switches.first());
    t.equal('chave religada', await switches.first().getAttribute('aria-checked'), 'true');
    await scene.press('#new');
    t.equal('volta a criar, só com o que há', await day(scene), { orders: before.orders + 1, cents: before.cents + Object.values(board.menu)[0] }, scene);
    await scene.press('#restart');
    t.equal('reiniciar volta ao começo', { day: await day(scene), columns: await counts(scene) }, { day: { orders: total, cents: money }, columns: start });
  });

  await t.visit('cliques rápidos', {}, async (scene) => {
    await scene.page.evaluate(() => { for (let i = 0; i < 12; i += 1) document.querySelector('#new').click(); });
    await scene.settle();
    const now = await day(scene);
    t.equal('doze pedidos a mais', now.orders, total + 12);
    t.equal('o resumo é a soma dos cartões', now.cents, (await cards(scene)).map(centsIn).reduce((sum, cents) => sum + cents, 0));
    await scene.page.evaluate(() => { for (let i = 0; i < 200; i += 1) document.querySelector('#board [data-avancar]')?.click(); });
    await scene.settle();
    t.equal('tudo entregue, mesmo total', [await day(scene), await counts(scene), await scene.text('#queue')], [now, start.map(() => 0), '0'], scene);
  });

  if (t.view.startsWith('celular')) return;
  await t.visit('só com o teclado', {}, async (scene) => {
    await scene.find('#new').focus();
    await scene.page.keyboard.press('Enter');
    await scene.settle();
    const first = scene.page.locator('#board [data-avancar]').first();
    const id = await first.getAttribute('data-avancar');
    await first.focus();
    await scene.page.keyboard.press('Space');
    await scene.settle();
    t.equal('o foco acompanha o pedido', await scene.page.evaluate(() => document.activeElement.dataset.avancar ?? ''), id, scene);
    for (let i = 1; i < board.stages.length; i += 1) { await scene.page.keyboard.press('Enter'); await scene.settle(); }
    t.equal('entregue sem mouse', await scene.text('#done'), '1');
    t.ok('o foco não se perde', await scene.page.evaluate(() => document.activeElement !== document.body), { scene });
  });
}

export const variacoes = [
  {
    nome: 'números do modelo', telas: ['computador', 'celular'], conferir: (t) => t.visit('128 e 145', {}, async (scene) => {
      t.equal('começo', [await scene.text('#day'), await counts(scene)], ['4 pedidos, R$ 128', [2, 1, 1]], scene);
      await scene.press('#new');
      t.equal('próximo pedido', await scene.text('#day'), '5 pedidos, R$ 145');
    }),
  },
  {
    nome: 'tudo em falta desde o começo', editar: (html) => html.replace(/<li data-item="(\w+)"/g, '<li data-item="$1" data-disponivel="nao"'), conferir: (t) => t.visit('em falta', {}, async (scene) => {
      await scene.press('#new');
      t.equal('nenhum pedido novo', await scene.text('#day'), '4 pedidos, R$ 128', scene);
      await scene.press('#menu [data-item="suco"] [role="switch"]');
      await scene.press('#new');
      t.equal('religar um volta a funcionar', await scene.text('#day'), '5 pedidos, R$ 137');
    }),
  },
  {
    nome: 'nenhum pedido no começo', editar: (html) => swap(html, /<li class="order"[\s\S]*?<\/li>/g, ''), conferir: (t) => t.visit('vazio', {}, async (scene) => {
      t.equal('dia zerado', await scene.text('#day'), '0 pedidos, R$ 0');
      t.ok('colunas explicam', /Nenhum pedido/.test(await scene.text('#board')), { scene });
      await scene.press('#new');
      t.equal('primeiro pedido', (await day(scene)).orders, 1);
    }),
  },
  {
    nome: 'preço quebrado e nome comprido', editar: (html) => swap(swap(html, 'data-item="suco" data-centavos="900"', 'data-item="suco" data-centavos="995"'), '<span data-nome>Pudim</span>', '<span data-nome>Pudim de leite condensado com calda de maracujá</span>'), conferir: (t) => t.visit('centavos', {}, async (scene) => {
      t.equal('soma em centavos', (await day(scene)).cents, 12800 + 190, scene);
      t.equal('nada para os lados', await scene.page.evaluate(() => globalThis.__sixm.sideways() ?? null), null);
    }),
  },
];

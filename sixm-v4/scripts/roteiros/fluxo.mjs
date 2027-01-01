/** Fluxo com condição: caminhos, falha simulada, nova tentativa e histórico sem repetição. */
import { swap } from '../lib/roteiro.mjs';

const RULES = {
  'maior-igual': (value, limit) => value >= limit, maior: (value, limit) => value > limit,
  'menor-igual': (value, limit) => value <= limit, menor: (value, limit) => value < limit, igual: (value, limit) => value === limit,
};
const readFlow = (t) => t.read(() => [...document.querySelectorAll('#steps [data-passo]')].map((item) => ({
  id: item.dataset.passo, name: item.querySelector('[data-nome]').textContent.trim(), next: item.dataset.proximo ?? null, yes: item.dataset.sim, no: item.dataset.nao,
  operator: item.dataset.operador, limit: Number(item.dataset.limite), fragile: 'falha' in item.dataset,
})));
function route(steps, cents) {
  const path = [];
  let step = steps[0];
  while (step && !path.includes(step)) {
    path.push(step);
    const target = step.operator ? (RULES[step.operator](cents, step.limit) ? step.yes : step.no) : step.next;
    step = steps.find(({ id }) => id === target);
  }
  return path;
}
const done = (scene) => scene.all('#steps .done [data-nome]', (list) => list.map((node) => node.textContent.trim()));
const skipped = (scene) => scene.all('#steps .skipped [data-nome]', (list) => list.map((node) => node.textContent.trim()));
const past = (scene) => scene.all('#past li:not(.none)', (list) => list.map((node) => node.textContent));
const typed = (cents) => (cents / 100).toFixed(2).replace('.', ',');
async function run(scene, cents) {
  await scene.find('#value').fill(typed(cents));
  await scene.press('#run');
  await finish(scene);
}
/** Waits for the end the page announces, not for a guessed number of seconds. */
const finish = (scene) => scene.page.waitForFunction(() => document.querySelector('#run').getAttribute('aria-disabled') !== 'true', null, { timeout: 15_000 });

export default async function (t) {
  const steps = await readFlow(t);
  if (!t.need('fluxo na página', steps.length)) return;
  const rule = steps.find(({ operator }) => operator);
  const values = rule ? [rule.limit - 100, rule.limit, rule.limit + 100].filter((value) => value >= 0) : [10000];

  await t.visit('caminhos', {}, async (scene) => {
    let count = 0;
    for (const cents of values) {
      await run(scene, cents);
      count += 1;
      const path = route(steps, cents).map(({ name }) => name);
      t.equal(`${typed(cents)}: passos feitos`, (await done(scene)).toSorted(), path.toSorted(), scene);
      t.equal(`${typed(cents)}: o resto diz que não passou`, (await skipped(scene)).toSorted(), steps.map(({ name }) => name).filter((name) => !path.includes(name)).toSorted());
      t.equal(`${typed(cents)}: uma linha no histórico`, (await past(scene)).length, Math.min(count, 6));
      const after = rule && path[path.indexOf(rule.name) + 1];
      if (after) t.ok(`${typed(cents)}: o resultado diz o caminho`, (await scene.text('#outcome')).includes(after), { observado: await scene.text('#outcome') });
    }
  });

  if (steps.some(({ fragile }) => fragile)) {
    await t.visit('falha, tentativa e recomeço', {}, async (scene) => {
      const cents = values.find((value) => route(steps, value).some(({ fragile }) => fragile)) ?? values[0];
      const path = route(steps, cents);
      const broken = path.findIndex(({ fragile }) => fragile);
      if (broken < 0) { t.skip('falha simulada', 'nenhum caminho passa por um passo que pode falhar'); return; }
      await scene.press(scene.page.locator('label:has(#fail)'));
      await run(scene, cents);
      t.equal('para no passo que falhou', await scene.all('#steps .failed [data-nome]', (list) => list.map((node) => node.textContent.trim())), [path[broken].name], scene);
      t.equal('guarda o que veio antes', (await done(scene)).toSorted(), path.slice(0, broken).map(({ name }) => name).toSorted());
      const before = await past(scene);
      t.equal('uma linha no histórico', before.length, 1);
      await scene.press('#retry');
      await finish(scene);
      t.equal('a nova tentativa termina', (await done(scene)).toSorted(), path.map(({ name }) => name).toSorted(), scene);
      t.equal('sem linha repetida', (await past(scene)).length, 1);
      t.ok('a linha conta as tentativas', /2 tentativas/.test((await past(scene))[0]), { observado: (await past(scene))[0] });
      await scene.press('#restart');
      t.equal('reiniciar limpa tudo', [await past(scene), await done(scene), await scene.page.locator('#fail').isChecked()], [[], [], false], scene);
    });
  } else t.skip('falha simulada', 'nenhum passo com data-falha');

  await t.visit('cliques repetidos e valor errado', {}, async (scene) => {
    await scene.find('#value').fill('abc');
    await t.announces('valor errado', scene, 'Digite o valor', () => scene.press('#run'));
    t.ok('valor errado explica', await scene.shows('#value-error') && (await past(scene)).length === 0, { scene });
    await scene.find('#value').fill('100');
    await t.announces('fim da execução', scene, 'seguiu', async () => {
      await scene.page.evaluate(() => { for (let i = 0; i < 5; i += 1) document.querySelector('#run').click(); });
      await finish(scene);
    });
    t.equal('cinco cliques, uma execução', (await past(scene)).length, 1, scene);
  });

  if (!rule) { t.skip('mudar a regra', 'fluxo sem condição'); return; }
  await t.visit('mudar a regra', { reduced: true }, async (scene) => {
    await scene.press(scene.page.locator('#steps button.node').filter({ hasText: rule.name }));
    await scene.find('#limit').fill(typed(rule.limit + 5000));
    await scene.settle();
    await run(scene, rule.limit);
    t.equal('a nova regra vale', (await done(scene)).toSorted(), route(steps.map((step) => (step === rule ? { ...rule, limit: rule.limit + 5000 } : step)), rule.limit).map(({ name }) => name).toSorted(), scene);
  });
  await t.visit('regra muda no meio da execução', {}, async (scene) => {
    await scene.press(scene.page.locator('#steps button.node').filter({ hasText: rule.name }));
    await scene.find('#value').fill(typed(rule.limit));
    await scene.page.evaluate((limit) => {
      document.querySelector('#run').click();
      const field = document.querySelector('#limit');
      field.value = limit;
      field.dispatchEvent(new Event('input', { bubbles: true }));
    }, typed(rule.limit + 5000));
    t.equal('nada fica em andamento para sempre', [(await past(scene)).length, (await past(scene)).filter((line) => /Em andamento/.test(line)).length], [1, 0], scene);
    await run(scene, rule.limit);
    t.equal('o teste seguinte termina e conta uma vez', [(await past(scene)).length, (await past(scene)).filter((line) => /Em andamento/.test(line)).length], [2, 0], scene);
  });
}

const general = async (t) => (await import('./fluxo.mjs')).default(t);
export const variacoes = [
  {
    nome: '99 e 100', telas: ['computador', 'celular'], conferir: (t) => t.visit('limite', { reduced: true }, async (scene) => {
      await run(scene, 9900);
      t.ok('99 segue direto', (await done(scene)).includes('Segue direto') && !(await done(scene)).includes('Gerência aprova'), { observado: await done(scene), scene });
      await run(scene, 10000);
      t.ok('100 passa pela gerência', (await done(scene)).includes('Gerência aprova') && !(await done(scene)).includes('Segue direto'), { observado: await done(scene), scene });
    }),
  },
  { nome: 'menor que, limite quebrado', editar: (html) => swap(html, 'data-operador="maior-igual" data-limite="10000"', 'data-operador="menor" data-limite="4990"'), conferir: general },
  { nome: 'passos renomeados', editar: (html) => swap(swap(html, '>Gerência aprova<', '>Dona Lúcia &quot;confere&quot; &amp; assina<'), '>Entra na planilha<', '>Vai para o caderno<'), conferir: general },
  {
    nome: 'caminho em círculo', editar: (html) => swap(html, 'data-passo="registro"', 'data-passo="registro" data-proximo="regra"'), conferir: (t) => t.visit('círculo', { reduced: true }, async (scene) => {
      await run(scene, 10000);
      t.ok('termina e explica', /não termina/.test(await scene.text('#outcome')), { observado: await scene.text('#outcome'), scene });
    }),
  },
];

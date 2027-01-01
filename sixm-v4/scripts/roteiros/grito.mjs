/** Montagem com preço vivo: conta, limite incluído, entrega, mensagem e horário do selo. */
import { centsIn, instantAt, shifts, swap, weekdayOf } from '../lib/roteiro.mjs';

const readForm = (t) => t.read(() => {
  const form = document.querySelector('#build');
  if (!form) return null;
  const number = (value) => (value === undefined || value === '' ? null : Number(value));
  return {
    included: number(form.dataset.inclusos) ?? 0, extra: number(form.dataset.extra) ?? 0, fee: number(form.dataset.entrega),
    sizes: [...form.querySelectorAll('input[name="size"]')].map((input) => ({ value: input.value, cents: Number(input.dataset.centavos), on: input.checked })),
    toppings: [...form.querySelectorAll('input[name="topping"]')].map((input) => input.value),
    ways: [...form.querySelectorAll('input[name="delivery"]')].map((input) => input.value),
    zone: document.documentElement.dataset.fuso,
    hours: [...document.querySelectorAll('[data-dias]')].map((row) => [row.dataset.dias, row.dataset.turnos]),
  };
});
const label = (scene, name, value) => scene.page.locator(`#build label:has(input[name="${name}"][value="${value}"])`);
/** Leaves exactly the first `count` toppings chosen. */
async function setToppings(scene, form, count) {
  for (const [index, value] of form.toppings.entries()) {
    const box = scene.page.locator(`#build input[name="topping"][value="${value}"]`);
    if (await box.isChecked() !== index < count) await scene.press(label(scene, 'topping', value));
  }
}
const priceOf = (form, size, count, delivery) => size.cents + Math.max(0, count - form.included) * form.extra + (delivery ? form.fee ?? 0 : 0);
/** Price, summary and message have to tell the same number. */
async function checkPrice(t, scene, name, cents) {
  t.equal(`${name}: preço`, centsIn(await scene.text('#price')), cents, scene);
  const rows = await scene.all('#bill dd', (list) => list.map((node) => node.textContent));
  t.equal(`${name}: parcelas somam o total`, rows.slice(0, -1).reduce((sum, text) => sum + (centsIn(text) ?? 0), 0), cents);
  if (!t.phone) return '';
  const { problem, text } = await scene.message('#send');
  t.equal(`${name}: endereço da conversa`, problem, null);
  t.equal(`${name}: total da mensagem`, centsIn(text.slice(Math.max(text.lastIndexOf('Total'), text.lastIndexOf('Subtotal')))), cents);
  return text;
}

export default async function (t) {
  const form = await readForm(t);
  if (!t.need('montagem na página', form?.sizes.length)) return;
  const counts = [...new Set([0, form.included, form.included + 1, form.toppings.length])].filter((count) => count <= form.toppings.length);
  await t.visit('preço de cada combinação', {}, async (scene) => {
    const start = form.sizes.find(({ on }) => on) ?? form.sizes[0];
    for (const size of [start, ...form.sizes.filter((item) => item !== start)]) {
      await scene.press(label(scene, 'size', size.value));
      for (const count of size === start ? counts : [counts.at(-1)]) {
        await setToppings(scene, form, count);
        const text = await checkPrice(t, scene, `${size.value} com ${count}`, priceOf(form, size, count, false));
        if (t.phone) t.ok(`${size.value} com ${count}: mensagem com os itens`, text.includes(size.value) && form.toppings.every((name, i) => text.toLowerCase().includes(name.toLowerCase()) === i < count), { observado: text });
        t.equal(`${size.value} com ${count}: desenho com as mesmas camadas`, await scene.page.locator('#pieces .layer').count(), count);
      }
    }
  });
  await t.visit('aviso do preço', {}, async (scene) => {
    const [value] = form.toppings;
    if (form.toppings.length) await t.announces('mudar o pedido', scene, 'Total', async () => { await scene.press(label(scene, 'topping', value)); await scene.press(label(scene, 'size', form.sizes.at(-1).value)); });
  });
  if (form.ways.includes('entrega')) {
    await t.visit('entrega', {}, async (scene) => {
      const size = form.sizes.find(({ on }) => on) ?? form.sizes[0];
      const count = Math.min(form.included + 1, form.toppings.length);
      await scene.press(label(scene, 'size', size.value));
      await setToppings(scene, form, count);
      await scene.press(label(scene, 'delivery', 'entrega'));
      const text = await checkPrice(t, scene, 'com entrega', priceOf(form, size, count, true));
      t.ok('taxa conhecida soma, desconhecida vira subtotal', /Subtotal/.test(await scene.text('#bill')) === (form.fee === null), { observado: await scene.text('#bill') });
      if (t.phone) t.ok('mensagem diz que é entrega', /entrega/i.test(text), { observado: text });
      await scene.press(label(scene, 'delivery', form.ways.find((way) => way !== 'entrega')));
      await checkPrice(t, scene, 'de volta ao balcão', priceOf(form, size, count, false));
    });
  } else t.skip('entrega', 'este site não oferece entrega');
  await t.visit('tirar e pôr de novo', {}, async (scene) => {
    const size = form.sizes.find(({ on }) => on) ?? form.sizes[0];
    await setToppings(scene, form, form.toppings.length);
    await setToppings(scene, form, 0);
    await setToppings(scene, form, 1);
    await checkPrice(t, scene, 'depois de tirar tudo', priceOf(form, size, 1, false));
    t.equal('sem camada repetida', await scene.page.locator('#pieces .layer').count(), 1);
    // Many quick changes in a row: the last one wins.
    await scene.page.evaluate(() => { const boxes = [...document.querySelectorAll('#build input[name="topping"]')]; for (let i = 0; i < 25; i += 1) boxes[i % boxes.length].click(); });
    await scene.settle();
    const checked = await scene.page.locator('#build input[name="topping"]:checked').count();
    await checkPrice(t, scene, 'depois de 25 toques', priceOf(form, size, checked, false));
  });
  if (!form.hours.length || await t.read(() => !document.querySelector('#sticker'))) { t.skip('selo de aberto', 'este site não tem o selo'); return; }
  const zone = form.zone ?? 'America/Sao_Paulo';
  const week = new Map(form.hours.flatMap(([days, text]) => days.split(' ').map((day) => [Number(day), shifts(text)])));
  const date = ['2027-02-01', '2027-02-02', '2027-02-03', '2027-02-04', '2027-02-05', '2027-02-06', '2027-02-07'].find((day) => week.get(weekdayOf(day))?.length);
  if (!date) { t.skip('selo de aberto', 'nenhum dia com horário'); return; }
  const [from, to] = week.get(weekdayOf(date))[0];
  const eve = (week.get((weekdayOf(date) + 6) % 7) ?? []).some(([, end]) => end - 1440 > from - 1);
  await t.visit('selo de aberto', { at: instantAt(date, from, zone), zone: 'Asia/Tokyo' }, async (scene) => {
    t.ok('na hora de abrir', /Aberto/.test(await scene.text('#sticker')), { observado: await scene.text('#sticker'), scene });
    await scene.tick(instantAt(date, from - 1, zone));
    t.ok('um minuto antes', eve || !/Aberto/.test(await scene.text('#sticker')), { observado: await scene.text('#sticker') });
    await scene.tick(instantAt(date, to, zone));
    t.ok('na hora de fechar', !/Aberto/.test(await scene.text('#sticker')) || week.get(weekdayOf(date)).some(([start]) => start === to), { observado: await scene.text('#sticker') });
  });
}

const total = (scene) => scene.text('#price');
export const variacoes = [
  {
    nome: 'tabela do modelo', telas: ['computador', 'celular'], conferir: (t) => t.visit('tabela', {}, async (scene) => {
      const form = await readForm(t);
      for (const [count, price] of [[0, 'R$ 19'], [2, 'R$ 19'], [3, 'R$ 22'], [6, 'R$ 31']]) {
        await setToppings(scene, form, count);
        t.equal(`500 ml com ${count}`, await total(scene), price, scene);
      }
      await setToppings(scene, form, 3);
      await scene.press(label(scene, 'delivery', 'entrega'));
      t.equal('3 acompanhamentos e entrega', await total(scene), 'R$ 27');
    }),
  },
  {
    nome: 'aberto até de madrugada', editar: (html) => swap(html, 'data-turnos="14:00-23:00"><dt>Sexta e sábado</dt><dd>14h às 23h', 'data-turnos="18:00-02:00"><dt>Sexta e sábado</dt><dd>18h às 2h'), conferir: (t) => t.visit('madrugada', { at: instantAt('2027-02-07', 90, 'America/Sao_Paulo') }, async (scene) => {
      t.ok('domingo, 1h30: ainda aberto', /Aberto\s*até 2h/.test(await scene.text('#sticker')), { observado: await scene.text('#sticker'), scene });
      await scene.tick(instantAt('2027-02-07', 120, 'America/Sao_Paulo'));
      t.ok('às 2h fecha', /^\s*Abre\s*às 15h/.test(await scene.text('#sticker')), { observado: await scene.text('#sticker') });
    }),
  },
  {
    nome: 'taxa desconhecida', editar: (html) => swap(html, ' data-entrega="500"', ''), conferir: (t) => t.visit('sem taxa', {}, async (scene) => {
      await scene.press(label(scene, 'delivery', 'entrega'));
      t.ok('mostra subtotal e taxa a combinar', /Subtotal/.test(await scene.text('#bill')) && /a combinar/.test(await scene.text('#bill')), { observado: await scene.text('#bill'), scene });
      t.ok('a mensagem também', /Subtotal/.test((await scene.message('#send')).text), {});
    }),
  },
  {
    nome: 'item novo sem desenho', editar: (html) => swap(html, '<label><input type="checkbox" name="topping" value="mel" data-desenho="mel"><span>Mel</span></label>', '<label><input type="checkbox" name="topping" value="castanha &amp; côco"><span>Castanha &amp; côco</span></label>'), conferir: (t) => t.visit('sem desenho', {}, async (scene) => {
      const form = await readForm(t);
      await setToppings(scene, form, 6);
      t.equal('preço com o item novo', await total(scene), 'R$ 31');
      t.equal('desenho neutro no lugar', await scene.page.locator('#pieces .layer').count(), 6, scene);
      t.ok('nome inteiro na mensagem', /castanha & côco/.test((await scene.message('#send')).text), { observado: (await scene.message('#send')).text });
    }),
  },
  {
    nome: 'terceiro acompanhamento por R$ 2,99', editar: (html) => swap(html, 'data-extra="300"', 'data-extra="299"'), conferir: (t) => t.visit('centavos', {}, async (scene) => {
      const form = await readForm(t);
      await setToppings(scene, form, 5);
      t.equal('19 + 3 × 2,99', centsIn(await total(scene)), 1900 + 3 * 299, scene);
    }),
  },
];

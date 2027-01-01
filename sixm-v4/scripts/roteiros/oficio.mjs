import { centsIn } from '../lib/roteiro.mjs';
export default async function (t) {
  const dados = await t.read(() => {
    const preco = sel => Number(document.querySelector(sel).dataset.centavos);
    const q = document.querySelector('#amount');
    return { minimo: +q.min, maximo: +q.max, base: preco('[name=format]:checked'), papel: preco('#paper'), prova: preco('#proof') };
  });
  await t.visit('tiragem e revisão', {}, async s => {
    const campo=s.find('#amount');
    await campo.fill(String(dados.maximo+1));
    await s.press('form button');
    t.ok('limite de tiragem', !await s.shows('#review') && !!await s.text('#error'));
    const qtd=Math.min(dados.minimo+2,dados.maximo);
    await campo.fill(String(qtd));
    await s.find('#paper').check();
    await s.find('#proof').check();
    const total=(dados.base+dados.papel)*qtd+dados.prova;
    t.equal('custo unitário e taxa fixa',centsIn(await s.text('#subtotal')),total);
    await s.press('form button');
    t.equal('valor na revisão',centsIn(await s.text('#review dd:last-child')),total);
    await t.keep(s,'revisão');
    await s.press('#edit');
    t.equal('edição conserva a quantidade',await campo.inputValue(),String(qtd));
  });
}

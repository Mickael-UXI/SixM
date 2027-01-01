import { centsIn } from '../lib/roteiro.mjs';
export default async function (t) {
  await t.visit('cesta por unidade', {}, async s => {
    const precos = await s.all('article', els => els.map(el => Number(el.dataset.centavos)));
    await s.press('[data-somar]');
    await s.press('[data-somar]');
    await s.press('article:nth-child(2) [data-somar]');
    t.equal('soma duas porções e outra variedade', centsIn(await s.text('#total')), precos[0]*2+precos[1]);
    await t.keep(s,'cesta parcial');
    await s.press('[data-tirar]');
    t.equal('retira uma porção', centsIn(await s.text('#total')), precos[0]+precos[1]);
    await s.press('#limpar');
    t.ok('cesta vazia', await s.shows('#vazio') && await s.find('[data-tirar]').isDisabled());
    t.equal('total zerado', centsIn(await s.text('#total')), 0);
  });
}

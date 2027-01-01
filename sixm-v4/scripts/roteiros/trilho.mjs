import { centsIn } from '../lib/roteiro.mjs';
export default async function (t) {
  await t.visit('comparação das viagens de trem', {}, async s => {
    const roteiro = await s.text('#sentido');
    const primeira = (await s.text('.viagem strong')).slice(0,5);
    const precos = async () => (await s.all('.viagem b', linhas => linhas.map(n => n.innerText))).map(centsIn);
    const iniciais = await precos();
    await s.find('#hora').fill(primeira);
    t.equal('inclui saída no minuto escolhido', await precos(), iniciais);
    await s.find('#ordem').selectOption('2');
    t.equal('ordem de preço', await precos(), [...iniciais].sort((a,b) => a-b));
    await s.press('#inverter');
    t.equal('inverte as estações', await s.text('#sentido'), roteiro.split(' → ').reverse().join(' → '));
    await t.keep(s, 'trens de volta');
    await s.find('#hora').fill('23:59');
    t.equal('após a última saída', await s.page.locator('.viagem').count(), 0);
    t.ok('explica ausência de partidas', (await s.text('#aviso')).includes('Sem saídas'));
    await s.press('#reset');
    t.equal('restaura ida', await precos(), iniciais);
  });
}

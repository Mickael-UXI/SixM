import { centsIn } from '../lib/roteiro.mjs';
export default async function (t) {
  await t.visit('estimativa, referência e recursos zerados', {}, async s => {
    const total = async () => centsIn(await s.text('#total'));
    const inicial = await total();
    const parcelas = (await s.all('dd', itens => itens.map(n => n.innerText))).map(centsIn);
    t.equal('soma das parcelas', inicial, parcelas.reduce((a,b) => a+b, 0));
    await s.press('#salvar');
    await s.find('#horas').press('Home');
    t.equal('sem horas, só disco e saída', await total(), parcelas[1] + parcelas[2]);
    t.ok('compara com a referência', (await s.text('#comparacao')).includes('a menos'));
    for (const campo of ['disco','trafego','maquinas']) await s.find('#'+campo).press('Home');
    t.equal('sem consumo', await total(), 0);
    await t.keep(s, 'sem consumo');
    await s.press('#reset');
    t.equal('restaurar conta', await total(), inicial);
  });
}

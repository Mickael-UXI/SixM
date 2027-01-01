import { centsIn } from '../lib/roteiro.mjs';
export default async function (t) {
  await t.visit('custo e conflitos de montagem', {}, async s => {
    const preco = async () => centsIn(await s.text('#total'));
    const soma = () => s.all('option:checked', itens => itens.reduce((v,n) => v + Number(n.dataset.centavos), 0));
    const base = await preco();
    t.equal('preço inicial', base, await soma());
    await s.find('#cpu').selectOption({index:1});
    await s.find('#gpu').selectOption({index:2});
    const aviso = await s.text('#aviso');
    t.ok('detecta os dois conflitos', aviso.includes('Soquete incompatível') && aviso.includes('Fonte insuficiente'));
    await t.keep(s, 'incompatibilidades');
    await s.press('#ajustar');
    t.ok('verificação após ajuste', (await s.text('#aviso')).includes('potência compatíveis'));
    const soquetes = await s.all('option[data-socket]:checked', itens => itens.map(n => n.dataset.socket));
    t.equal('soquetes iguais', soquetes[0], soquetes[1]);
    const [cpu,gpu,fonte] = await s.all('option[data-w]:checked', itens => itens.map(n => Number(n.dataset.w)));
    t.ok('reserva de potência', fonte >= Math.ceil((cpu+gpu+80)*1.2));
    t.equal('soma das novas peças', await preco(), await soma());
    await s.press('#reset');
    t.equal('volta à seleção inicial', await preco(), base);
  });
}

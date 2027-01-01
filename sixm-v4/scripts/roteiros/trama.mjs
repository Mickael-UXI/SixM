export default async function (t) {
  await t.visit('lotação, equipamento e planta', {}, async s => {
    const grupo = s.find('#grupo');
    const salas = await s.all('#salas li', els => els.map(el => ({n:Number(el.dataset.capacidade), tela:el.dataset.tela==='1', id:el.dataset.sala})));
    const maior = Math.max(...salas.map(item => item.n));
    const maxTela = Math.max(...salas.filter(item=>item.tela).map(item=>item.n));
    await grupo.fill(String(maior+1));
    t.equal('nenhuma sala comporta o grupo', await s.page.locator('#salas li:not([hidden])').count(),0);
    await grupo.fill(String(maxTela));
    await s.find('#tela').check();
    const disponiveis = salas.filter(item => item.tela && item.n >= maxTela);
    t.equal('lotação exata e tela', await s.page.locator('#salas li:not([hidden])').count(), disponiveis.length);
    await s.press('#salas li:not([hidden]) button');
    t.equal('destaca a sala na planta', await s.find('#planta-'+disponiveis[0].id).getAttribute('data-filtro'),'escolhida');
    await t.keep(s,'sala na planta');
    await s.press('#reset');
    t.equal('limpa os filtros', await s.page.locator('#salas li:not([hidden])').count(),salas.length);
  });
}

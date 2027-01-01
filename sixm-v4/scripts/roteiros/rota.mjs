export default async function (t) {
  const lista = await t.read(() => [...document.querySelectorAll('[data-length]')].map(n=>[+n.dataset.length,+n.dataset.minutes]));
  if (!t.need('trechos', lista.length)) return;
  await t.visit('percurso', {}, async s => {
    const botoes=s.page.locator('[data-length] button');
    const vazio=await s.text('#result');
    let km=0, min=0;
    for (const [i,[d,m]] of lista.entries()) {
      km+=d; min+=m;
      await s.press(botoes.nth(i));
      const resultado=await s.text('#result');
      const partes=resultado.match(/([\d.,]+) km.*?(\d+) h (\d+) min/);
      t.equal('distância e tempo após trecho '+(i+1), partes && [Math.round(+partes[1].replace(',','.')*10),+partes[2]*60+Number(partes[3])], [km,min]);
      t.equal('marcadores ativos',await s.page.locator('[data-pin].on').count(),i+1);
    }
    await t.keep(s,'mapa');
    await s.press('#clear');
    t.equal('recomeçar',await s.text('#result'),vazio);
    t.equal('nenhum ponto ativo',await s.page.locator('[data-pin].on').count(),0);
  });
}

import { centsIn } from '../lib/roteiro.mjs';
export default async function (t) {
  const dados=await t.read(()=>({
    limite:+document.querySelector('#seats').dataset.limit,
    horarios:[...document.querySelectorAll('.sessions button')].map(n=>({valor:+n.dataset.centavos,ocupados:n.dataset.busy.split(/\s+/).filter(Boolean)}))
  }));
  await t.visit('lugares e sessão',{},async s=>{
    for(const [i,h] of dados.horarios.entries()){
      await s.press(s.page.locator('.sessions button').nth(i));
      const livres=s.page.locator('[data-seat]:enabled');
      t.equal('sessão sem seleção inicial',centsIn(await s.text('#total')),0);
      t.equal('ocupação da sala',await s.all('[data-seat]:disabled',ns=>ns.map(n=>n.dataset.seat).sort()),h.ocupados.sort());
      const n=await livres.count();
      if (!n) { t.ok('lotação',await s.find('#review').isDisabled()); continue; }
      for(let j=0;j<Math.min(n,dados.limite+1);j++) await s.press(livres.nth(j));
      const esperado=h.valor*Math.min(n,dados.limite);
      t.equal('limite e preço',centsIn(await s.text('#total')),esperado);
      if (n>dados.limite) t.ok('limite explicado',!!await s.text('#info'));
      const total=await s.text('#total');
      await s.press('#review');
      t.ok('resumo do valor', (await s.text('#summary')).includes(total));
      await t.keep(s,'resumo');
      await s.page.keyboard.press('Escape');
      t.ok('fecha com Escape', !await s.shows('dialog'));
    }
    await s.press('#clear');
    t.equal('limpeza',centsIn(await s.text('#total')),0);
  });
}

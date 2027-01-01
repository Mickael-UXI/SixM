export default async function (t) {
  const respostas = await t.read(() => [...document.querySelectorAll('.exercise')].map(n=>Number(n.dataset.answer)));
  if (!t.need('exercícios',respostas.length)) return;
  await t.visit('resolver, rever e reiniciar', {}, async s => {
    const opcoes=s.page.locator('.exercise:visible .answers button');
    const pontos=()=>s.find('progress').evaluate(n=>n.value);
    await s.press(opcoes.nth(respostas[0]===0?1:0));
    t.ok('erro mantém a etapa', await s.find('#next').isDisabled() && await pontos()===0);
    for(const [i,resposta] of respostas.entries()){
      await s.press(opcoes.nth(resposta));
      t.equal('progresso da atividade '+(i+1), await pontos(),i+1);
      await s.press('#next');
    }
    t.ok('fim visível',await s.shows('#done'));
    await t.keep(s,'conclusão');
    await s.press('#prev');
    t.equal('revisão sem perda',await pontos(),respostas.length);
    await s.press('#restart');
    t.equal('reinício',await pontos(),0);
  });
}

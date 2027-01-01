export default async function (t) {
  await t.visit('provar e guardar peças', {}, async s => {
    const cima = '#cima figure:not([hidden]) figcaption';
    const baixo = '#baixo figure:not([hidden]) figcaption';
    const antes = await s.text(cima);
    await s.press('#trocar-cima');
    const nova = await s.text(cima);
    t.ok('troca a primeira peça', nova !== antes);
    await s.press('#salvar');
    t.ok('mostra as duas peças', (await s.text('#estado')).includes(nova+' + '+await s.text(baixo)));
    await t.keep(s,'dupla de peças');
    await s.press('#trocar-baixo');
    t.ok('alteração libera nova escolha', await s.find('#salvar').isEnabled());
    await s.press('#reset');
    t.equal('restaura coleção', await s.text(cima), antes);
  });
}

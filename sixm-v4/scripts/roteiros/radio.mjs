export default async function (t) {
  await t.visit('grade por dia sem perder programas', {}, async s => {
    const linhas = '#programas li:not([hidden])';
    const titulo = await s.text(linhas + ' h2');
    await s.find('#dia').selectOption('sab');
    await s.press(linhas+' button');
    await s.find('#dia').selectOption('sex');
    await s.press(linhas+' button');
    t.equal('conserva os dois dias', await s.page.locator('#marcados li').count(),2);
    t.ok('sexta antes de sábado', (await s.text('#marcados li')).includes(titulo));
    await t.keep(s,'grade pessoal');
    await s.press(linhas+' button');
    t.equal('remove uma entrada', await s.page.locator('#marcados li').count(),1);
    await s.press('#limpar');
    t.ok('grade vazia', !await s.shows('#marcados'));
  });
}

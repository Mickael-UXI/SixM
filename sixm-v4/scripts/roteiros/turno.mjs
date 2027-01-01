export default async function (t) {
  await t.visit('conflitos, vagas e carga horária', {}, async s => {
    const escala = () => s.all('select', itens => itens.map(n => n.value));
    const horas = () => s.all('dd', itens => itens.map(n => Number.parseInt(n.innerText,10)));
    const inicial = await escala();
    const carga = await horas();
    await s.find('#dia0-1').selectOption(inicial[0]);
    t.equal('evita segundo turno no mesmo dia', await escala(), inicial);
    t.ok('informa conflito', (await s.text('#aviso')).includes('já tem um turno'));
    await s.find('#dia0-0').selectOption('');
    t.ok('a carga diminui', (await horas()).reduce((a,b)=>a+b,0) < carga.reduce((a,b)=>a+b,0));
    await s.press('#vagas');
    t.equal('filtra horários livres', await s.page.locator('select:visible').count(), inicial.filter(v => !v).length + 1);
    await t.keep(s, 'vagas');
    await s.find('#dia0-0').selectOption(inicial[0]);
    t.equal('horas recompostas', await horas(), carga);
    await s.press('#reset');
    t.equal('restaura escala', await escala(), inicial);
  });
}

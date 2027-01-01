export default async function (t) {
  await t.visit('contraste, inversão e CSS', {}, async s => {
    const fundo = s.find('#fundo'), texto = s.find('#texto'), css = s.find('#css');
    const original = await css.inputValue();
    await fundo.fill('#ffffff');
    await texto.fill('000000');
    t.equal('preto sobre branco', await s.text('#leitura'), '21,00∶1 · AAA');
    await s.press('#inverter');
    t.ok('variável invertida', (await css.inputValue()).includes('--fundo: #000000'));
    await texto.fill('#000000');
    t.equal('cores idênticas', await s.text('#leitura'), '1,00∶1 · Abaixo de AA');
    await texto.fill('#zzz');
    t.equal('sem código inválido', await css.inputValue(), '');
    t.ok('campo inválido sinalizado', await texto.getAttribute('aria-invalid') === 'true');
    await s.press('#reset');
    t.equal('recupera código', await css.inputValue(), original);
    await s.press('#selecionar');
    t.equal('seleciona CSS completo', await css.evaluate(n=>n.selectionEnd-n.selectionStart), original.length);
    await t.keep(s, 'paleta restaurada');
  });
}

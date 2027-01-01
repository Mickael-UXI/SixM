export default async function (t) {
  await t.visit('comparação em três posições e pelo teclado', {}, async s => {
    await s.press('#fria');
    t.equal('só luz fria', await s.find('#divisao').inputValue(), '100');
    await s.press('#quente');
    t.ok('só luz quente', !await s.shows('#linha') && (await s.text('#estado')).includes('100% quente'));
    await s.press('#centro');
    t.equal('divide ao meio', await s.find('#divisao').inputValue(), '50');
    await s.find('#divisao').press('ArrowRight');
    t.equal('teclado move a imagem', await s.find('#foto').evaluate(el => el.style.getPropertyValue('--divisao')), '51%');
    await t.keep(s,'iluminação dividida');
  });
}

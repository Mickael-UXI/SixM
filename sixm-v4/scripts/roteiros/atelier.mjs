import { centsIn } from '../lib/roteiro.mjs';
export default async function (t) {
  await t.visit('largura, estimativa e troca de peça', {}, async s => {
    const campo = s.find('#largura');
    const base = Number(await campo.getAttribute('data-centavos'));
    const prateleira = Number(await s.find('#qtd').getAttribute('data-centavos'));
    const max = Number(await campo.getAttribute('max'));
    const inicial = await campo.inputValue();
    await campo.fill(String(max + 1));
    await s.press('#calcular');
    t.equal('recusa largura excessiva', await campo.getAttribute('aria-invalid'), 'true');
    await campo.fill(String(max));
    await s.find('#qtd').selectOption('1');
    await s.press('#calcular');
    t.equal('uma prateleira', centsIn(await s.text('#total')), Math.round(base*max/100) + prateleira);
    await t.keep(s,'estimativa');
    await campo.fill('');
    t.equal('não mostra valor antigo', await s.text('#total'), '');
    await s.press('#restaurar');
    t.equal('volta à largura inicial', await campo.inputValue(), inicial);
  });
}

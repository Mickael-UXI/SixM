/** Passos declarativos em JSON, sem injetar código nem acionar destinos externos. */
import { readFile } from 'node:fs/promises';
import { centsIn } from './estatico.mjs';
const acoes = ['clicar','alterar','selecionar'];
const checagens = ['visivel','oculto','texto','total','link'];
const campos = new Set([...acoes,...checagens,'valor','contem','centavos','fragmento','mensagem']);
export function validar(passos) {
  if (!Array.isArray(passos) || !passos.length || passos.length>100) throw Error('Use de 1 a 100 passos.');
  let provas=0;
  for (const [i,p] of passos.entries()) {
    const erro = () => { throw Error('Passo '+(i+1)+' inválido. Consulte references/testes.md.'); };
    if (!p || Array.isArray(p) || typeof p!=='object' || Object.keys(p).some(k=>!campos.has(k))) erro();
    const comandos = acoes.filter(k=>k in p);
    const testes = checagens.filter(k=>k in p);
    if (comandos.length>1 || !comandos.length && !testes.length) erro();
    for(const k of [...comandos,...testes]) if (typeof p[k]!=='string'|| !p[k].trim()) erro();
    if (('alterar' in p || 'selecionar' in p) && !['string','number'].includes(typeof p.valor)) erro();
    if ('texto' in p && (typeof p.contem!=='string' || !p.contem)) erro();
    if ('total' in p && (!Number.isSafeInteger(p.centavos) || p.centavos<0)) erro();
    if ('link' in p && ![p.fragmento,p.mensagem].some(v=>typeof v==='string' && v)) erro();
    provas+=testes.length;
  }
  if (!provas) throw Error('O cenário precisa verificar um resultado.');
  return passos;
}
export async function carregar(file) {
  const passos=validar(JSON.parse(await readFile(file,'utf8')));
  return t=>t.visit('cenário personalizado',{},async s=>{
    for (const [i,p] of passos.entries()) {
      const nome='passo '+(i+1)+' · ';
      if (p.clicar) {
        const externo=await s.find(p.clicar).evaluate(n=>{
          const a=n.closest('a[href]');
          return a && a.origin!==location.origin;
        });
        if(externo) throw Error('Verifique o endereço com link, sem abrir o destino externo.');
        await s.press(p.clicar);
      }
      if(p.alterar) await s.find(p.alterar).fill(String(p.valor));
      if(p.selecionar) await s.find(p.selecionar).selectOption(String(p.valor));
      await s.settle();
      if(p.visivel) t.ok(nome+'visível',await s.shows(p.visivel));
      if(p.oculto) t.ok(nome+'oculto',!await s.shows(p.oculto));
      if(p.texto) t.ok(nome+'conteúdo',(await s.text(p.texto)).includes(p.contem));
      if(p.total) t.equal(nome+'valor em centavos',centsIn(await s.text(p.total)),p.centavos);
      if(p.link){
        const href=await s.find(p.link).getAttribute('href');
        if(!href) throw Error('Link sem destino');
        if(p.fragmento) t.ok(nome+'destino',href.includes(p.fragmento));
        if(p.mensagem) t.ok(nome+'mensagem',(new URL(href,s.page.url()).searchParams.get('text') || '').includes(p.mensagem));
      }
      await t.keep(s,'passo '+(i+1));
    }
  });
}

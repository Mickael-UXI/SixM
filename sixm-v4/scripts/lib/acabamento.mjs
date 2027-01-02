import {readFile} from 'node:fs/promises';
import {join,posix} from 'node:path';
import {decodePng} from './png.mjs';

// Leia somente CSS e marcação. Um indício não comprova o estilo que vence a cascata.
export async function indicios(site){
 const notas=[];
 const css=(file,s,base=1)=>{
  const rules=[
   [2,/(?:linear|radial|conic)-gradient\((?![^,)]*\bin\s+oklch\b)/i,'Confira a interpolação em OKLCH e preserve texturas intencionais.'],
   [3,/(?:box|text)-shadow\s*:[^;{}]*(?:black\b|gr[ae]y\b|#(?:000(?:000)?|([a-f\d])\1\1\1\1\1)\b|rgba?\(0[, ]+\s*0[, ]+\s*0\b)/i,'Derive a sombra do fundo e reduza a luminosidade.'],
   [5,/font-weight\s*:\s*[123]\d\d\s*[;}]/i,'Se o texto tiver menos de 18 px, use no mínimo 400.'],
   [12,/transition(?:-property)?\s*:\s*(?:all|width|height|top|left|right|bottom|margin|padding)\b/i,'Meça a animação e prefira transform e opacity.'],
   [14,/(?:^|[^\d.])100vh\b/i,'Use 100svh ou 100dvh. Confira se já há substituição posterior.'],
   [15,/outline(?:-width)?\s*:\s*(?:none|0)\b/i,'Verifique o contorno de teclado e o modo de alto contraste.']
  ];
  const cleaned=s.replace(/\/\*[\s\S]*?\*\//g,m=>m.replace(/[^\n]/g,' '));
  for(const [i,row] of cleaned.split('\n').entries())for(const [regra,rx,acao] of rules)
   if(rx.test(row))notas.push({regra,arquivo:file,linha:base+i,problema:row.trim().slice(0,170),acao});
 };
 for(const file of site.files.filter(x=>/\.css$/i.test(x)))css(file,await readFile(join(site.root,file),'utf8'));
 for(const [file,page] of site.pages){
  for(const m of page.source.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi))css(file,m[1],page.source.slice(0,m.index).split('\n').length);
  const el=page.elements,head=el.find(n=>n.tag==='head');
  const meta=k=>el.find(n=>n.tag==='meta'&&n.attrs.property===k);
  const issue=(k,msg)=>notas.push({regra:16,arquivo:file,linha:meta(k)?.line??head?.line??1,problema:msg,acao:'Confira o PNG de 1200 × 630 e use HTTPS no endereço público.'});
  for(const k of ['og:title','og:description','og:image'])if(!meta(k)?.attrs.content?.trim())issue(k,'Falta '+k);
  for(const [k,v] of [['og:image:width','1200'],['og:image:height','630']])if(meta(k)&&meta(k).attrs.content!==v)issue(k,k+' deve ser '+v);
  const url=meta('og:image')?.attrs.content;
  if(url&&!/^https:\/\//i.test(url)){
   const rel=posix.normalize(posix.join(posix.dirname(file),url.split(/[?#]/)[0]));
   if(!site.files.includes(rel))issue('og:image','Capa local ausente.');
   else if(/\.png$/i.test(rel)){
    try{
     const {width,height}=decodePng(await readFile(join(site.root,rel)));
     if(width!==1200||height!==630)issue('og:image','Capa local de '+width+' × '+height+'.');
    }catch{issue('og:image','Não foi possível medir o PNG da capa.')}
   }
  }
 }
 return notas;
}

// Executada no próprio navegador por page.evaluate. Mede a área visível após carregar fontes.
export function medirTela(){
 const falhas=[],secoes=[];
 const vw=document.documentElement.clientWidth;
 const nome=n=>n.id?'#'+n.id:n.tagName.toLowerCase()+'.'+[...n.classList].join('.');
 const falha=(regra,n,motivo)=>falhas.push({regra,elemento:nome(n),motivo});
 if(document.documentElement.scrollWidth>vw+1)falha(13,document.body,'Documento maior que a janela');
 for(const n of document.querySelectorAll('body *')){
  const b=n.getBoundingClientRect();
  if(!b.width||!b.height||n.closest('[hidden],template')||!(n instanceof HTMLElement))continue;
  const st=getComputedStyle(n);
  if(st.visibility==='hidden')continue;
  if(n.matches('header,main,footer,article,section,aside,nav,figure,[role=region],.abertura,.texto,.sx-painel')){
   // Uma faixa navegável pode conter mais itens do que cabem de uma vez.
   // Meça a caixa externa sempre. Só separe a rolagem quando identificada e focável.
   const faixa=['auto','scroll'].includes(st.overflowX)&&n.tabIndex>=0&&n.getAttribute('role')==='region'&&!!n.getAttribute('aria-label')?.trim();
   const interno=Math.max(0,n.scrollWidth-n.clientWidth);
   const excesso=Math.max(0,-b.left,b.right-vw,faixa?0:interno);
   secoes.push({elemento:nome(n),excesso,rolagemInterna:faixa?interno:0});
   if(excesso>1)falha(13,n,'Excesso horizontal de '+excesso+' px');
  }
  if(n.matches('.acao,button,input[type=submit],input[type=button],[role=button]')){
   if(!st.whiteSpace.includes('nowrap')||n.scrollWidth>n.clientWidth+1)falha(4,n,'Confira rótulo, largura e nowrap');
  }
  if(parseFloat(st.fontSize)<18&&Number(st.fontWeight)<400&&[...n.childNodes].some(c=>c.nodeType===3&&c.textContent.trim()))falha(5,n,'Peso '+st.fontWeight+' em '+st.fontSize);
  if(n.matches('code,kbd,samp,[data-cupom],[data-codigo],[data-pedido]')&&!st.fontVariantNumeric.includes('slashed-zero'))falha(9,n,'Ative o zero cortado');
 }
 for(const a of document.querySelectorAll('.abertura,.sx-cena')){
  const nodes=[...a.querySelectorAll('.texto>h1,.texto>h2,.texto>p,.texto>.acao,figure,.sx-onda')].filter(n=>n.getClientRects().length);
  const x=n=>n.getBoundingClientRect().left+(n.matches('.arte')?parseFloat(getComputedStyle(n).paddingLeft):0);
  for(const n of nodes.slice(1))if(Math.abs(x(n)-x(nodes[0]))>1)falha(6,n,'Borda deslocada em '+Math.round(x(n)-x(nodes[0]))+' px');
 }
 return {largura:vw,secoes,falhas};
}

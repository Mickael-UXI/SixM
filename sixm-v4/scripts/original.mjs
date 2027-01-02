#!/usr/bin/env node
/** Gera uma composição a partir do briefing, sem copiar os sites do catálogo. */
import { readFile, writeFile, copyFile, mkdir, realpath, rm } from 'node:fs/promises';
import { join, resolve, dirname } from 'node:path';
import { SKILL } from './lib/estatico.mjs';
import { insideOf } from './lib/conferir.mjs';
import { capa, metadados } from './lib/capa.mjs';
import { contrast } from './lib/png.mjs';

const directions = {
  minimal:    ['Apple minimalista','central','f8f8fa','17171b','174cc2','sans',24,'arcos'],
  saas:       ['SaaS premium','dupla','f0f3ff','141938','423bc0','sans',9,'trilha'],
  cyber:      ['Cyberpunk','faixa','100e1a','f6edff','66ffce','mono',0,'onda'],
  brutal:     ['Brutalismo moderno','bruto','ffed47','181616','1d1b19','sans',0,'blocos'],
  editorial:  ['Luxo editorial','invertida','f6f0e2','30251e','713418','serif',0,'onda'],
  orbital:    ['Tecnologia espacial','central','091426','edf7ff','a5d6ff','mono',32,'orbita'],
  bento:      ['Bento Grid','mosaico','faf8f1','16251e','275a31','sans',22,'blocos'],
  vidro:      ['Glassmorphism','vidro','1f2349','f0f8ff','b6f2ec','sans',20,'orbita'],
  industrial: ['Industrial futurista','tecnico','edebe4','1b1b19','913309','mono',2,'trilha'],
  loja:       ['E-commerce de luxo','dupla','fff8f8','2b1c21','5a1527','serif',2,'arcos'],
  dados:      ['Dashboard empresarial','tabela','f1f7f7','102832','005563','sans',6,'trilha'],
  cinema:     ['Portfólio cinematográfico','filme','141416','faf7ef','ffab7b','serif',0,'onda']
};
const [input, dest, style, signature, ...rest] = process.argv.slice(2);
if (input === '--listar') {
  for (const [key,[name,layout]] of Object.entries(directions)) console.log(key, '·', name, '·', layout);
  process.exit(0);
}
function must(ok,msg) { if(!ok) throw Error(msg); }
function esc(str){
  return str.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
}
const clean = v => typeof v === 'string' && v.trim().length && v.length <= 1600 && !/[\u0000-\u0008]/.test(v);
function art(kind,steps) {
  function stroke(i) {
    const n=i/(steps-1);
    switch(kind) {
      case 'arcos': return `<rect rx="${22+n*62}" x="${22+i*6}" y="${28+i*4}" width="${535-i*12}" height="${310-i*8}"/>`;
      case 'orbita': return `<ellipse cx="288" cy="180" rx="162" ry="62" transform="rotate(${n*160} 288 180)"/>`;
      case 'blocos': return `<rect x="${i*546/steps+15}" y="${30+130*(1-n)}" width="${520/steps}" height="${175+n*130}" fill="currentColor" opacity="${0.3+n*.7}"/>`;
      case 'trilha': return `<path d="M12 ${100+i*9} H132 L209 ${24+i*9} H417 L524 ${132+i*9} H566"/>`;
      default: return `<path d="M10 ${235+i*4} Q136 ${285+i*4} 240 ${135+i*8} T410 ${130+i*6} Q500 ${253-i*4} 566 ${155+i*7}"/>`;
    }
  }
  return `<figure class="arte" aria-hidden="true"><svg preserveAspectRatio="xMinYMid meet" viewBox="0 0 576 360" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" stroke-width="2">${Array.from({length:steps},(_,i)=>stroke(i)).join('')}</svg></figure>`;
}
async function run(){
  must(input && dest && !rest.length,'Uso: node scripts/original.mjs brief.json pasta-nova [direcao] [jmapp|nullstore|drav] ou --listar');
  const b=JSON.parse(await readFile(input,'utf8'));
  for(const key of ['marca','titulo','descricao','acao','secao']) must(clean(b?.[key]),'Revise o campo '+key);
  must(Array.isArray(b.itens) && b.itens.length>=1 && b.itens.length<=24 && b.itens.every(row=>Array.isArray(row)&&row.length===2&&row.every(clean)),'itens precisa conter de 1 a 24 pares de textos');
  const skin=signature??b.assinatura??'';
  must(['','jmapp','nullstore','drav'].includes(skin),'Assinatura inválida. Use jmapp, nullstore ou drav.');
  const id=style??b.direcao;
  must(Object.hasOwn(directions,id),'Direção inválida. Veja --listar.');
  const [,layout,bg,ink,action,type,radius,drawing]=directions[id];
  const fonts={serif:'Georgia,serif',mono:'ui-monospace,monospace',sans:'system-ui,sans-serif'};
  const rgb=hex=>[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16));
  const white=contrast(rgb(action),[255,255,255]), black=contrast(rgb(action),[0,0,0]);
  must(contrast(rgb(bg),rgb(ink))>=4.5 && Math.max(white,black)>=4.5 && contrast(rgb(bg),rgb(action))>=3,'Contraste insuficiente');
  const tokens={fundo:'#'+bg,tinta:'#'+ink,acao:'#'+action,sobre:white>black?'#ffffff':'#000000',raio:radius+'px',fonte:fonts[type],peso:type==='serif'?400:700,tracking:type==='mono'?'-0.035em':'-0.045em'};
  // Conserve a luminosidade do tema e derive os neutros da cor principal.
  const hue=id==='brutal'?tokens.fundo:tokens.acao;
  const tone=(color,c)=>`oklch(from ${hue} ${color} ${c} h)`;
  const dark=white<black;
  if(id!=='brutal'){
    tokens.fundo=tone(dark?'.17':'.97',dark?'.026':'.014');
    tokens.tinta=tone(dark?'.95':'.21','.025');
  }else tokens.tinta=tokens.acao=tone('.21','.03');
  tokens.sobre=tone(white>black?'.995':'.115','.004');
  const css=':root{\n'+Object.entries(tokens).map(([k,v])=>'  --'+k+': '+v+';').join('\n')+'\n}\n';
  const [brand,title,desc,cta,section]=[b.marca,b.titulo,b.descricao,b.acao,b.secao].map(esc);
  if(b.acaoCurta!==undefined)must(clean(b.acaoCurta),'Revise a ação curta.');
  const cabe=t=>[...t].reduce((n,c)=>n+(/[MW@%]/.test(c)?1.7:1),0)<=18;
  const short=b.acaoCurta?.trim() || (!cabe(b.acao.trim())?'Ver guia':b.acao.trim());
  must(clean(short)&&cabe(short),'Use uma ação curta com até 18 caracteres.');
  const label=short===b.acao?'':` aria-label="${esc(short)} · ${cta}"`;
  const social=metadados(b.urlPublica);
  const mark=art(drawing,Math.min(20,9+b.itens.length));
  const summary=`<section class="indice" id="guia" tabindex="-1" aria-labelledby="topico"><h2 id="topico">${section}</h2>
${b.itens.map(([key,value])=>'<details><summary>'+esc(key)+'</summary><p>'+esc(value)+'</p></details>').join('\n')}
</section>`;
  const feature=`<div class="texto"><h1>${title}</h1><p>${desc}</p><a class="acao" href="#guia"${label}>${esc(short)}<span aria-hidden="true">↓</span></a></div>`;
  const combined=['tabela','mosaico'].includes(layout);
  const body=`<!doctype html>
<html lang="pt-BR"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${brand} · ${title}</title>
<meta name="description" content="${desc}"><meta property="og:title" content="${title}"><meta property="og:description" content="${desc}">
${social}
<link rel="icon" href="marca.svg"><link rel="stylesheet" href="tema.css"><link rel="stylesheet" href="sistema.css">${skin?'<link rel="stylesheet" href="assinaturas.css">':''}</head>
<body class="sx" data-demo${skin?' data-assinatura="'+skin+'"':''}>
<a class="pular" href="#principal">Pular para o conteúdo</a>
<header class="quadro linha" id="inicio"><strong>${brand}</strong><a href="#guia">${section}</a></header>
<main id="principal" class="quadro"><div class="abertura ${layout}">${feature}${layout==='tabela'?'':mark}${combined?summary:''}</div>${combined?'':summary}</main>
<footer class="quadro linha"><span>${brand}</span><a href="#inicio">Voltar ao início ↑</a></footer>
</body></html>\n`;
  const out=resolve(dest);
  let parent=dirname(out);
  while(!(await realpath(parent).catch(()=>null))){
    must(parent!==dirname(parent),'Caminho inacessível.');
    parent=dirname(parent);
  }
  const base=await realpath(parent);
  must(!insideOf(await realpath(SKILL),base),'Escolha uma pasta nova fora da skill.');
  await mkdir(dirname(out),{recursive:true});
  await mkdir(out);
  try{
    await writeFile(join(out,'index.html'),body);
    await writeFile(join(out,'tema.css'),css);
    await writeFile(join(out,'capa.png'),capa(b.marca,({jmapp:'5231bb',nullstore:'7131d7',drav:'ffa94d'})[skin]??(id==='brutal'?bg:action)));
    await writeFile(join(out,'marca.svg'),`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><path fill="#${action}" d="M0 0h40v40H0z"/><path d="M7 29L20 9l13 20H7Z" stroke="${tokens.sobre}" stroke-width="3" fill="none"/></svg>`);
    if(skin) await copyFile(join(SKILL,'assets/estudio/assinaturas.css'),join(out,'assinaturas.css'));
    await copyFile(join(SKILL,'assets/estudio/sistema.css'),join(out,'sistema.css'));
  } catch(e){await rm(out,{recursive:true,force:true});throw e;}
  console.log('Protótipo autoral em',out,'·',directions[id][0],'· confira o conteúdo e os links antes de retirar data-demo.');
}
run().catch(e=>{console.error(e.message);process.exitCode=1;});

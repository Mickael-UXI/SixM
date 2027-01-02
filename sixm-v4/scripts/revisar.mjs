#!/usr/bin/env node
// Adaptação SixM em português das rotinas audit, harden, adapt e clarify do Impeccable.
// Implementação local e comparação novas. Créditos em references/direcao.md.
import { indicios } from './lib/acabamento.mjs';
import { readSite } from './lib/estatico.mjs';
import { inside,textOf } from './lib/html.mjs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath,pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const cmd=promisify(execFile);
const tool=fileURLToPath(new URL('./auditar.mjs',import.meta.url));
const ranks=['bloqueio','alta','revisar'];
async function inspect(dir){
  const site=await readSite(dir);
  if(!site.main || site.escaping?.length) throw Error('Escolha uma pasta de site com index.html e recursos locais válidos.');
  const args=[tool,resolve(dir)];
  const raw=await cmd(process.execPath,args,{maxBuffer:4*1024*1024}).catch(e=>{if(e.code===1&&e.stdout)return e;throw e;});
  const audit=JSON.parse(raw.stdout);
  const hits=[];
  const log=(prioridade,area,problema,acao,arquivo,linha=null)=>hits.push({prioridade,area,arquivo,linha,problema,acao});
  for(const [name,reason] of audit.falhas)log('bloqueio',name,reason,'Reproduza a falha com check.mjs e repita o mesmo caso após o ajuste.','projeto');
  for(const {area,motivo,acao} of audit.alertas)log('revisar',area,motivo,acao,'projeto');
  for(const [file,page] of site.pages){
    const labels=new Map(page.elements.filter(e=>e.attrs.id).map(e=>[e.attrs.id,e]));
    for(const node of page.elements){
      const {attrs:a,tag,line}=node;
      const note=(p,area,msg,todo)=>log(p,area,msg,todo,file,line);
      if(inside(node,e=>'hidden' in e.attrs||['template','noscript'].includes(e.tag)))continue;
      if(['a','button'].includes(tag)||a.role==='button'){
        const label=(a['aria-labelledby']??'').split(/\s+/).filter(id=>id&&labels.has(id)).map(id=>textOf(page,labels.get(id))).join(' ').trim();
        const alt=page.elements.find(x=>x.tag==='img'&&x.attrs.alt&&inside(x.parent,p=>p===node))?.attrs.alt;
        const name=(label||a['aria-label']?.trim()||textOf(page,node)||alt||a.title||'').trim();
        if(!name)note('alta','acessibilidade','Controle sem nome identificável no HTML.','Forneça texto ou nome acessível e confira o resultado no navegador.');
        if(/^(clique aqui|saiba mais|ver mais|ok|aqui|continuar|enviar|submit|learn more)$/i.test(name))note('revisar','texto','Ação genérica.','Confira se o destino é claro. Prefira um verbo com objeto, como “Comparar tarifas”.');
        if(a.role==='button'&&!['button','input'].includes(tag)&&!(tag==='a'&&a.href)&&!(Number(a.tabindex)>=0))note('alta','teclado','Botão personalizado fora da ordem de tabulação.','Use um button nativo e teste Enter e Espaço.');
      }
      if(Number(a.tabindex)>0)note('revisar','teclado','Ordem de foco imposta por número positivo.','Confira a sequência de leitura com Tab e Shift+Tab.');
      if(tag==='form'&&(!a.method||a.method.toLowerCase()==='get')&&page.elements.some(x=>x.tag==='input'&&x.attrs.type?.toLowerCase()==='password'&&inside(x,p=>p===node)))
        note('alta','dados','O formulário com senha tem método GET ou omite o método.','Use POST para o envio e verifique também o comportamento sem JavaScript.');
      if(tag==='input'&&['email','password','tel'].includes(a.type)&&!a.autocomplete)note('revisar','formulário','Preenchimento automático sem finalidade explícita.','Use o autocomplete adequado à tarefa e à conta.');
      if(tag==='video'&&'autoplay' in a&&!('controls'in a))note('revisar','movimento','Vídeo automático sem controles nativos.','Confirme uma pausa acessível e uma alternativa estática.');
      if(tag==='img'&&/^((img|foto|imagem)[-_\s]?\d*|.+\.(png|jpe?g|webp))$/i.test(a.alt??''))note('revisar','texto','Texto alternativo genérico ou nome de arquivo.','Descreva a informação relevante ou use alt vazio para decoração.');
      if(tag==='table'&&!a['aria-label']&&!a['aria-labelledby']&&!page.elements.some(x=>x.tag==='caption'&&x.parent===node))note('revisar','dados','Tabela sem título programático.','Identifique o conjunto e as unidades no caption.');
    }
  }
  for(const item of await indicios(site))hits.push({...item,area:'acabamento '+item.regra,prioridade:'revisar'});
  hits.sort((a,b)=>ranks.indexOf(a.prioridade)-ranks.indexOf(b.prioridade));
  return {contagem:Object.fromEntries(ranks.map(r=>[r,hits.filter(x=>x.prioridade===r).length])),achados:hits};
}
export async function revisar(dir,before){
  const now=await inspect(dir);
  if(before){
    const old=await inspect(before);
    now.variacaoPorPrioridade=Object.fromEntries(ranks.map(k=>[k,now.contagem[k]-old.contagem[k]]));
    const remaining=[...old.achados],added=[];
    for(const n of now.achados){
      const index=remaining.findIndex(a=>a.area===n.area&&a.arquivo===n.arquivo&&a.problema===n.problema);
      if(index===-1)added.push(n);else remaining.splice(index,1);
    }
    now.novos=added;now.naoDetectadosAgora=remaining;
  }
  now.limite='Inspeção estática. Uma ausência de alertas não comprova qualidade visual. Compare no navegador o foco, o texto em 320 px, a recuperação do erro e o resultado da ação.';
  return now;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  try{
    const [dir,opt,base,...extra]=process.argv.slice(2);
    if(!dir||extra.length||(opt!==undefined&&(opt!=='--antes'||!base)))throw Error('Uso: node scripts/revisar.mjs pasta [--antes pasta-anterior]');
    const report=await revisar(dir,base);
    console.log(JSON.stringify(report,null,2));
    if(report.contagem.bloqueio)process.exitCode=1;
  }catch(e){console.error(e.message);process.exitCode=1;}
}

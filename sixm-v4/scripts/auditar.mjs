#!/usr/bin/env node
/** Inspeção estática complementar. Os alertas de composição pedem julgamento humano. */
import { readFile, stat, writeFile } from 'node:fs/promises';
import { join, extname } from 'node:path';
import { readSite } from './lib/estatico.mjs';
import { textOf, inside } from './lib/html.mjs';
import { checkSite } from './lib/conferir.mjs';


const [folder, ...args]=process.argv.slice(2);
const md = s=>String(s).replace(/[\\`*_{}[\]()#+.!|<>~&]/g,'\\$&').replace(/[\n\r]+/g,' ').trim();
const count=(s,r)=>[...s.matchAll(r)].length;
const context=el=>[el.tag,el.parent?.tag,el.parent?.parent?.tag].filter(Boolean).join('/');
const shape = node=>node.tag==='section'?'section':node.tag==='h1'||node.tag==='h2'?node.tag:context(node);
function profile(site){
  const tree=site.main.elements.filter(e=>inside(e,x=>x.tag==='main') && /^(article|section|h[12]|form|nav|button|details|figure|table|aside|svg|img|ol|ul|a)$/.test(e.tag)).map(shape);
  const keys=new Set();
  for(let i=0;i<tree.length-2;i++) keys.add(tree.slice(i,i+3).join('·'));
  return keys;
}
async function scan(){
  if(!folder||args.length%2)throw Error('Uso: node scripts/auditar.mjs pasta [--comparar outra-pasta] [--readme arquivo-novo.md]');
  const options=new Map();
  for(let n=0;n<args.length;n+=2){
    if(!['--comparar','--readme'].includes(args[n])||options.has(args[n]))throw Error('Parâmetro desconhecido ou repetido: '+args[n]);
    options.set(args[n],args[n+1]);
  }
  const {site,report}=await checkSite(folder,{parts:['estatico']});
  if(!site.main || site.escaping?.length) throw Error('A pasta precisa ter index.html e recursos locais sem links externos ao diretório.');
  const page=site.main, elements=page.elements;
  const find=tag=>elements.filter(e=>e.tag===tag);
  const alerts=[], suggest=(area,motivo,acao)=>alerts.push({area,motivo,acao});
  const style=[...find('style').map(e=>e.raw)];
  const bytes={html:0,css:0,js:0,imagens:0,fontes:0,outros:0};
  for(const file of site.files){
    const ext=extname(file).toLowerCase().slice(1),path=join(site.root,file);
    const kind=['js','mjs'].includes(ext)?'js':/^(png|jpe?g|avif|webp|svg|gif)$/.test(ext)?'imagens':/^(woff2?|ttf|otf)$/.test(ext)?'fontes':['css','html'].includes(ext)?ext:'outros';
    const size=(await stat(path)).size; bytes[kind]+=size;
    if(kind==='css')style.push(await readFile(path,'utf8'));
    if(kind==='imagens'&&size>500000)suggest('peso',file+' excede 500 kB','Considere uma variante menor para a largura usada.');
  }
  const css=style.join('\n').replace(/\/\*[\s\S]*?\*\//g,'');
  const radius=count(css,/border-radius\s*:/gi),gradients=count(css,/(?:linear|radial|conic)-gradient\(/gi);
  const cards=elements.filter(e=>e.tag==='article'||/(?:^|\s)(?:card|cartao|tile|panel)(?:\s|__|$)/i.test(e.attrs.class??'')).length;
  const copy=page.texts.filter(t=>!inside(t.parent,n=>['title','svg','script','style','textarea'].includes(n.tag))).map(t=>t.text).join(' ').replace(/\s+/g,' ');
  const placeholders=copy.match(/(?:solu[cç][oõ]es inovadoras|pr[oó]ximo n[ií]vel|transforme seu neg[oó]cio|experi[eê]ncia [uú]nica|o futuro (?:come[cç]a|chegou)|lorem ipsum|desbloqueie o potencial|revolucione)/gi)??[];
  if(placeholders.length)suggest('texto',placeholders.join(' / '),'Troque o slogan por uma tarefa, um objeto e um resultado observável.');
  if(cards>=6)suggest('composição',cards+' artigos ou cartões','Agrupe por decisão. Teste lista, tabela ou comparação se a repetição atrapalhar a leitura.');
  if(radius>=10)suggest('forma',radius+' declarações de raio','Confira se conteúdo, rótulos e ações parecem o mesmo tipo de controle.');
  if(gradients>=5||count(css,/text-shadow:|drop-shadow\(|0\s+0\s+(?:[1-9]\d+)px/gi)>=6)suggest('efeitos',gradients+' gradientes e possíveis brilhos','Desative a decoração temporariamente e confira se a hierarquia sobrevive.');
  const sections=find('section').map(e=>elements.filter(x=>x.parent===e).map(x=>x.tag).join(' ')).filter(Boolean);
  if(sections.some(x=>sections.filter(s=>s===x).length>=3)) suggest('ritmo','Três ou mais seções com os mesmos filhos diretos','Reveja ordem, formato de prova e distribuição da informação.');
  const hs=elements.filter(e=>/^h[1-6]$/.test(e.tag));
  if(hs.some((el,i)=>i>0&&Number(el.tag[1])>Number(hs[i-1].tag[1])+1))suggest('hierarquia','Salto na ordem dos títulos','Organize as seções com níveis consecutivos.');
  if(!find('main').length)suggest('acessibilidade','Falta a região main','Identifique o conteúdo principal.');
  const ids=new Set(find('label').map(e=>e.attrs.for));
  for (const e of elements.filter(e=>['input','select','textarea'].includes(e.tag)&&!['submit','hidden','button','reset','image'].includes(e.attrs.type))){
    if(!e.attrs['aria-label']&&!e.attrs['aria-labelledby']&&!inside(e,n=>n.tag==='label')&&(!e.attrs.id||!ids.has(e.attrs.id)))suggest('acessibilidade','Campo sem rótulo na linha '+e.line,'Associe label e id ou um nome acessível.');
  }
  if(find('img').some(e=>!e.attrs.width||!e.attrs.height))suggest('estabilidade','Imagem sem dimensões em HTML','Confirme que o CSS ou o HTML reservam o espaço de cada imagem.');
  const title=find('title').find(e=>!inside(e,n=>n.tag==='svg'))?.raw??'';
  const desc=find('meta').find(e=>e.attrs.name==='description')?.attrs.content??'';
  if(!title||!desc||desc.trim()===title.trim()) suggest('SEO','Título ou descrição ausente, ou os dois são iguais','Escreva um título específico e um resumo complementar.');
  if(!find('link').some(e=>e.attrs.rel==='canonical'))suggest('SEO','URL canônica ausente','Defina apenas quando o endereço público for conhecido.');
  if(bytes.js+bytes.css+bytes.html>400000||bytes.fontes>350000)suggest('peso','Recursos textuais ou fontes acima do orçamento inicial','Meça bytes transferidos, remova pesos sem uso e divida recursos por rota.');
  let similaridade=null;
  if(options.has('--comparar')){
    const other=await readSite(options.get('--comparar'));
    if(!other.main) throw Error('A comparação precisa de outro index.html.');
    const a=profile(site),b=profile(other);
    if(Math.min(a.size,b.size)>=3){
      similaridade=Math.round(100*[...a].filter(k=>b.has(k)).length/new Set([...a,...b]).size);
      if(similaridade>=75)suggest('comparação',similaridade+'% de semelhança estrutural','Compare os dois topos e as sequências de ações. Mantenha padrões úteis e mude o que torna marcas distintas intercambiáveis.');
    }
  }
  const failures=report.results.filter(r=>r.estado==='reprovado').map(r=>[r.cenario,r.causa]);
  const result={titulo:title,modelos:site.models,arquivos:site.files.length,bytes,cartoes:cards,raios:radius,gradientes:gradients,similaridade,alertas:alerts,falhas:failures,limite:'Análise de arquivos. Não mede navegação, usabilidade, indexação nem o desempenho real.'};
  if(options.has('--readme')){
    const path=options.get('--readme');
    if(!/\.md$/i.test(path)) throw Error('Informe um novo arquivo Markdown com extensão .md');
    const demo=elements.some(e=>'data-demo' in e.attrs||'data-fixture' in e.attrs);
    const links=find('a').filter(e=>e.attrs.href&&textOf(page,e).trim()).slice(0,6).map(e=>'- '+md(textOf(page,e).slice(0,90))+' · '+(e.attrs.href.startsWith('#')?'navegação interna':'confira o destino antes de publicar'));
    const lines=['# '+md(title||'Site'),'',md(desc),'',demo?'**Protótipo com dados de demonstração.**':'**Revisão de conteúdo e de publicação necessária.**','','## Como abrir','','Abra `index.html` em um navegador. Preserve os caminhos relativos ao copiar os recursos. Para testar com um servidor de desenvolvimento, execute `python -m http.server 8000 --bind 127.0.0.1` na pasta do site e abra http://127.0.0.1:8000.','','## O que conferir','','Modelos identificados pelo HTML — '+(site.models.map(md).join(', ')||'composição independente')+'.','','Confira o título, a descrição, os valores e os textos alternativos em `index.html`. Revise as variáveis de cor e o comportamento sem JavaScript.',...links.length?['',...links]:[],'','## Verificação local','','Foram lidos '+site.files.length+' arquivos. A análise estática encontrou '+failures.length+' falhas e '+alerts.length+' pontos de revisão.','','| Tipo | Bytes locais |','| --- | ---: |',...Object.entries(bytes).map(([k,v])=>'| '+k+' | '+v+' |'),'','### Pontos a revisar','',...failures.map(([name])=>'- Corrija a verificação de '+md(name)+'.'),...alerts.map(a=>'- '+md(a.area)+' — '+md(a.acao)),'- Percorra a ação principal por teclado e toque. Confira estados de erro e recuperação em uma tela estreita e em uma tela larga.','- Antes de publicar, revise direitos de uso, remova dados de exemplo e valide os serviços externos com dados de teste.','','Este documento registra somente uma leitura estática. Repita após alterar o projeto.'];
    await writeFile(path,lines.join('\n')+'\n',{flag:'wx'});
  }
  console.log(JSON.stringify(result,null,2));if(failures.length)process.exitCode=1;
}
scan().catch(e=>{console.error(e.message);process.exitCode=1;});

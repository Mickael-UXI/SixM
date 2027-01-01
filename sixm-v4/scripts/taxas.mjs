// Adaptação SixM do rates-model.mjs de Leonxlnx, MIT, 2026.
// Ver references/licencas/Taste-MIT.txt. Alterações: validação e saída em português,
// contagem agregada, diferença relativa e entrada local sem dependências.
import { readFile, lstat } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
export function checkRates(input){
  const valid=(on,why)=>{ if(!on)throw Error(why); };
  const names=['title','source','part','whole','rate','group'];
  valid(input&&['pt-BR','pt-PT'].includes(input.lang),'Use pt-BR ou pt-PT em lang.');
  const fields=names.concat('lang','periods','rows');
  valid(Object.keys(input).every(k=>fields.includes(k)), 'Campo desconhecido.');
  const data={lang:input.lang};
  function label(value){
    valid(typeof value==='string' && !/[\p{Cc}\p{Cs}\p{Cf}\p{Zl}\p{Zp}]/u.test(value),'Escreva os rótulos em uma linha.');
    value=value.normalize('NFC').replace(/\s+/gu,' ').trim();
    valid(value.length<=80 && /[\p{L}\d]/u.test(value),'Rótulo inválido ou acima de 80 caracteres.');
    return value;
  }
  for(const name of names)data[name]=label(input[name]);
  const unique=list=>new Set(list.map(s=>s.toUpperCase())).size===list.length;
  valid(unique([data.part,data.whole,data.rate]),'Diferencie parte, total e taxa.');
  valid(Array.isArray(input.periods)&&input.periods.length===2,'Informe dois períodos em ordem.');
  data.periods=input.periods.map(label);
  valid(unique(data.periods),'Os períodos precisam de nomes distintos.');
  valid(Array.isArray(input.rows)&&input.rows.length>=2&&input.rows.length<=40,'Use de 2 a 40 grupos.');
  data.rows=input.rows.map((r,i)=>{
    const why='Verifique o grupo '+(i+1)+'.';
    valid(Array.isArray(r)&&r.length===5&&r.slice(1).every(n=>Number.isSafeInteger(n)&&n>=0&&n<=999999999)&&r[1]<=r[2]&&r[3]<=r[4],why);
    return [label(r[0]),...r.slice(1)];
  });
  valid(unique(data.rows.map(r=>r[0])),'Grupos repetidos.');
  return data;
}

// Keep integer arithmetic until the final rounding step. A difference of
// two rounded percentages can give a different answer. Charts use raw ratios.
export function calcular(input){
  const data=checkRates(input);
  const decimal=new Intl.NumberFormat(data.lang,{minimumFractionDigits:1,maximumFractionDigits:1});
  const tenths=(num,den)=>Number((2000n*num+den)/(2n*den));
  function valor(num,den,unit,showSign=false){
    if(!den) return null;
    const sign=num<0n?'−':showSign&&num>0n?'+':'';
    const n=tenths(num<0n?-num:num,den);
    if(num!==0n&&n===0) return sign+'<'+decimal.format(0.1)+unit;
    if(!showSign&&num<den&&n===1000) return '>'+decimal.format(99.9)+unit;
    return sign+decimal.format(n/10)+unit;
  }
  function comparar([grupo,...counts]){
    const [a,b,c,d]=counts.map(BigInt);
    const delta=c*b-a*d;
    return {grupo,partes:[Number(a),Number(c)],bases:[Number(b),Number(d)],taxas:[valor(a,b,'%'),valor(c,d,'%')],
      diferencaContagem:Number(c-a),pontos:valor(delta,b*d,' pp',true),
      variacaoRelativa:b&&d?valor(delta,a*d,'%',true):null,
      sentidosOpostos:!!(b&&d&&(c-a)*delta<0n)};
  }
  const total=data.rows.reduce((s,r)=>s.map((n,j)=>n+r[j+1]),[0,0,0,0]);
  return {titulo:data.title,fonte:data.source,periodos:data.periods,metrica:data.rate,parte:data.part,base:data.whole,agrupamento:data.group,
    consolidado:comparar(['Total',...total]),grupos:data.rows.map(comparar),
    leitura:'Use grupos sem sobreposição. Zero na base deixa a taxa indefinida. Uma taxa inicial nula ou igual a zero impede calcular a variação relativa. A comparação não demonstra causa.'};
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  try{
    const path=process.argv[2];
    if(!path||process.argv.length!==3||!path.endsWith('.json')) throw Error('Uso: node scripts/taxas.mjs dados.json');
    const info=await lstat(path);
    if(!info.isFile()||info.size>16384) throw Error('Forneça um arquivo JSON local de até 16 KiB.');
    const input=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await readFile(path)));
    console.log(JSON.stringify(calcular(input),null,2));
  }catch(e){console.error(e.message);process.exitCode=1;}
}

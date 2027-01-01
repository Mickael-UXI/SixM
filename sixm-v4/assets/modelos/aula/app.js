(()=>{
'use strict';
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const root=document.documentElement;
function pressed(n,b){n.setAttribute('aria-pressed',String(b))}
const sections=all('.exercise'),answers=new Map();
let current=0;
$('progress').max=sections.length;
function update(){
 sections.forEach((s,i)=>{
  s.hidden=current!==i;
  s.querySelector('.why').hidden=!answers.has(i);
  [...s.querySelectorAll('.answers button')].forEach((b,j)=>pressed(b,answers.get(i)===j));
 });
 $('progress').value=answers.size;
 $('#score').textContent=answers.size+' de '+sections.length+' concluídos';
 $('#prev').disabled=current===0;$('#next').disabled=!answers.has(current);
 $('#next').textContent=current===sections.length-1?'Concluir':'Continuar →';
 $('#done').hidden=current!==sections.length;
 if(!$('#done').hidden)$('#next').hidden=true;else $('#next').hidden=false;
}
sections.forEach((s,i)=>[...s.querySelectorAll('button')].forEach((b,j)=>{
 b.onclick=()=>{
  const ok=Number(s.dataset.answer)===j;
  if(ok)answers.set(i,j);else answers.delete(i);
  s.querySelector('.feedback').textContent=ok?'Acertou!':'Tente de novo. Observe o desenho.';
  update();pressed(b,true);
 };
}));
function go(n){current=Math.min(sections.length,Math.max(0,n));update();(sections[current]?.querySelector('h2')||$('#done')).focus()}
$('#prev').onclick=()=>go(current-1);
$('#next').onclick=()=>{if(answers.has(current))go(current+1)};
$('#restart').onclick=()=>{answers.clear();all('.feedback').forEach(n=>n.textContent='');go(0)};
update();

root.classList.add('ready', 'js');
})();

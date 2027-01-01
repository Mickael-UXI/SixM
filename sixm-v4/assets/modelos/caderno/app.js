(()=>{
'use strict';
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const root=document.documentElement;
const rows=all('article');
const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
function filter(){
 const q=normalize($('#query').value),theme=$('#theme').value;
 let count=0;
 for(const row of rows){
  row.hidden=!!((theme&&theme!==row.dataset.topic)||!normalize(row.textContent).includes(q));
  if(!row.hidden)count++;
 }
 $('#found').textContent=count?count+(count===1?' texto':' textos')+(theme?' · '+theme:''):'Sem resultados. Limpe os filtros.';
}
$('#clear').onclick=()=>{$('#query').value='';$('#theme').value='';filter();$('#query').focus()};
$('#query').oninput=filter;$('#theme').onchange=filter;filter();

root.classList.add('ready', 'js');
})();

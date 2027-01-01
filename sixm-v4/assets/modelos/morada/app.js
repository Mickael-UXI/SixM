(()=>{
'use strict';
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const root=document.documentElement;
const fmt=new Intl.NumberFormat(root.lang,{style:'currency',currency:root.dataset.moeda});
const money=n=>fmt.format(n/100);
function el(tag,txt){const node=document.createElement(tag);node.textContent=txt;return node}
function pressed(n,b){n.setAttribute('aria-pressed',String(b))}
const homes=all('#list article'),picked=new Set();
function update(){
 const region=$('#region').value,rooms=Number($('#rooms').value);
 let count=0;
 homes.forEach(n=>{
  n.hidden=!!((region&&n.dataset.region!==region)||Number(n.dataset.rooms)<rooms);
  const b=n.querySelector('button');pressed(b,picked.has(n));
  b.textContent=picked.has(n)?'Selecionado ✓':'Comparar';
  b.setAttribute('aria-label',b.textContent+' · '+n.querySelector('h2').textContent);
  if(!n.hidden)count++;
 });
 $('#count').textContent=(count?count+(count===1?' imóvel':' imóveis'):'Sem resultados')+(region?' · '+region:'')+(rooms?' · '+rooms+'+ quartos':'');
 $('#compare').replaceChildren();
 if(!picked.size)$('#compare').append(el('p','Escolha até dois imóveis para comparar.'));
 for(const n of picked){
  const card=el('div',''),name=n.querySelector('h2').textContent,b=el('button','Remover');
  card.append(el('h3',name),el('p',n.dataset.region),el('p',n.querySelector('p').textContent),el('strong',money(+n.dataset.centavos)));
  b.setAttribute('aria-label','Remover '+name);
  b.onclick=()=>{picked.delete(n);update();$('#comparar').tabIndex=-1;$('#comparar').focus()};
  card.append(el('div',''));card.lastChild.append(b);$('#compare').append(card);
 }
 $('#limit').textContent=picked.size?picked.size+' de 2 na comparação. A seleção continua ao filtrar.':'';
}
homes.forEach(n=>{
 n.querySelector('strong').textContent=money(+n.dataset.centavos);
 n.querySelector('button').onclick=()=>{
  if(picked.has(n))picked.delete(n);
  else if(picked.size<2)picked.add(n);
  else{$('#limit').textContent='Limite de dois imóveis. Retire um para trocar.';$('#limit').scrollIntoView({block:'center'});return}
  update();
 };
});
$('#clear').onclick=()=>{$('#region').value='';$('#rooms').value='0';update()};
$('#region').onchange=$('#rooms').onchange=update;
update();

root.classList.add('ready', 'js');
})();

(()=>{
'use strict';
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const root=document.documentElement;
const fmt=new Intl.NumberFormat(root.lang,{style:'currency',currency:root.dataset.moeda});
const money=n=>fmt.format(n/100);
function el(tag,txt){const node=document.createElement(tag);node.textContent=txt;return node}
function pressed(n,b){n.setAttribute('aria-pressed',String(b))}
const sessions=all('.sessions button'),chosen=new Set();
let session=sessions[0];
function paint(){
 const busy=session.dataset.busy.trim().split(/\s+/);
 for(const b of all('[data-seat]')){
  const id=b.dataset.seat,on=chosen.has(id);
  b.disabled=busy.includes(id);
  b.textContent=b.disabled?'×':on?'✓ '+id:id;
  b.setAttribute('aria-label','Lugar '+id+(b.disabled?', ocupado':''));
  pressed(b,on);
 }
 sessions.forEach(n=>pressed(n,n===session));
 $('#chosen').textContent=chosen.size?[...chosen].sort((a,b)=>a.localeCompare(b,root.lang,{numeric:true})).join(', '):'Nenhum lugar';
 $('#total').textContent=money(chosen.size*Number(session.dataset.centavos));
 $('#review').disabled=!chosen.size;
}
const grid=$('#seats');
grid.style.setProperty('--columns',grid.dataset.columns);
for(const letter of grid.dataset.rows)for(let j=1;j<=Number(grid.dataset.columns);j++){
 const id=letter+j,b=el('button',id);b.dataset.seat=id;
 if (j === Math.floor(Number(grid.dataset.columns)/2)) b.classList.add('aisle');
 b.type='button';
 b.onclick=()=>{
  if(chosen.has(id))chosen.delete(id);
  else if(chosen.size<Number(grid.dataset.limit))chosen.add(id);
  else{$('#info').textContent='Até '+grid.dataset.limit+' lugares. Desmarque um para trocar.';return}
  $('#info').textContent='';paint();
 };
 $('#seats').append(b);
}
$('#clear').onclick=()=>{chosen.clear();$('#info').textContent='Seleção limpa.';paint()};
for(const button of sessions){
 const time=button.textContent;
 button.dataset.hour=time;button.textContent=time+' · '+money(Number(button.dataset.centavos));
 button.onclick=()=>{
  if(session===button)return;
  session=button;chosen.clear();$('#info').textContent='Nova sessão. Escolha os lugares.';paint();
 };
}
$('#review').onclick=()=>{
 $('#summary').textContent=$('h1').textContent.trim()+' · '+session.dataset.hour+' · '+$('#chosen').textContent+' · '+$('#total').textContent;
 $('dialog').showModal();$('#close').focus();
};
$('#close').onclick=()=>$('dialog').close();
$('dialog').onclose=()=>$('#review').focus();
paint();

root.classList.add('ready', 'js');
})();

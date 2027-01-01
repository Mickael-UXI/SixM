(()=>{
'use strict';
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const root=document.documentElement;
function pressed(n,b){n.setAttribute('aria-pressed',String(b))}
const stops=all('[data-length]');
const number=new Intl.NumberFormat(root.lang,{maximumFractionDigits:1});
function update(){
 let distance=0,time=0;
 stops.forEach((s,i)=>{
  const active=s.querySelector('button').getAttribute('aria-pressed')==='true';
  const pin=all('[data-pin]')[i];if(pin)pin.classList.toggle('on',active);
  const button=s.querySelector('button');
  button.textContent=active?'✓':'+';
  button.setAttribute('aria-label',(active?'Retirar ':'Incluir ')+s.querySelector('h2').textContent.trim());
  if(active){distance+=Number(s.dataset.length);time+=Number(s.dataset.minutes)}
 });
 $('#result').textContent=distance?number.format(distance/10)+' km · '+Math.floor(time/60)+' h '+String(time%60).padStart(2,'0')+' min':'Escolha um trecho';
}
for(const el of stops){
 const b=el.querySelector('button');
 b.onclick=()=>{pressed(b,b.getAttribute('aria-pressed')!=='true');update()};
}
$('#clear').onclick=()=>{for(const n of stops)pressed(n.querySelector('button'),false);update()};
update();

root.classList.add('ready', 'js');
})();

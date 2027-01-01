(()=>{
'use strict';
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const root=document.documentElement;
const fmt=new Intl.NumberFormat(root.lang,{style:'currency',currency:root.dataset.moeda});
const money=n=>fmt.format(n/100);
function el(tag,txt){const node=document.createElement(tag);node.textContent=txt;return node}
const form=$('form'),amount=$('#amount');
function calc(){
 const valid=amount.validity.valid,qty=amount.valueAsNumber,format=$('[name=format]:checked');
 const print=Number(format.dataset.centavos)*qty,paper=$('#paper').checked?Number($('#paper').dataset.centavos)*qty:0,proof=$('#proof').checked?Number($('#proof').dataset.centavos):0;
 $('#error').textContent=valid?'':'Informe uma quantidade inteira de '+amount.min+' a '+amount.max+'.';
 amount.setAttribute('aria-invalid',String(!valid));
 $('#subtotal').textContent=valid?money(print+paper+proof):'—';
 return valid?{print,paper,proof,qty,format:format.value}:null;
}
form.oninput=calc;
form.onsubmit=e=>{
 e.preventDefault();const p=calc();
 if(!p){amount.focus();return}
 const list=$('dl');list.replaceChildren();
 for(const [k,v] of [['Formato',p.format],['Quantidade',p.qty],['Impressão',money(p.print)],['Papel especial',money(p.paper)],['Prova',money(p.proof)],['Subtotal sem frete',$('#subtotal').textContent]])list.append(el('dt',k),el('dd',v));
 form.hidden=true;$('#review').hidden=false;$('h3').focus();
};
function edit(){form.hidden=false;$('#review').hidden=true;calc();amount.focus()}
$('#edit').onclick=edit;
$('#reset').onclick=()=>{form.reset();edit()};
calc();

root.classList.add('ready', 'js');
})();

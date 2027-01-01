/* A galeria só pode mudar controles de estilo de uma demonstração incorporada. */
(() => {
  if (parent === window || !document.body.hasAttribute('data-demo')) return;
  const style = document.head.appendChild(document.createElement('style'));
  window.addEventListener('message',e=>{
    if (e.source!==parent || e.origin!==location.origin || e.data?.tipo!=='sixm:previa') return;
    const {raio,fonte,tamanho}=e.data;
    const familias={editorial:'Georgia,serif',tecnica:'ui-monospace,monospace',simples:'system-ui,sans-serif'};
    const rules=[];
    if(Object.hasOwn(familias,fonte)) rules.push('h1,h2{font-family:'+familias[fonte]+'!important}');
    if([0,8,18,40].includes(raio)) rules.push('button,input,select,textarea,[role="button"]{border-radius:'+raio+'px!important}');
    if([90,110,120].includes(tamanho)) rules.push('html{font-size:'+tamanho+'%!important}');
    style.textContent=rules.join('\n');
  });
})();

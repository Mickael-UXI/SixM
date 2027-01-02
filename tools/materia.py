"""Empacota apenas as demonstrações de Matéria em um HTML portátil, sem servidor."""
from pathlib import Path
from base64 import b64encode
import re,json,html
root=Path(__file__).resolve().parents[1]
src=root/'sixm-v4'/'assets'
demo=src/'estudio'
def data(path):
    mime={'.webp':'image/webp','.woff2':'font/woff2','.png':'image/png'}[path.suffix]
    return 'data:'+mime+';base64,'+b64encode(path.read_bytes()).decode('ascii')
media={p.name:data(p) for p in sorted(demo.glob('*.webp'))}
def inline(text):
    text=re.sub(r'(?:\.\./)?modelos/[\w-]+/fonts/[\w-]+\.woff2',lambda m:data(src/m[0].removeprefix('../')),text)
    text=text.replace('estudio/capa.png', 'capa.png').replace('capa.png',data(demo/'capa.png'))
    return text
gallery=(src/'galeria.html').read_text()
head=inline(gallery[:gallery.index('</head>')]).replace('Galeria dos modelos','SixM · Matéria').replace('SixM V4 · 30 modelos de site e as paletas de cada um, em prévia pequena e larga.', 'Cinco estudos de design interativo da SixM.')
cover=gallery[gallery.index('<header class="top">'):gallery.index('<div class="section-title" id="modelos">')]
cover=cover[:cover.index('<nav')]+'''<a href="#colecao" class="to-models">Ver estudos ↓</a>'''+cover[cover.index('</header>'):]
cover=cover.replace('href="estudio/vertice.html"', 'href="#vertice"')
for key,path in [('matcha','sabor'),('burger','sabor'),('retrato','retrato'),('prisma','prisma')]:
    link='estudio/'+path+'.html'+('?produto=burger' if key=='burger' else '')
    cover=cover.replace('href="'+link+'"','href="#'+key+'"')
for name in media: cover=cover.replace('src="estudio/'+name+'"','data-asset="'+name+'"')
pages={}
for name in ['prisma','vertice','retrato','sabor']:
    page=inline((demo/(name+'.html')).read_text()).replace('../galeria.html#colecao','#colecao" target="_parent')
    page=page.replace("el('foto').src=id+'.webp'","el('foto').src=window.fotos[id]")
    page=page.replace("if(new URLSearchParams(location.search).get('produto')==='burger')","if(window.burgerInicial)")
    page=page.replace('</body>',"""<script>
document.addEventListener('click',e=>{
 const a=e.target.closest('a[href^="#"]');
 if(!a||e.defaultPrevented||a.target==='_parent')return;
 const el=document.getElementById(a.hash.slice(1));
 if(el){e.preventDefault();el.scrollIntoView();el.focus({preventScroll:true})}
});
</script></body>""")
    pages[name]=page
licenses='\n'.join(f.read_text() for name in ['rota','caderno','painel'] for f in sorted((src/'modelos'/name/'fonts').glob('LICENSE*.txt')) if 'instrument' not in f.name)
def js(o):return json.dumps(o,ensure_ascii=False).replace('<','\\u003c')
text=head+'''<style>
body:has(#view:not([hidden])){margin:0;padding:0;max-width:none}
[hidden]{display:none!important}
#view{display:grid;grid-template-rows:48px minmax(0,1fr);height:100dvh}
#view a{display:flex;align-items:center;width:fit-content;padding:0 20px;font-size:14px}
iframe{border:none;width:100%;height:100%}summary{cursor:pointer;padding:15px 0}
pre{white-space:pre-wrap;overflow-wrap:anywhere}
</style></head><body><div id="cover">'''+cover+'''</main>
<details><summary>Licenças das fontes</summary><pre>'''+html.escape(licenses)+'''</pre></details></div>
<div id="view" hidden><a href="#colecao">← Voltar à coleção</a><iframe title="Estudo interativo"></iframe></div>
<script>
window.imagens='''+js(media)+''';
const pages='''+js(pages)+''';
const cover=document.getElementById('cover'),view=document.getElementById('view'),frame=view.querySelector('iframe');
for(const img of cover.querySelectorAll('[data-asset]'))img.src=imagens[img.dataset.asset];
let from=null;
function route(){
 const key=location.hash.slice(1);
 const id=key==='matcha'||key==='burger'?'sabor':key;
 const opened=Object.hasOwn(pages,id);
 view.hidden=!opened;cover.hidden=opened;
 if(opened){
  from=key;
  const data=id==='sabor'?JSON.stringify({matcha:imagens['matcha.webp'],burger:imagens['burger.webp']}):'{}';
  const init='<script>window.fotos='+data+';window.burgerInicial='+(key==='burger')+';</scr'+'ipt>';
  frame.srcdoc=pages[id].replace('<head>','<head>'+init).replaceAll('src="retrato.webp"','src="'+imagens['retrato.webp']+'"').replaceAll('src="matcha.webp"','src="'+imagens['matcha.webp']+'"');
  view.querySelector('a').focus();window.scrollTo(0,0);
 }else{
  frame.removeAttribute('srcdoc');
  if(from)cover.querySelector('a[href="#'+from+'"]')?.focus({preventScroll:true});
  document.getElementById(key==='colecao'?'colecao':'cover').scrollIntoView();
 }
}
window.addEventListener('hashchange',route);route();
</script></body></html>'''
(root/'SixM-Materia.html').write_text(text)

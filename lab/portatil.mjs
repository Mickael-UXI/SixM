// Gera o ensaio local em um único HTML. Execute da raiz do repositório.
import { build } from 'esbuild';
import { readFile,writeFile,mkdir } from 'node:fs/promises';
const read=p=>readFile(p,'utf8');
const body=(await read('lab/laboratorio.mjs')).replace("'./cinema.mjs'","'./sixm-v4/assets/estudio/cinema.mjs'").replace("'./three.module.js'","'three'");
const {outputFiles}=await build({
  stdin:{contents:"import {gsap} from 'gsap';\nwindow.gsap=gsap;\n"+body,resolveDir:process.cwd()},
  bundle:true,format:'iife',platform:'browser',write:false,minify:true,legalComments:'inline',target:'es2020'
});
const script=outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const license=(await read('node_modules/three/LICENSE')).replaceAll('&','&amp;').replaceAll('<','&lt;');
const base=await read('lab/index.html');
const page=base.replace(/<script [^>]+><\/script>/g,'').replace('</main>',()=>'<details><summary>Créditos</summary><p>Three.js r180 e GSAP 3.13.0. GSAP © GreenSock, https://gsap.com/standard-license/</p><pre style="white-space:pre-wrap;overflow-wrap:anywhere">'+license+'</pre></details></main>').replace('</body>',()=>'<script>'+script+'</script></body>');
if(/<script [^>]+src=/.test(page))throw Error('Dependência externa encontrada');
await mkdir('provas-navegador/webgl',{recursive:true});
await writeFile('provas-navegador/webgl/SixM-Laboratorio.html',page);

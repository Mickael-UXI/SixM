/** Teste de integração com bibliotecas reais em renderizador de software. */
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { readFile, mkdir } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { chromium } from 'playwright';
import { iniciar } from './servidor.mjs';

const saida = resolve('provas-navegador/webgl');
await mkdir(saida,{ recursive:true });
const offline = process.argv.includes('--offline');
const app = offline ? { url:pathToFileURL(join(saida,'SixM-Laboratorio.html')).href, fechar:async()=>{} } : await iniciar();
let navegador;
try {
  navegador = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const pagina = await navegador.newPage({
    viewport:{ width:390, height:844 }, deviceScaleFactor:2, hasTouch:true,
    isMobile:true, reducedMotion:'no-preference', acceptDownloads:true
  });
  const erros = [];
  pagina.on('pageerror', e => erros.push(e.message));
  pagina.on('console', msg => { if (msg.type() === 'error') console.error(msg.text()); });
  pagina.setDefaultTimeout(20000);
  await pagina.route('**/*', rota => rota.request().url().startsWith(app.url) ? rota.continue() : rota.abort());
  if(offline)await pagina.context().setOffline(true);
  await pagina.goto(app.url);
  const esperar = estado => pagina.locator('#estado[data-estado="'+estado+'"]').waitFor();
  async function baixar(nome) {
    const pendente = pagina.waitForEvent('download');
    await pagina.locator('#salvar').tap();
    const arquivo = join(saida,(offline?'offline-':'')+nome+'.json');
    await (await pendente).saveAs(arquivo);
    return JSON.parse(await readFile(arquivo, 'utf8'));
  }
  try {
    await pagina.locator('#ambiente').selectOption('emulado');
    await pagina.locator('#modelo').fill('Chromium CI · SwiftShader · toque emulado');
    await pagina.locator('#iniciar').tap();
    await esperar('concluido');
    await pagina.screenshot({path:join(saida,'cena.png'),fullPage:true});
    const cena = await baixar('cena');
    console.log('WebGL 2',cena.webgl,'Three',cena.three,'GSAP',cena.gsap,'pixels',cena.pixelsComArte,'desenhos',cena.amostras.length);
    assert.equal(cena.webgl.classe,'software identificado');
    assert.equal(cena.webgl.gpuFisicaConfirmada,false);
    assert.equal(cena.canvasAtivo,true);
    assert.equal(cena.arteEstaticaVisivel,false);
    assert.equal(cena.erroPrimeiroQuadro,0);
    assert.equal(cena.chamadasDeMalha,7);
    assert.ok(cena.pixelsComArte > 0 && cena.amostras.length > 1 && cena.fpsDesenho > 0);
    assert.ok(Math.max(cena.buffer.largura,cena.buffer.altura)<=2048);
    await pagina.locator('#perder').tap();
    await esperar('alternativo');
    const perda = await baixar('perda');
    assert.ok(perda.perdaSolicitada && perda.perdaObservada && perda.arteEstaticaVisivel && !perda.canvasAtivo);
    console.log('Contexto perdido. Arte estática confirmada.');
    await pagina.emulateMedia({reducedMotion:'reduce'});
    await pagina.locator('#iniciar').tap();
    await esperar('reduzido');
    const reduzido = await baixar('reduzido');
    assert.ok(reduzido.movimentoReduzidoInicial && reduzido.arteEstaticaVisivel);
    assert.equal(reduzido.webgl,null);
    assert.equal(reduzido.amostras.length,0);
    console.log('Movimento reduzido. Nenhuma chamada de desenho.');
    assert.deepEqual(erros,[]);
  } catch(e) {
    console.error('Estado final',await pagina.locator('#estado').textContent(), erros);
    await pagina.screenshot({path:join(saida,'falha.png'),fullPage:true}).catch(()=>{});
    throw e;
  }
} finally {
  try { await navegador?.close(); } finally { await app.fechar(); }
}

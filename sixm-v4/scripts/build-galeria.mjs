#!/usr/bin/env node
/**
 * Gera, a partir dos modelos de verdade:
 *   assets/galeria.html   prévia pequena e larga dos 30 modelos, com as paletas
 *   assets/paletas.html   todas as paletas, com amostras e cores do CSS
 *   references/paletas.md tabela entre os marcadores
 *   assets/estilos.html    os 30 lado a lado
 *
 *   node scripts/build-galeria.mjs [--conferir] [--medir]
 *
 * --conferir não grava: sai com 1 se alguma página estiver diferente do que os modelos mostram.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { registry, SKILL } from './lib/estatico.mjs';
import { launch, openScene } from './lib/navegador.mjs';
import { contrast, decodePng, luminance } from './lib/png.mjs';
import { serve } from './lib/servidor.mjs';

const checkOnly = process.argv.includes('--conferir');
const medir = process.argv.includes('--medir');
const models = Object.entries(registry.modelos);
/** A weekday morning: every opening sign shows the usual state. */
const MOMENT = '2027-03-09T13:00:00Z';
const LANES = 4;

const { browser, reason } = medir ? await launch() : {};
if (medir && !browser) { console.error(reason); process.exit(2); }
const server = medir ? await serve(join(SKILL, 'assets', 'modelos')) : null;
const escape = (text) => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const hex = (color) => `#${color.map((value) => Math.round(value).toString(16).padStart(2, '0')).join('')}`;
const rgb = (code) => [1, 3, 5].map((at) => Number.parseInt(code.slice(at, at + 2), 16));
const ratio = (a, b) => contrast(rgb(a), rgb(b)).toFixed(1).replace('.', ',');
const address = (name, palette) => `modelos/${name}/index.html${palette ? `?cores=${palette}` : ''}`;

/* ---------- colors as the browser paints them: skies and gradients included ---------- */
const NO_TEXT = '*,*::before,*::after{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;transition:none!important}';
/** The night sky draws its stars at random: with a fixed draw, two runs give the same colors and pictures. */
const sameDraw = (context) => context.addInitScript(() => { let seed = 7; Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; });
const middle = (list) => list.sort((a, b) => a - b)[Math.floor(list.length / 2)];
const EDGE_PX = 6;
async function measure(name, model, palette) {
  const scene = await openScene(browser, new URL(`${name}/`, server.url).href, { at: MOMENT, reduced: true, prepare: sameDraw, path: palette ? `?cores=${palette}` : '' });
  const { page } = scene;
  /** Letters come from the style; what is behind them comes from the pixels, with the letters hidden. */
  const look = async (target) => {
    await target.scrollIntoViewIfNeeded();
    await scene.settle();
    const letters = (await target.evaluate((node) => getComputedStyle(node).color)).match(/[\d.]+/g).slice(0, 3).map(Number);
    const box = await target.boundingBox();
    const mask = await page.addStyleTag({ content: NO_TEXT });
    const image = decodePng(await page.screenshot({ clip: { x: Math.round(box.x) + EDGE_PX, y: Math.round(box.y) + EDGE_PX, width: Math.floor(box.width) - 2 * EDGE_PX, height: Math.floor(box.height) - 2 * EDGE_PX } }));
    await mask.evaluate((node) => node.remove());
    const channels = [[], [], []];
    for (let y = 0; y < image.height; y += 2) for (let x = 0; x < image.width; x += 2) image.at(x, y).slice(0, 3).forEach((value, index) => channels[index].push(value));
    return { letters, behind: channels.map(middle) };
  };
  try {
    const top = await look(page.locator('h1').first());
    const button = await look(page.locator(model.botao).filter({ visible: true }).first());
    const plain = await look(page.locator('main p, main dd').filter({ visible: true, hasText: /.{25}/ }).last());
    const [accent, fill] = await page.evaluate(([variable, selector]) => {
      const board = document.createElement('canvas').getContext('2d');
      // The canvas turns any notation (hsl, color-mix) into the painted color.
      const solid = (color) => { board.clearRect(0, 0, 1, 1); board.fillStyle = color; board.fillRect(0, 0, 1, 1); return [...board.getImageData(0, 0, 1, 1).data]; };
      const button = [...document.querySelectorAll(selector)].find((node) => node.checkVisibility());
      const style = getComputedStyle(button);
      const flat = solid(style.backgroundColor);
      // A gradient button counts by its lightest end, where white letters have the least contrast.
      return [solid(style.getPropertyValue(variable)), flat[3] === 255 ? flat : solid(style.getPropertyValue('--accent'))].map((color) => color.slice(0, 3));
    }, [model.atributo === 'data-palette' ? '--accent-glow' : '--accent', model.botao]);
    return { top: top.behind, title: top.letters, page: plain.behind, text: plain.letters, button: fill, label: button.letters, accent };
  } finally {
    await scene.close();
  }
}
const jobs = models.flatMap(([name, model]) => Object.entries(model.cores).map(([palette, label]) => ({ name, model, palette, label })));
const samples = JSON.parse(await readFile(join(SKILL,'assets/modelos/amostras.json'),'utf8'));
async function tokens({ name, model, palette }) {
  const css = await readFile(join(SKILL, 'assets/modelos', name, model.estilo), 'utf8');
  const selector = palette ? '[data-cores="' + palette + '"]' : ':root';
  const decl = css.split(selector+'{')[1].split('}')[0];
  const color = key => {
    const value = decl.split('--'+key+':')[1]?.split(';')[0]?.trim();
    if (!/^#[a-f0-9]{6}$/i.test(value)) throw Error(name+' · cor inválida: '+key);
    return value;
  };
  return {top:color('bg'), title:color('ink'), page:color('paper'), text:color('ink'), button:color('accent'), label:color('on'), accent:color('accent')};
}
const waiting = [...jobs];
await Promise.all(Array.from({ length: LANES }, async () => {
  while (waiting.length) {
    const job = waiting.shift();
    const key = job.name + '/' + job.palette;
    if (job.model.estilo) job.colors = await tokens(job);
    else if (!medir) job.colors = samples[key];
    else {
      const colors = await measure(job.name, job.model, job.palette);
      job.colors = samples[key] = Object.fromEntries(Object.entries(colors).map(([id, value]) => [id, hex(value)]));
    }
    job.mood = luminance(rgb(job.colors.top)) > 0.35 ? 'clara' : luminance(rgb(job.colors.top)) > 0.06 ? 'cor cheia' : 'escura';
  }
}));
const USES = {
  violet: 'tecnologia e aplicativos', ocean: 'finanças, clínica, empresas', aurora: 'estúdio criativo, inovação', sunset: 'eventos, moda, comida', rose: 'beleza, salão, confeitaria', ruby: 'restaurante, esporte',
  emerald: 'agro, natureza, saúde', lagoon: 'turismo, praia, piscina', amber: 'barbearia, cafeteria, oficina', gold: 'luxo, advocacia, joias', graphite: 'arquitetura, fotografia, portfólio', neon: 'jogos, música, festa',
};
const attribute = ({ model, palette }) => (palette ? `${model.atributo}="${palette}"` : 'sem atributo (padrão)');

/* ---------- shared look of the two pages: a neutral bench, so only the sites have color ---------- */
const ICON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8'%3E%3Cpath d='M0 0h5v8H0z' fill='%23232527'/%3E%3Cpath d='M5.500 3H8v5H5.500z' fill='%23767b7e'/%3E%3C/svg%3E".replaceAll('.500', '.5');
const STYLE = `*{box-sizing:border-box;margin:0}
body{max-width:1700px;margin:auto;padding:1.5rem clamp(1rem,3vw,2.5rem) 3rem;background:#f4f5f2;color:#1b1d1e;font:400 1rem/1.5 system-ui,sans-serif}
h1{font-size:clamp(1.6rem,4vw,2.4rem);line-height:1.1;letter-spacing:-.02em}
h2{font-size:1.25rem;line-height:1.2}
a{color:inherit}
:focus-visible{outline:3px solid #1b1d1e;outline-offset:3px}
code{font:.875rem ui-monospace,Menlo,monospace}
.top{padding-bottom:1rem;border-bottom:1px solid #b1b8b2;display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:.5rem 2rem;margin-bottom:1.5rem}
.top nav{display:flex;flex-wrap:wrap;gap:0 1.5rem}
.top nav a{min-height:44px;display:inline-flex;align-items:center}
`;
const head = (title, about, style) => `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${about}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${about}">
<meta property="og:image" content="estudio/capa.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<link rel="icon" href="${ICON}">
<style>
${STYLE}${style}</style>
</head>
<body>
`;

/* ---------- gallery ---------- */
/** The same start of the models: the list does not jump when the preview takes its place. */
const ARRIVAL = await readFile(join(SKILL, 'assets', 'nucleo', 'cabeca.js'), 'utf8');
const LINKS = models.map(([name, model]) => `<li><h2><a href="${address(name)}">${name}</a></h2><p>${escape(model.visual)}. Para ${escape(model.publico)}.</p>
<p class="links">${Object.entries(model.cores).filter(([palette]) => palette !== model.padrao).map(([palette, label]) => `<a href="${address(name, palette)}">${escape(label)}</a>`).join(' ')}${model.coresDoProduto ? `Cores do produto, trocadas dentro do site: ${model.coresDoProduto.join(', ')}.` : ''}</p></li>`).join('\n');
const data = Object.fromEntries(models.map(([name, model]) => [name, { publico: model.publico, visual: model.visual, acao: model.acao, atributo: model.atributo, padrao: model.padrao, produto: model.coresDoProduto ?? null, cores: jobs.filter((job) => job.name === name).map(({ palette, label, colors }) => ({ id: palette, nome: label, topo: colors.top, botao: colors.button, destaque: colors.accent })) }]));
const gallery = `${head('Galeria dos modelos', 'SixM V4 · 30 modelos de site e as paletas de cada um, em prévia pequena e larga.', `.pick{display:flex;flex-wrap:wrap;gap:.25rem;margin-bottom:1.5rem;padding:0;border:0}
.ajuste{padding:1rem;margin:0 0 1.4rem;display:flex;flex-wrap:wrap;gap:1rem;align-items:end;background:#ecf0eb;border:0;border-radius:.75rem;min-width:0}
.ajuste label{display:grid;gap:.3rem;min-width:0}
.ajuste :is(select,button){padding:.55rem;border:1px solid #687867;color:#162117;background:white;font:inherit;border-radius:6px;max-width:100%;min-height:44px}
.ajuste code{flex-basis:100%;overflow-wrap:anywhere;white-space:pre-wrap}
.pick legend,.colors legend{padding:0;font-weight:600;margin-bottom:.5rem}
button{min-height:44px;border:0;background:none;color:inherit;font:inherit;cursor:pointer}
.pick button{background:#e5e9e3;padding:0 1rem;border-radius:6px;font-size:1.0625rem}
.pick button[aria-pressed=true]{background:#202724;color:#d5f786}
.facts{display:grid;gap:.25rem 2rem;margin-bottom:1rem;grid-template-columns:repeat(auto-fit,minmax(min(100%,18rem),1fr));align-items:end}
.colors{border:0;padding:0;margin-bottom:1rem}
.colors div{display:flex;flex-wrap:wrap;gap:.5rem}
.colors button{display:inline-flex;align-items:center;gap:.6rem;padding:0 .9rem 0 .5rem;border-radius:6px;background:#f1f2f1}
.colors button[aria-pressed=true]{box-shadow:inset 0 0 0 2px #1b1d1e}
.colors i{display:flex;width:2.4rem;height:1.6rem;border-radius:3px;overflow:clip;border:1px solid #767b7e}
.colors i b{flex:1}
.views{display:grid;gap:1.5rem;grid-template-columns:minmax(0,1fr);margin-bottom:1rem}
.view{margin:0;min-width:0}
.frame{position:relative;overflow:clip;border-radius:8px;background:#c9cbca}
.large{aspect-ratio:1440/900}
.small{aspect-ratio:390/844;width:min(100%,20rem)}
.frame iframe{position:absolute;top:0;left:0;border:0;transform-origin:0 0;transform:scale(var(--scale,.2))}
.large iframe{width:1440px;height:900px}
.small iframe{width:390px;height:844px}
figcaption{margin-top:.5rem}
.go{display:flex;flex-wrap:wrap;align-items:center;gap:.5rem 1.5rem;margin-bottom:2.5rem}
.go a{min-height:48px;display:inline-flex;align-items:center;padding:0 1.25rem;border-radius:6px;background:#1b1d1e;color:#fff;text-decoration:none;font-weight:600}
.all{list-style:none;padding:0;display:grid;gap:1.5rem 2rem;grid-template-columns:repeat(auto-fill,minmax(min(100%,20rem),1fr))}
.all h2 a,.links a{min-height:44px;min-width:44px;display:inline-flex;align-items:center;margin-right:.9rem}
.lead{max-width:44rem;margin-bottom:1rem}
html:not(.js):not(.montando) .tool{display:none}
.montando:not(.js) main{visibility:hidden}
@media (min-width:900px){.views{grid-template-columns:minmax(0,1fr) minmax(0,15.8rem);align-items:start}}
@font-face{font-family:Geist;src:url(modelos/painel/fonts/geist-latin-wght-normal.woff2) format("woff2");font-weight:100 900;font-display:swap}
:root{color-scheme:dark;--rule:#303138;--muted:#bcbec8;--fog:#e5e6ee;--bg:#0b0c10}
body{background:var(--bg);color:#f7f8ff;font-family:Geist,system-ui,sans-serif;max-width:1800px;padding-top:0}
::selection{background:var(--fog);color:var(--bg)}
:focus-visible{outline:3px solid #b0caff;outline-offset:4px}
.top{align-items:center;margin:0;padding:16px 0;gap:12px;border-color:var(--rule)}
.top a,.mast a{text-decoration:none;display:inline-flex;min-height:44px;align-items:center}
.top nav{gap:clamp(16px,2.4vw,36px);color:var(--muted);font-size:14px}
.top nav a:hover,.endnav a:hover{color:white;text-decoration:underline;text-underline-offset:5px}
.top .wordmark{font-size:30px;font-weight:720;letter-spacing:-.08em;gap:9px}
.wordmark svg{width:37px;height:31px}
.top .to-models,.mast .enter{border-radius:100px;border:1px solid #656770;padding:0 20px;font-size:14px;font-weight:530;gap:20px}
.mast{background:#0b0c10;display:grid;grid-template-columns:1fr;position:relative;isolation:isolate;text-align:center;align-items:center;min-height:clamp(490px,69svh,810px);padding:56px 0 75px;border-bottom:1px solid var(--rule)}
.mast::before{content:"";position:absolute;inset:0;pointer-events:none;z-index:-3;background:radial-gradient(ellipse at center in oklch,#202332,#0b0c10 70%)}
.mast::after{content:"";position:absolute;inset:0;pointer-events:none;background-image:radial-gradient(#a6afe170 .8px,transparent 1px),radial-gradient(#d2d7f75c .6px,transparent 1px);background-size:121px 109px,81px 79px;z-index:-2;mask-image:linear-gradient(to bottom,transparent,#111 26%,#111 70%,transparent)}
.sculpture{position:absolute;inset:6% 0 11%;width:100%;height:83%;object-fit:contain;mix-blend-mode:screen;z-index:-1;pointer-events:none}
.mast .caption{position:absolute;inset:auto 0 18px;display:flex;justify-content:space-between;align-items:center;gap:8px;color:#c0c3d3;font-size:13px;font-weight:470}
.mast h1{isolation:isolate;position:relative;font-size:clamp(48px,8.5vw,150px);letter-spacing:.195em;text-indent:.195em;text-transform:uppercase;line-height:1.04;font-weight:520;text-shadow:0 3px 22px #090c19e0}
.mast h1::before{content:"";position:absolute;inset:-45% 0;z-index:-1;pointer-events:none;background:radial-gradient(ellipse closest-side in oklch,#080914c0,transparent)}
.mast .enter{position:absolute;bottom:10%;left:50%;transform:translateX(-50%);white-space:nowrap;min-height:48px;color:#16171e;background:#f3f5ff;box-shadow:0 8px 40px #060711b0;border:0}
.mast .enter:hover{background:#dce1fc}
.marker{font:500 12px/1.5 ui-monospace,monospace;text-transform:uppercase;letter-spacing:.1em;color:var(--muted)}
.collection{padding:42px 0 54px}
.collection h2,#modelos h2{font-size:clamp(32px,3.8vw,62px);font-weight:500;line-height:1.1;letter-spacing:-.055em}
.section-title{display:flex;align-items:center;justify-content:space-between;margin-bottom:26px;gap:12px;flex-wrap:wrap}
.series{display:grid;gap:14px;grid-template-columns:repeat(4,minmax(0,1fr))}
.look{border:1px solid #34353d;position:relative;isolation:isolate;display:flex;flex-direction:column;justify-content:space-between;border-radius:12px;min-height:240px;aspect-ratio:1/1.1;padding:20px;overflow:clip;text-decoration:none;background:#15161d;width:100%}
.look img,.look svg{object-fit:cover;position:absolute;inset:0;width:100%;height:100%;z-index:-2;transition:transform 420ms ease}
.look img{object-position:center 25%}
.look:hover :is(img,svg){transform:scale(1.05)}
.look::before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(in oklch,#08091273,transparent 35%,transparent 48%,#070910f7)}
.look>span{display:flex;justify-content:space-between;align-items:center;gap:8px;color:#f4f6ff}
.look b{font:500 13px ui-monospace,monospace;letter-spacing:.07em}
.look em{font-size:25px;font-style:normal}
.look strong{font-size:clamp(22px,2.15vw,36px);font-weight:510;letter-spacing:-.055em}
.look small{color:#d2d4df;font-size:14px}
.tool{padding:40px 0;border-top:1px solid var(--rule)}
.pick button,.colors button,.ajuste,.ajuste :is(select,button){background:#191a20;color:var(--fog);border:1px solid var(--rule)}
.pick button,.colors button{font-size:15px;min-height:44px;border-radius:9px}
.pick button[aria-pressed=true],.go a{background:var(--fog);color:#111218}
.colors button[aria-pressed=true]{box-shadow:inset 0 0 0 2px var(--fog)}
.ajuste,.facts{color:var(--muted)}
.ajuste legend{padding:0 8px;color:var(--fog)}
.ajuste :is(select,button){background:#24252c}
.top .to-models:hover,.pick button:hover,.colors button:hover,.ajuste :is(select,button):hover{border-color:var(--muted)}
.endnav{display:flex;gap:12px 24px;flex-wrap:wrap;color:var(--muted);border-top:1px solid var(--rule);padding:18px 0}
.endnav a{min-height:44px;display:flex;align-items:center}
.all li{border-top:1px solid var(--rule);padding-top:16px;color:var(--muted)}
.all h2{color:#f5f6ff}
code{font-variant-numeric:slashed-zero}
@media(max-width:1000px){.series{grid-template-columns:repeat(2,minmax(0,1fr))}.look{aspect-ratio:1.3}}
@media(max-width:700px){.top nav{order:3;justify-content:space-between;width:100%;font-size:13px;gap:4px}.top{padding:12px 0 6px;gap:4px}.top .to-models{gap:9px;padding:0 13px;font-size:13px}.top .wordmark{font-size:26px}.mast{min-height:clamp(400px,62svh,570px)}.mast h1{font-size:10.1vw;letter-spacing:.12em;text-indent:.12em}.mast .caption{font-size:12px;bottom:12px}.mast .enter{bottom:14%;font-size:14px;min-height:44px}.sculpture{inset:5% 0 18%;height:77%}.collection{padding:26px 0}.section-title{margin-bottom:20px}.look{padding:12px;min-height:208px;aspect-ratio:3/4}.look small{font-size:12px}.look strong{font-size:21px}.series{gap:10px}.look em{font-size:19px}.look b{font-size:12px}.mast .caption .marker{font-size:11px}}
@media(prefers-reduced-motion:reduce){.look:hover :is(img,svg){transform:none}.look img,.look svg{transition:none}}
`)}<script>
${ARRIVAL}</script>
<header class="top">
<a class="wordmark" href="#inicio"><svg viewBox="0 0 42 32" fill="currentColor" aria-hidden="true"><path d="M1 27 15 3h7L8 27zm10 0L25 3h7L18 27zm10 0L35 3h6L27 27z"/></svg>SixM</a>
<nav aria-label="Páginas"><a href="#colecao">Coleção</a><a href="paletas.html">Paletas</a><a href="estilos.html">Comparar</a><a href="exemplos.html">Movimento</a></nav>
<a class="to-models" href="#modelos">30 modelos <span aria-hidden="true">↓</span></a>
</header>
<main id="inicio">
<section class="mast" aria-label="Coleção Matéria">
<img class="sculpture" src="estudio/materia.webp" alt="" fetchpriority="high">
<h1>Matéria</h1>
<a class="enter" href="estudio/vertice.html">Abrir acervo 3D <span aria-hidden="true">↗</span></a>
<div class="caption"><span class="marker">01 / Forma e luz</span><a href="#colecao">Ver coleção &nbsp; ↓</a></div>
</section>
<section class="collection" id="colecao">
<div class="section-title"><h2>Direções de arte</h2><span class="marker">04 estudos interativos</span></div>
<div class="series">
<a class="look" href="estudio/sabor.html"><img src="estudio/matcha.webp" width="1024" height="1536" alt=""><span><b>01</b><em aria-hidden="true">↗</em></span><div><strong>Matcha</strong><br><small>Produto · Dobra Café</small></div></a>
<a class="look" href="estudio/sabor.html?produto=burger"><img src="estudio/burger.webp" width="1024" height="1536" alt=""><span><b>02</b><em aria-hidden="true">↗</em></span><div><strong>Na brasa</strong><br><small>Cardápio · Dobra Café</small></div></a>
<a class="look" href="estudio/retrato.html"><img src="estudio/retrato.webp" width="1024" height="1536" alt=""><span><b>03</b><em aria-hidden="true">↗</em></span><div><strong>Mila Reis</strong><br><small>Portfólio · Editorial</small></div></a>
<a class="look" href="estudio/prisma.html"><svg viewBox="0 0 300 340" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="luz" x2="1" y2=".24"><stop stop-color="#05121c"/><stop offset=".45" stop-color="#014b7e"/><stop offset=".72" stop-color="#44d7ff"/><stop offset=".83" stop-color="#e0f9ff"/><stop offset="1" stop-color="#235778"/></linearGradient></defs><rect width="300" height="340" fill="#04111e"/><path d="M10 -20Q339 79 74 245T328 403L311 234Q169 307 289 147T48 -90" fill="url(#luz)"/><path d="M-50 13Q290 92 44 260M-20 1Q320 81 63 254" stroke="#60bddd" fill="none"/></svg><span><b>04</b><em aria-hidden="true">↗</em></span><div><strong>Lúmen</strong><br><small>Planos · Vidro e luz</small></div></a>
</div>
</section>
<div class="section-title" id="modelos"><h2>Modelos</h2><span class="marker">30 sites / 100 visuais</span></div>
<section class="tool" aria-label="Prévia">
<fieldset class="pick"><legend>Modelo</legend>${models.map(([name], index) => `<button type="button" data-modelo="${name}" aria-pressed="${index === 0}">${name}</button>`).join('')}</fieldset>
<div class="facts"><p id="about"></p><p>Ação principal: <strong id="action"></strong></p><p id="how"></p></div>
<fieldset class="colors" id="colors"><legend>Cores</legend><div></div></fieldset>
<p id="product" class="lead"></p>
<fieldset class="ajuste"><legend>Ajustar as duas prévias</legend>
<label>Letra dos títulos<select id="fonte"><option value="">Original</option><option value="editorial">Editorial</option><option value="simples">Sem serifa</option><option value="tecnica">Técnica</option></select></label>
<label>Cantos dos controles<select id="raio"><option value="-1">Originais</option><option value="0">Retos</option><option value="8">8 px</option><option value="18">18 px</option><option value="40">40 px</option></select></label>
<label>Escala de base<select id="tamanho"><option>100</option><option>90</option><option>110</option><option>120</option></select></label>
<button type="button" id="reset">Restaurar ajustes</button>
<code id="comando"></code>
<code id="css"></code></fieldset>
<div class="views">
<figure class="view"><div class="frame large"></div><figcaption>Computador, 1440 × 900</figcaption></figure>
<figure class="view"><div class="frame small"></div><figcaption>Celular, 390 × 844</figcaption></figure>
</div>
<p class="go"><a id="open" href="${address('noite')}" target="_blank" rel="noopener">Abrir em tamanho natural</a><span id="now" role="status"></span></p>
</section>
<nav class="endnav" aria-label="Mais opções"><a href="estudio/assinaturas.html">Assinaturas</a><a href="estudio/vertice.html">Vértice · Acervo 3D</a><a href="#inicio">Voltar ao início ↑</a></nav>
<p class="lead">Todos os links, também para quem está sem JavaScript. Cada um abre o site de exemplo inteiro.</p>
<ul class="all">
${LINKS}
</ul>
</main>
<script type="application/json" id="data">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>
<script>
(() => {
  'use strict';
  const models = JSON.parse(document.getElementById('data').textContent);
  const find = (selector) => document.querySelector(selector);
  const frames = [...document.querySelectorAll('.frame')];
  const picks = [...document.querySelectorAll('[data-modelo]')];
  const colors = find('#colors');
  const addressOf = (name, palette) => \`modelos/\${name}/index.html\${palette ? \`?cores=\${palette}\` : ''}\`;
  const fit = () => { for (const frame of frames) frame.style.setProperty('--scale', String(frame.clientWidth / (frame.classList.contains('large') ? 1440 : 390))); };

  const settings = ['fonte','raio','tamanho'].map(id=>find('#'+id));
  function adjust(){
    const [f,r,t]=settings;
    const data={tipo:'sixm:previa',fonte:f.value,raio:Number(r.value),tamanho:Number(t.value)};
    for(const frame of frames) frame.querySelector('iframe')?.contentWindow?.postMessage(data,location.protocol==='file:'?'*':location.origin);
    const rules=[];
    const fonts={editorial:'Georgia,serif',tecnica:'ui-monospace,monospace',simples:'system-ui,sans-serif'};
    if(fonts[f.value]) rules.push('h1,h2{font-family:'+fonts[f.value]+'!important}');
    if(data.raio>=0) rules.push('button,input,select,textarea,[role="button"]{border-radius:'+data.raio+'px!important}');
    if(data.tamanho!==100) rules.push('html{font-size:'+data.tamanho+'%!important}');
    find('#css').textContent=rules.length?'CSS para acrescentar à cópia local\\n'+rules.join('\\n'):'Os ajustes são temporários. O link em tamanho natural conserva o modelo e a paleta.';
  }
  settings.forEach(field=>field.addEventListener('change',adjust));
  find('#reset').addEventListener('click',()=>{settings.forEach(field=>field.selectedIndex=0);adjust();});
  function show(name, palette, boot=false) {
    const model = models[name];
    const chosen = model.cores.find(({ id }) => id === palette) ?? model.cores.find(({ id }) => id === model.padrao);
    for (const button of picks) button.setAttribute('aria-pressed', String(button.dataset.modelo === name));
    find('#about').textContent = \`\${model.visual}. Para \${model.publico}.\`;
    find('#action').textContent = model.acao;
    find('#how').textContent = !chosen ? '' : chosen.id ? \`No <html>: \${model.atributo}="\${chosen.id}"\` : 'É a cor padrão: não precisa de atributo.';
    colors.hidden = !model.cores.length;
    colors.querySelector('div').replaceChildren(...model.cores.map((color) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-pressed', String(color === chosen));
      const sample = document.createElement('i');
      sample.setAttribute('aria-hidden', 'true');
      for (const tone of [color.topo, color.botao, color.destaque]) { const strip = document.createElement('b'); strip.style.background = tone; sample.append(strip); }
      button.append(sample, color.nome);
      button.addEventListener('click', () => { show(name, color.id); colors.querySelector('[aria-pressed="true"]').focus(); });
      return button;
    }));
    find('#product').textContent = model.produto ? \`Este modelo não tem paletas de interface. As cores do produto (\${model.produto.join(', ')}) são trocadas dentro do site.\` : '';
    const address = addressOf(name, chosen && chosen.id !== model.padrao ? chosen.id : '');
    // New frames instead of new addresses, so the back button leaves the gallery in one step.
    for (const frame of frames) {
      const view = document.createElement('iframe');
      view.title = \`\${name}, \${frame.classList.contains('large') ? 'no computador' : 'no celular'}\`;
      // At this size a preview is for looking; the keyboard goes straight to the link that opens the real page.
      view.tabIndex = -1;
      view.addEventListener('load',adjust,{once:true});
      view.src = address;
      frame.replaceChildren(view);
    }
    find('#comando').textContent='node scripts/criar.mjs '+name+' ../meu-site'+(chosen?.id?' '+chosen.id:'');
    adjust();
    find('#open').href = address;
    find('#now').textContent = chosen ? \`\${name}, \${chosen.nome}\` : name;
    if(!boot) try { history.replaceState(null, '', \`#\${name}\${chosen?.id ? \`/\${chosen.id}\` : ''}\`); } catch { /* Histórico restrito em arquivo local. */ }
  }
  for (const button of picks) button.addEventListener('click', () => show(button.dataset.modelo));
  document.documentElement.classList.add('js');
  new ResizeObserver(fit).observe(find('.views'));
  fit();
  const [name, palette] = location.hash.slice(1).split('/');
  show(Object.hasOwn(models, name) ? name : picks[0].dataset.modelo, palette, true);
  if(Object.hasOwn(models,name)) find("#modelos").scrollIntoView();
})();
</script>
</body>
</html>
`;

/* ---------- palettes ---------- */
const SAME_TONE = 14;
const near = (a, b) => rgb(a).every((value, index) => Math.abs(value - rgb(b)[index]) < SAME_TONE);
const tones = ({ top, page, button, accent, title, text }) => [top, page, button, accent, title, text].filter((tone, index, all) => !all.slice(0, index).some((other) => near(other, tone)));
const card = (job) => {
  const { colors } = job;
  return `<li class="card" style="--top:${colors.top};--title:${colors.title};--page:${colors.page};--text:${colors.text};--button:${colors.button};--label:${colors.label}">
<div class="sky"><h3>${escape(job.label)}</h3><span class="cta">${escape(job.model.acao)}</span></div>
<div class="body"><p>${USES[job.palette] ? `Combina com ${USES[job.palette]}.` : `Base ${job.mood === "cor cheia" ? "de cor cheia" : job.mood}.`}</p>
<p class="tones" aria-hidden="true">${tones(colors).map((tone) => `<i style="background:${tone}"></i>`).join('')}</p>
<p><code>${escape(attribute(job))}</code></p><p><a href="${address(job.name, job.palette === job.model.padrao ? '' : job.palette)}">Ver no site</a></p></div></li>`;
};
const palettes = `${head('Paletas dos modelos', `${jobs.length} combinações de cores prontas, dos modelos.`, `.about{max-width:46rem;margin-bottom:.75rem}
section{margin-top:2.5rem}
section>p{margin:.25rem 0 1rem}
.list{list-style:none;padding:0;display:grid;gap:1rem;grid-template-columns:repeat(auto-fill,minmax(min(100%,16.5rem),1fr))}
.card{border-radius:8px;overflow:clip;background:var(--page);color:var(--text);display:flex;flex-direction:column}
.sky{padding:1.25rem 1.1rem;background:var(--top);color:var(--title);display:grid;gap:1rem;justify-items:start}
.sky h3{font-size:1.4rem;line-height:1.1}
.cta{min-height:44px;display:inline-flex;align-items:center;padding:0 1.1rem;border-radius:5px;background:var(--button);color:var(--label);font-weight:600}
.body{padding:1rem 1.1rem;display:grid;gap:.6rem;flex:1;align-content:start}
.tones{display:flex;height:1.75rem}
.tones i{flex:1;box-shadow:inset 0 0 0 1px rgb(128 128 128/.4)}
.body a{min-height:44px;display:inline-flex;align-items:center}
.body a:focus-visible{outline-color:currentColor}
`)}<header class="top"><h1>Paletas</h1><nav aria-label="Páginas"><a href="galeria.html">Ver nos sites</a><a href="estilos.html">Lado a lado</a></nav></header>
<main>
<p class="about">São ${jobs.length} combinações. Para usar uma, escreva o atributo na tag de abertura <code>&lt;html&gt;</code>, sem tirar o <code>&lt;!doctype html&gt;</code> da linha de cima nem o <code>lang</code>: <code>&lt;html lang="pt-BR" data-palette="ocean"&gt;</code>.</p>
<p class="about">O modelo <code>noite</code> usa <code>data-palette</code>; os outros usam <code>data-cores</code>. O <code>palco</code> não tem paleta de interface: as cores dele são do produto (${registry.modelos.palco.coresDoProduto.join(', ')}).</p>
${models.filter(([, model]) => model.atributo).map(([name, model]) => `<section aria-labelledby="${name}"><h2 id="${name}">${name}</h2><p>${escape(model.visual)}.</p>
<ul class="list">
${jobs.filter((job) => job.name === name).map(card).join('\n')}
</ul></section>`).join('\n')}
</main>
</body>
</html>
`;

/* ---------- table of the guide ---------- */
const table = ['| Modelo | Atributo no `<html>` | Nome | Base | Fundo do topo | Título | Botão | Texto do botão | Destaque | Contraste do título | Contraste do botão |', '|---|---|---|---|---|---|---|---|---|---|---|',
  ...jobs.map((job) => `| \`${job.name}\` | ${job.palette ? `\`${job.model.atributo}="${job.palette}"\`` : 'nenhum'} | ${job.label}${job.palette === job.model.padrao ? ' (padrão)' : ''} | ${job.mood} | ${['top', 'title', 'button', 'label', 'accent'].map((key) => `\`${job.colors[key]}\``).join(' | ')} | ${ratio(job.colors.title, job.colors.top)} | ${ratio(job.colors.label, job.colors.button)} |`)].join('\n');

/* ---------- side by side ---------- */
const sheet = head('SixM V4 · Catálogo', '30 modelos de sites para explorar.', `
body{background:#121518;color:#fafaf8;max-width:1640px;margin:auto}
.top{padding:1rem 0;border-bottom:1px solid #444d4f}
.top h1{letter-spacing:-.05em}.top a,small{color:#d5f786}
main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,32rem),1fr));gap:2.5rem 1.5rem}
article{min-width:0}article a{display:block;text-decoration:none}
article a:focus-visible{outline-color:#d5f786}
.window{width:100%;aspect-ratio:1.6;overflow:hidden;border-radius:.6rem;position:relative;background:#282c32}
iframe{width:1440px;height:900px;transform-origin:top left;position:absolute;border:0;pointer-events:none}
h2{display:flex;align-items:baseline;gap:.8rem;margin:.75rem 0 .25rem}
p{color:#c6ced1}small{font:500 .9rem monospace}
@media (prefers-reduced-motion:no-preference){a:hover .window{outline:2px solid #d5f786}}
`) + `<header class="top"><h1>SixM V4 · Catálogo</h1><nav><a href="galeria.html">Comparar telas</a><a href="paletas.html">Paletas</a></nav></header>
<main>${models.map(([name,model],i)=>`<article><a href="galeria.html#${name}"><div class="window" hidden><iframe src="${address(name)}" tabindex="-1" inert loading="lazy" title="${name}"></iframe></div><h2><small>${String(i+1).padStart(2,'0')}</small>${escape(model.acao)}</h2><p>${name} · ${escape(model.publico)}</p></a></article>`).join('')}</main>
<script>
const observer=new ResizeObserver(entries=>{for(const entry of entries) entry.target.firstElementChild.style.transform='scale('+entry.contentRect.width/1440+')'});
for(const el of document.querySelectorAll('.window')){el.hidden=false;observer.observe(el)}
</script></body></html>`;

let stale = 0;
async function put(file, make) {
  const path = join(SKILL, file);
  const before = await readFile(path, 'utf8').catch(() => '');
  const after = make(before);
  if (after === before) { console.log(`em dia: ${file}`); return; }
  stale += 1;
  console.log(`${checkOnly ? 'desatualizado' : 'gravado'}: ${file}`);
  if (!checkOnly) await writeFile(path, after);
}
try {
  await put('assets/galeria.html', () => gallery);
  await put('assets/paletas.html', () => palettes);
  await put('references/paletas.md', (before) => {
    const region = /(<!-- tabela:inicio[^>]*-->\n)[\s\S]*?(<!-- tabela:fim -->)/;
    if (!region.test(before)) throw new Error('references/paletas.md perdeu os marcadores tabela:inicio e tabela:fim');
    return before.replace(region, (_, open, close) => `${open}${table}\n${close}`);
  });
  await put('assets/estilos.html', () => sheet);
  if (medir) await put('assets/modelos/amostras.json', () => JSON.stringify(samples, null, 2) + '\n');
} finally {
  await browser?.close();
  await server?.close();
}
if (checkOnly && stale) { console.log('Rode node scripts/build-galeria.mjs'); process.exit(1); }

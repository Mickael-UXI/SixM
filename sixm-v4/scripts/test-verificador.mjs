#!/usr/bin/env node
/**
 * Testa o próprio verificador. Cada caso é uma cópia temporária com um defeito só: a conferência
 * precisa reprovar pelo motivo certo, e a mesma cópia restaurada precisa voltar a passar.
 *
 *   node scripts/test-verificador.mjs [--out <pasta>] [--caso <parte do nome>] [--parte 1/2]
 */
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { checkSite } from './lib/conferir.mjs';
import { SKILL } from './lib/estatico.mjs';
import { launch } from './lib/navegador.mjs';
import { asText, createReport, EXIT, writeJson } from './lib/relato.mjs';
import { swap } from './lib/roteiro.mjs';

const { values: options } = parseArgs({ options: { out: { type: 'string' }, caso: { type: 'string', default: '' }, parte: { type: 'string', default: '1/1' }, paralelo: { type: 'string', default: '3' } } });
const NUMBER = '5511999990000'.replace('99999', '91234');
const edit = (from, to) => (source) => swap(source, from, to);

/** A page as delivered: real-looking phone and brand, no sample left. */
const finish = (html) => html.replace('<body data-demo>', '<body>').replaceAll('5500000000000', NUMBER);
const clean = (html) => finish(html)
  .replaceAll('Casa Alecrim', 'Horto do Roxo');

const CASES = [
  { nome: 'fragmento do botão principal', modelo: 'cadeira', editar: edit('class="button btn" href="#marcar"', 'class="button btn" href="#marcaar"'), espera: /marcaar/, parts: ['estatico'] },
  { nome: 'marca fictícia só no rótulo do desenho', modelo: 'botica', final: true, preparar: clean, editar: edit(/(<text[^>]*data-rotulo-marca[^>]*>)Horto do Roxo/, '$1Casa Alecrim'), espera: /Casa Alecrim/, parts: ['estatico'] },
  { nome: 'telefone de exemplo só depois da sacola', modelo: 'botica', final: true, preparar: clean, editar: edit('SixM.start(() => {', "SixM.start(() => {\n  addEventListener('click', (event) => { if (event.target.closest('[data-add]')) setTimeout(() => { const send = document.querySelector('#send'); send.href = send.href.replace(/\\d{12,13}/, ['55', '0'.repeat(11)].join('')); }); });"), espera: /número diferente/, parts: ['estatico', 'roteiro'] },
  { nome: 'legenda que nunca fica legível', modelo: 'palco', editar: edit('</style>', '.fixo .captions li[data-peca="anel"].on { opacity: .12; }\n</style>'), espera: /Luz que avisa/, parts: ['comum', 'roteiro'], modes: ['computador'] },
  { nome: 'botão que só muda o atributo', modelo: 'prancheta', editar: edit(/project\.item\.hidden = [^;]+;/, 'project.item.hidden = false;'), espera: /(?:casa|comercio|publico): lista/, parts: ['roteiro'] },
  { nome: 'fonte ausente', modelo: 'cadeira', editar: edit(/url\((["']?)fonts\/[^)"']+/, 'url($1fonts/nao-existe.woff2'), espera: /nao-existe\.woff2/, parts: ['estatico'] },
  { nome: 'camada transparente sobre o botão', modelo: 'cadeira', editar: edit(/(<a class="[^"]*btn[^"]*" [^>]*href="#marcar"[^>]*>[^<]*<\/a>)/, '<span style="position:relative">$1<i style="position:absolute;inset:0;z-index:5"></i></span>'), espera: /cobert/, parts: ['comum'], modes: ['computador', 'celular'], press: false },
  { nome: 'sacola com um centavo a mais', modelo: 'botica', editar: edit('sum + item.qty * item.cents, 0)', 'sum + item.qty * item.cents, 1)'), espera: /total/, parts: ['roteiro'] },
  { nome: 'terceiro acompanhamento com um centavo a menos', modelo: 'grito', editar: edit('cents: extras * EXTRA }', 'cents: extras * EXTRA - 1 }'), espera: /preço/, parts: ['roteiro'] },
  { nome: 'botão principal ausente', modelo: 'cadeira', editar: edit(/<button[^>]*type="submit"[\s\S]*?<\/button>/, ''), espera: /não existe na página.*submit/, parts: ['roteiro'] },
  { nome: 'texto sem contraste', modelo: 'painel', editar: edit('</style>', '.features p { color: #c9ccd3; }\n</style>'), espera: /contraste baixo/, parts: ['comum'], modes: ['computador'], press: false },
  { nome: 'conteúdo que some sem JavaScript', modelo: 'ensaio', editar: edit('</style>', 'html:not(.js) #wall { opacity: 0; }\n</style>'), espera: /não fica legível/, parts: ['comum'], modes: ['sem JavaScript'], press: false },
  { nome: 'página que rola para o lado', modelo: 'programa', editar: edit('</style>', '.info { width: 130vw; }\n</style>'), espera: /para o lado/, parts: ['comum'], modes: ['celular'], press: false },
  { nome: 'erro de script', modelo: 'fluxo', editar: edit('</body>', '<script>setTimeout(() => { nadaAqui(); }, 0)</script></body>'), espera: /nadaAqui/, parts: ['comum'], modes: ['computador'], press: false },
  { nome: 'foco invisível', modelo: 'painel', editar: edit('</style>', '*:focus, *:focus-visible { outline: 0 !important; box-shadow: none !important; }\n</style>'), espera: /foco/, parts: ['comum'], modes: ['computador'], press: false },
  { nome: 'letra pintada que perde a cedilha', modelo: 'noite', editar: edit('</head>', '<style>.cover-text { padding-bottom: 0 !important; margin-bottom: 0 !important; line-height: 1; }</style></head>'), espera: /perde \d+ px embaixo/, parts: ['comum'], modes: ['computador'], press: false },
  { nome: 'nome do evento cortado no cartaz', modelo: 'programa', editar: (html) => swap(swap(html, 'data-marca>Vazante<', 'data-marca>Festival de Inverno<'), '</style>', '.poster h1 { white-space: nowrap; font-size: 24vw !important; }\n</style>'), espera: /cortado por/, parts: ['comum'], modes: ['celular'], press: false },
  { nome: 'página que pula ao carregar', modelo: 'fluxo', editar: edit("root.classList.add('montando');", ''), espera: /deslocamento de/, parts: ['comum'], modes: ['computador'], press: false },
  { nome: 'topo que se arruma só quando o script chega', modelo: 'noite', editar: edit("root.classList.add('montando');", ''), espera: /deslocamento de/, parts: ['comum'], modes: ['celular'], press: false },
  { nome: 'cartaz que só acha o tamanho quando a fonte chega', modelo: 'programa', preparar: edit('data-marca>Vazante<', 'data-marca>Festival de Inverno da Serra<'), editar: edit("title.style.setProperty('--linhas', fit(known));", ''), espera: /deslocamento de/, parts: ['comum'], modes: ['computador'], press: false },
  { nome: 'nome falado sem o texto do botão', modelo: 'painel', editar: edit(/(<button[^>]*id="new")/, '$1 aria-label="Criar"'), espera: /"Criar" não contém "Novo pedido"/, parts: ['comum'], modes: ['computador'], press: false },
  { nome: 'frase do Brasil no script de um site de Portugal', modelo: 'cadeira', estado: 'pendente', preparar: (html) => swap(html, 'lang="pt-BR"', 'lang="pt-PT"'), editar: edit('` Nome: ${name}.`', '` Meu nome é ${name}.`'), espera: /Meu nome é/, parts: ['estatico'] },
  { nome: 'aviso que aparece já escrito', modelo: 'botica', editar: edit('if (text) saying = setTimeout(() => { find(\'#bag-status\').textContent = text; }, SPEAK_MS);', 'find(\'#bag-status\').textContent = text;'), espera: /já escrito/, parts: ['roteiro'] },
  { nome: 'contagem que muda em silêncio', modelo: 'ensaio', editar: edit('id="count" role="status"', 'id="count"'), espera: /nenhuma região/, parts: ['roteiro'] },
  { nome: 'horário que não cabe', modelo: 'cadeira', editar: edit('fits: at + minutes <= to', 'fits: at <= to'), espera: /horários livres/, parts: ['roteiro'] },
];

/** Legitimate content that an eager check would refuse. */
const CONTROLS = [
  { nome: 'página final limpa, com “roxo” na marca e no produto', modelo: 'botica', final: true, editar: (html) => swap(clean(html), 'Sabonete de alecrim', 'Sabonete de manjericão roxo'), parts: ['estatico', 'roteiro'] },
  { nome: 'skill instalada dentro do projeto', modelo: 'painel', arquivos: { '.claude/skills/outra/index.html': '<a href="nao-existe.html">x</a>' }, parts: ['estatico'] },
  { nome: 'diálogo fechado antes do clique', modelo: 'palco', parts: ['comum'], modes: ['computador', 'celular'] },
  {
    // A bar that leaves exactly between the two photos of the measure: its white letters would be compared with the page behind it.
    nome: 'barra que some durante a medição', modelo: 'painel', parts: ['comum'], modes: ['computador'], press: false,
    editar: edit('</body>', '<style>html { scroll-padding-bottom: 6rem; }</style><p id="barra" style="position:fixed;inset:auto 0 0;padding:1rem;background:#111;color:#fff">Atalho para a demonstração</p><script>new MutationObserver((all, watch) => { if (document.getElementById("sixm-mask")) { watch.disconnect(); document.getElementById("barra").hidden = true; } }).observe(document.documentElement, { childList: true, subtree: true });</script></body>'),
  },
  { nome: 'prateleira com rolagem interna', modelo: 'botica', editar: edit(/(<main[^>]*>)/, '$1<div tabindex="0" role="region" aria-label="Fotos da loja" style="display:flex;gap:1rem;overflow-x:auto;padding:1rem">' + Array.from({ length: 12 }, (_, i) => `<p style="flex:0 0 16rem;margin:0">Prateleira número ${i + 1}, com velas e sabonetes.</p>`).join('') + '</div>'), parts: ['comum'], modes: ['computador', 'celular'], press: false },
];

const [part, share] = options.parte.split('/').map(Number);
const report = createReport({ modelo: 'verificador', modo: 'testes negativos' });
const { browser, reason } = await launch();
const out = options.out ? resolve(options.out) : null;

async function check(folder, test) {
  const { report: found } = await checkSite(folder, { final: test.final, parts: test.parts, modes: test.modes, press: test.press ?? true, views: ['computador grande'], browser, parallel: 2, out: out ? join(out, test.modelo) : undefined });
  return found.results.filter(({ estado }) => estado === (test.estado ?? 'reprovado'));
}
const words = (result) => [result.cenario, result.causa, result.esperado, result.observado].filter(Boolean).join(' ');

async function runCase(test, control) {
  const folder = await mkdtemp(join(tmpdir(), 'sixm-'));
  try {
    await cp(join(SKILL, 'assets', 'modelos', test.modelo), folder, { recursive: true });
    const file = join(folder, 'index.html');
    const good = (test.preparar ?? ((html) => html))(await readFile(file, 'utf8'));
    const edited = test.editar ? test.editar(good) : good;
    await writeFile(file, edited);
    for (const [path, content] of Object.entries(test.arquivos ?? {})) { await mkdir(dirname(join(folder, path)), { recursive: true }); await writeFile(join(folder, path), content); }
    const failures = await check(folder, test);
    if (control) {
      report.list(`aceita: ${test.nome}`, failures.map(words).slice(0, 3));
      return;
    }
    const right = failures.filter((result) => test.espera.test(words(result)));
    if (right.length) report.pass(`detecta: ${test.nome}`, { observado: words(right[0]) });
    else report.fail(`detecta: ${test.nome}`, failures.length ? 'reprovou por outro motivo' : 'o defeito passou sem aviso', { esperado: String(test.espera), observado: failures.map(words).slice(0, 2).join(' | ') || 'nenhuma falha' });
    await writeFile(file, good);
    report.list(`restaurado: ${test.nome}`, (await check(folder, test)).map(words).slice(0, 3));
  } catch (error) {
    report.fail(test.nome, `o teste parou: ${error.message.split('\n')[0]}`);
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}

/** What the commands answer when the call is wrong or a tool is missing. */
async function checkCommands() {
  const work = await mkdtemp(join(tmpdir(), 'sixm comando '));
  const run = (script, args, env = {}) => new Promise((done) => { execFile(process.execPath, [join(SKILL, 'scripts', script), ...args], { cwd: work, env: { ...process.env, ...env } }, (error, stdout, stderr) => done({ code: error?.code ?? 0, text: stdout + stderr })); });
  const expect = async (nome, call, code, words) => {
    const { code: got, text } = await call;
    if (got === code && words.test(text)) report.pass(`comando: ${nome}`, { observado: `saída ${got}` });
    else report.fail(`comando: ${nome}`, 'resposta diferente da prevista', { esperado: `saída ${code}, ${words}`, observado: `saída ${got}: ${text.trim().split('\n').at(-1)}` });
  };
  const model = join(SKILL, 'assets', 'modelos', 'painel');
  const print = async () => createHash('sha256').update(await readFile(join(model, 'index.html'))).digest('hex');
  try {
    const before = await print();
    const site = join(work, 'meu site');
    await cp(model, site, { recursive: true });
    await Promise.all([
      expect('ajuda', run('check.mjs', ['--ajuda']), EXIT.ok, /--final/),
      expect('pasta que não existe', run('check.mjs', ['nada-aqui']), EXIT.usage, /não encontrada/),
      expect('capturas dentro do site', run('check.mjs', [site, '--out', join(site, 'fotos')]), EXIT.usage, /fora da pasta do site/),
      expect('capturas dentro da skill', run('check.mjs', [site, '--out', join(SKILL, 'fotos')]), EXIT.usage, /pasta da skill/),
      expect('site dentro da skill', run('check.mjs', [join(SKILL, 'references')]), EXIT.usage, /dentro da pasta da skill/),
      expect('sem navegador, só a parte dos arquivos', run('check.mjs', [site, '--out', join(work, 'saida')], { PLAYWRIGHT_BROWSERS_PATH: join(work, 'vazio') }), EXIT.blocked, /BLOQUEADO[\s\S]*parte visual não rodou/),
      expect('telefone num modelo da skill', run('contato.mjs', [model, NUMBER]), EXIT.usage, /Copie o modelo/),
      expect('telefone inválido', run('contato.mjs', [site, '123']), EXIT.usage, /Número inválido/),
    ]);
    report.list('comando: o modelo da skill não foi alterado', before === await print() ? [] : ['o arquivo mudou']);
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}

if ('comandos'.includes(options.caso) && part === 1) await checkCommands();
if (!browser) report.blocked('testes negativos', reason);
else {
  const queue = [...CASES.map((test) => [test, false]), ...CONTROLS.map((test) => [test, true])].filter(([{ nome }], index) => nome.includes(options.caso) && index % share === part - 1);
  const worker = async () => { while (queue.length) await runCase(...queue.shift()); };
  try { await Promise.all(Array.from({ length: Number(options.paralelo) }, worker)); } finally { await browser.close(); }
}
console.log(asText(report.results, { verbose: true }));
if (out) await writeJson(join(out, 'verificador.json'), report.results);
process.exit(report.exitCode());

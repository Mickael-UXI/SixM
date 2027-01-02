/** Conferências da própria skill: guias, modelos, cores e galerias dizendo a mesma coisa. */
import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { basename, dirname, extname, join, posix } from 'node:path';
import { promisify } from 'node:util';
import { checkColors, checkCommon, shot } from './comum.mjs';
import { listFiles, registry, SKILL } from './estatico.mjs';
import { openScene } from './navegador.mjs';
import { serve } from './servidor.mjs';

const run = promisify(execFile);
const MOST_FILES = 260;
const LANES = 3;
const NOT_SHIPPED = /(?:^|\/)(?:node_modules|\.git|\.cache|site-check|__MACOSX|test-results)(?:\/|$)|\.(?:zip|skill|log|tmp|bak|orig|pem|key)$|(?:^|\/)(?:\.env|\.DS_Store|Thumbs\.db)/i;
/** Names and instructions of the first version that would mislead whoever reads the guides now. */
const OUTDATED = [/\bsete (?:modelos|visuais)\b/i, /assets\/template/, /primeira linha do site/i, /\bdata-lift\b(?!`? *\|)/, /href="data:,"/];
const models = Object.entries(registry.modelos);
const palettes = models.flatMap(([name, model]) => Object.keys(model.cores).map((palette) => ({ name, model, palette })));
const inLanes = async (jobs, work) => { const line = [...jobs]; await Promise.all(Array.from({ length: LANES }, async () => { while (line.length) await work(line.shift()); })); };

/** Runs a tool of the skill that only compares; its own words explain what is out of date. */
async function compare(report, cenario, file) {
  const { ok, words } = await run(process.execPath, [join(SKILL, 'scripts', file), '--conferir'], { timeout: 90_000 }).then(({ stdout }) => ({ ok: true, words: stdout }), (error) => ({ ok: false, words: `${error.stdout ?? ''}${error.stderr ?? ''}` }));
  report.list(cenario, ok ? [] : [words.trim() || `${file} não terminou`]);
}

export async function checkPackage(report) {
  const { files, escaping } = await listFiles(SKILL, { all: true });
  const read = (file) => readFile(join(SKILL, file), 'utf8');
  const has = new Set(files);
  const covers=['assets/estudio/capa.png',...models.map(([id])=>'assets/modelos/'+id+'/capa.png')];
  const count=files.filter(f=>!covers.includes(f)).length;
  report.list(`até ${MOST_FILES} arquivos mais as capas do catálogo`, count>MOST_FILES?[`são ${count}`]:[],{observado:String(files.length)});
  report.list('capas incluídas',covers.filter(f=>!has.has(f)));
  report.list('nada que não deva ser entregue', [...files.filter((file) => NOT_SHIPPED.test(file)), ...escaping.map((file) => `${file} aponta para fora`)]);

  /* ---------- SKILL.md ---------- */
  const main = await read('SKILL.md');
  const head = main.match(/^---\n([\s\S]*?)\n---\n/)?.[1] ?? '';
  const description = head.match(/^description:\s*(?:>-\s*\n)?([\s\S]*)$/m)?.[1].replace(/\s+/g, ' ').trim() ?? '';
  report.list('cabeçalho do SKILL.md', [
    /^name: sixm-v4$/m.test(head) ? null : 'o nome não é sixm-v4',
    description.length > 1024 || description.length < 100 ? `a descrição tem ${description.length} caracteres` : null,
    /[<>]/.test(description) ? 'a descrição tem < ou >' : null,
  ].filter(Boolean), { observado: `${description.length} caracteres` });
  report.list('uma skill só', files.filter((file) => basename(file) === 'SKILL.md' && file !== 'SKILL.md'));
  const guides = files.filter((file) => extname(file) === '.md' && !file.startsWith('assets/'));
  const headers = [];
  for (const file of guides.filter((name) => name !== 'SKILL.md')) if ((await read(file)).startsWith('---')) headers.push(`${file} tem cabeçalho próprio`);
  report.list('os guias não disparam sozinhos', headers);

  /* ---------- guides against files ---------- */
  const broken = [];
  const old = [];
  for (const file of guides) {
    const text = await read(file);
    for (const [, target] of text.matchAll(/\]\((?!https?:|#|mailto:)([^)#\s]+)(?:#[^)]*)?\)/g)) if (!has.has(posix.join(posix.dirname(file), target))) broken.push(`${file}: ${target}`);
    for (const [, target] of text.matchAll(/`((?:assets|references|scripts)\/[\w./-]+)`/g)) if (!has.has(target) && !files.some((name) => name.startsWith(target.replace(/\/?$/, '/')))) broken.push(`${file}: ${target}`);
    for (const pattern of OUTDATED) if (pattern.test(text)) old.push(`${file}: ${text.match(pattern)[0]}`);
  }
  for (const file of files.filter((name) => extname(name) === '.html')) for (const pattern of OUTDATED) if (pattern.test(await read(file))) old.push(`${file}: ${pattern.source}`);
  report.list('os guias citam arquivos que existem', broken);
  report.list('nenhuma instrução da versão antiga', old);
  const folders = [...new Set(files.filter((file) => /^assets\/modelos\/[^/]+\//.test(file)).map((file) => file.split('/')[2]))].sort();
  report.list('pastas, registro e guias têm os mesmos modelos', await (async () => {
    const problems = [];
    const names = models.map(([name]) => name);
    if (names.length !== 30) problems.push('Catálogo incompleto');
    if (JSON.stringify([...names].sort()) !== JSON.stringify(folders)) problems.push(`registro: ${names.join(', ')}; pastas: ${folders.join(', ')}`);
    const guide = await read('references/modelos.md');
    for (const name of names) {
      if (!main.includes(`| \`${name}\` |`)) problems.push(`${name} não está na tabela do SKILL.md`);
      if (!guide.includes(`\n## ${name}\n`)) problems.push(`${name} não tem seção em modelos.md`);
      if (!has.has(`scripts/roteiros/${name}.mjs`)) problems.push(`${name} não tem roteiro`);
    }
    return problems;
  })(), { observado: `${folders.length} modelos` });

  /* ---------- palettes: registry against styles ---------- */
  const different = [];
  for (const [name, model] of models) {
    if (!model.atributo) continue;
    const css = await read(model.estilo ? `assets/modelos/${name}/${model.estilo}` : model.atributo === 'data-palette' ? `assets/modelos/${name}/palettes.css` : `assets/modelos/${name}/index.html`);
    const found = [...css.matchAll(new RegExp(`^\\[${model.atributo}="([\\w-]+)"\\]`, 'gm'))].map(([, id]) => id).sort();
    const listed = Object.keys(model.cores).filter(Boolean).sort();
    if (JSON.stringify(found) !== JSON.stringify(listed)) different.push({ causa: name, esperado: listed.join(', '), observado: found.join(', ') });
  }
  report.list('cores do registro e do estilo', different, { observado: `${palettes.length} paletas` });
  report.list('99 paletas de interface e um modelo fixo', palettes.length !== 99 || models.filter(([, m])=>!m.atributo).length !== 1 ? [`são ${palettes.length}`] : [], { observado: String(palettes.length) });

  /* ---------- fonts travel with their licenses ---------- */
  const fontFolders = [...new Set(files.filter((file) => /\.woff2$/.test(file)).map((file) => dirname(file)))];
  report.list('fontes com licença', fontFolders.filter((folder) => !files.some((file) => dirname(file) === folder && /licen[sc]e|ofl/i.test(basename(file)))).map((folder) => `${folder} não tem o texto da licença`));

  const broke = [];
  await inLanes(files.filter((file) => extname(file) === '.mjs'), (file) => run(process.execPath, ['--check', join(SKILL, file)]).catch((error) => broke.push(`${file}: ${error.stderr?.split('\n').find((line) => /Error/.test(line)) ?? error.message}`)));
  report.list('scripts sem erro de escrita', broke);
  await compare(report, 'catálogo sincronizado', 'build-galeria.mjs');
  await compare(report, 'núcleo igual em todos os modelos', 'sync-nucleo.mjs');
  await compare(report, 'exemplos iguais às receitas', 'build-examples.mjs');
}

/** Screens that only exist after an action, where a palette could fail unseen. */
const ANOTHER_SCREEN = {
  botica: (scene) => scene.page.locator('[data-add]').filter({ visible: true }).first().click(),
  painel: (scene) => scene.page.locator('#new').click(),
  ensaio: (scene) => scene.page.locator('#wall [data-obra] > button').first().click(),
  programa: (scene) => scene.page.locator('[data-sessao] .session').filter({ visible: true }).first().click(),
  fluxo: (scene) => scene.page.locator('#run').click(),
  noite: (scene) => scene.page.locator('[data-menu]').click(),
  cadeira: (scene) => scene.page.locator('#marcar button[type="submit"]').click(),
  prancheta: (scene) => scene.page.locator('#list .row').last().click(),
  grito: (scene) => scene.page.locator('#build input[name="size"]').last().check({ force: true }),
};

/** Every palette of every model, read from top to bottom and in one more screen. */
export async function checkPalettes(browser, report) {
  const server = await serve(join(SKILL, 'assets', 'modelos'));
  const jobs = [];
  for (const palette of palettes) {
    jobs.push(palette);
    if (palette.model.escuro) jobs.push({ ...palette, dark: true });
  }
  try {
    await inLanes(jobs, async ({ name, model, palette, dark }) => {
      const label = `${name}, ${model.cores[palette]}${dark ? ', modo escuro' : ''}`;
      try {
        const { low, unsure, errors } = await checkColors(browser, server.url, `${name}/${palette ? `?cores=${palette}` : ''}`, { dark, at: '2027-03-09T13:00:00Z', open: ANOTHER_SCREEN[name] });
        report.list(`cores legíveis: ${label}`, [...low, ...errors], { viewport: 'celular' });
        for (const doubt of unsure) report.manual(`cores legíveis: ${label}`, doubt, { viewport: 'celular' });
      } catch (error) {
        report.fail(`cores legíveis: ${label}`, error.message.split('\n')[0]);
      }
    });
  } finally {
    await server.close();
  }
}

const WIDTHS = [320, 360, 390, 768, 1440];

export async function checkGalleries(browser, report, { out } = {}) {
  await compare(report, 'galeria, paletas e tabela iguais aos modelos', 'build-galeria.mjs');
  const server = await serve(join(SKILL, 'assets'));
  const { url } = server;
  try {
    const jobs = [];
    for (const file of ['galeria.html', 'paletas.html', 'exemplos.html']) {
      jobs.push(() => checkCommon(browser, url, file, report, { out, group: `${file} `, parallel: 1, press: false, modes: ['computador', 'celular', 'sem JavaScript'] }));
      jobs.push(async () => {
        for (const width of WIDTHS) {
          const scene = await openScene(browser, url, { path: file, view: { width, height: 900, touch: width < 600 } });
          const wide = await scene.page.evaluate(() => globalThis.__sixm.sideways());
          report.list(`${file} sem rolagem lateral`, wide ? [wide] : [], { viewport: `${width} px`, evidencia: await shot(scene, out, `${file} ${width}`) });
          await scene.close();
        }
      });
    }
    jobs.push(() => checkPicker(browser, url, report, out));
    jobs.push(async () => {
      const scene = await openScene(browser, url, { path: 'galeria.html', js: false });
      const links = await scene.page.evaluate(() => [...document.querySelectorAll('.all a')].map((link) => link.getAttribute('href')));
      const wanted = models.map(([name]) => `modelos/${name}/index.html`).concat(palettes.filter(({ model, palette }) => palette !== model.padrao).map(({ name, palette }) => `modelos/${name}/index.html?cores=${palette}`));
      report.list('galeria sem JavaScript lista tudo', wanted.filter((address) => !links.includes(address)), { observado: `${links.length} links` });
      await scene.close();
    });
    await inLanes(jobs, (job) => job());
  } finally {
    await server.close();
  }
}

/** Picks every model and every palette and reads what the two previews really opened. */
async function checkPicker(browser, url, report, out) {
  const scene = await openScene(browser, url, { path: 'galeria.html', view: 'computador grande' });
  const { page } = scene;
  const wrong = [];
  const color = new Map();
  try {
    for (const [name, model] of models) {
      await page.locator(`[data-modelo="${name}"]`).click();
      const ids = Object.keys(model.cores);
      for (let i = 0; i < Math.max(1, ids.length); i += 1) {
        if (ids.length) await page.locator('#colors button').nth(i).click();
        const palette = ids[i] ?? '';
        const seen = await page.evaluate(async ([attribute, expected]) => {
          const until = performance.now() + 8000;
          const views = [...document.querySelectorAll('.frame iframe')];
          for (;;) {
            const roots = views.map((view) => view.contentDocument?.documentElement);
            const ready = roots.every((root) => root?.classList.contains('js'));
            if (ready || performance.now() > until) {
              return {
                ready,
                names: roots.map((root) => root?.dataset.modelo),
                set: roots.map((root) => (attribute ? root?.getAttribute(attribute) ?? '' : '')),
                sizes: views.map((view) => view.contentWindow.innerWidth),
                tone: roots[0] ? getComputedStyle(roots[0]).getPropertyValue('--accent') + getComputedStyle(roots[0].querySelector('body')).backgroundColor + getComputedStyle(roots[0].querySelector('h1').closest('section, header, div, aside, main, body')).backgroundColor + roots[0].getAttribute(attribute ?? 'data-x') : '',
                link: document.querySelector('#open').getAttribute('href'), how: document.querySelector('#how').textContent, expected,
              };
            }
            await new Promise((done) => { setTimeout(done, 30); });
          }
        }, [model.atributo, palette]);
        const label = `${name} ${palette}`;
        if (!seen.ready) wrong.push(`${label}: a prévia não abriu`);
        if (seen.names.some((value) => value !== name)) wrong.push(`${label}: abriu ${seen.names.join(' e ')}`);
        if (seen.set.some((value) => value !== palette)) wrong.push(`${label}: cores aplicadas: ${seen.set.join(' e ')}`);
        if (seen.sizes.join() !== '1440,390') wrong.push(`${label}: larguras ${seen.sizes.join(' e ')}`);
        if (palette && !seen.how.includes(`${model.atributo}="${palette}"`)) wrong.push(`${label}: atributo mostrado: ${seen.how}`);
        if (!seen.link.startsWith(`modelos/${name}/index.html`) || (palette !== model.padrao && !seen.link.endsWith(`?cores=${palette}`))) wrong.push(`${label}: o link abre ${seen.link}`);
        if (color.has(seen.tone)) wrong.push(`${label}: cores iguais às de ${color.get(seen.tone)}`);
        color.set(seen.tone, label);
      }
    }
    const count = await page.evaluate(() => history.length);
    report.list('galeria: cada modelo e cada cor abre o site certo', wrong, { viewport: 'computador grande', observado: `${color.size} combinações`, evidencia: await shot(scene, out, 'galeria escolha') });
    report.list('galeria: voltar sai da página em um passo', count > 2 ? [`a escolha deixou ${count} entradas no histórico`] : []);
    report.list('galeria: sem erros', [...new Set(scene.errors)]);
  } finally {
    await scene.close();
  }
}

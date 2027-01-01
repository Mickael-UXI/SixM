/** Junta as partes: arquivos, navegador em qualquer página e o roteiro de cada modelo declarado em data-modelo. */
import { readFile } from 'node:fs/promises';
import { join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { checkCommon } from './comum.mjs';
import { checkStatic, readSite, registry, SKILL } from './estatico.mjs';
import { launch } from './navegador.mjs';
import { createReport } from './relato.mjs';
import { createScript } from './roteiro.mjs';
import { serve } from './servidor.mjs';

export const insideOf = (folder, path) => resolve(path) === resolve(folder) || resolve(path).startsWith(resolve(folder) + sep);
/** Other pages of the same site share styles and scripts: these three views show what is particular to them. */
const FEWER_MODES = ['computador', 'celular', 'sem JavaScript'];

/** Whether the page changes when the device is set to dark. */
const followsDevice = async (site, folder) => (await Promise.all(site.files.filter((file) => /\.(?:css|html?)$/i.test(file)).map((file) => readFile(join(folder, file), 'utf8')))).some((text) => /prefers-color-scheme:\s*dark/.test(text));

const modelsOf = (page) => (page.elements.find(({ tag }) => tag === 'html')?.attrs['data-modelo'] ?? '').split(/\s+/).filter(Boolean);
export const loadScript = (name) => import(pathToFileURL(join(SKILL, 'scripts', 'roteiros', `${name}.mjs`)).href);

/**
 * Checks one folder and returns the report. `browser` may come from outside to share it between sites.
 * parts: any of 'estatico', 'comum', 'roteiro', 'variacoes'.
 */
export async function checkSite(folder, { scenario = null, final = false, out, engine = 'chromium', matrix = false, parts = ['estatico', 'comum', 'roteiro'], browser: shared, modes, views, press = true, parallel = 4 } = {}) {
  const site = await readSite(folder);
  const report = createReport({ modelo: site.models.join(' ') || 'sem modelo', modo: final ? 'final' : 'exemplo' });
  if (parts.includes('estatico')) await checkStatic(site, report, { final });
  const wanted = parts.filter((part) => part !== 'estatico');
  if (!wanted.length || !site.main) return { site, report };

  const { browser, reason } = shared ? { browser: shared } : await launch(engine);
  if (!browser) {
    report.blocked('conferência no navegador', reason);
    return { site, report };
  }
  let server;
  try {
    server = await serve(folder);
    const dark = await followsDevice(site, folder);
    const jobs = [];
    for (const [file, page] of site.pages) {
      const isMain = page === site.main;
      const path = isMain ? '' : file.split('/').map(encodeURIComponent).join('/');
      const models = modelsOf(page);
      if (wanted.includes('comum')) {
        jobs.push(() => checkCommon(browser, server.url, path, report, { out, engine, phone: site.phone, matrix: matrix && isMain, dark: dark && isMain, group: isMain ? '' : file.replace(/\W+/g, '-'), modes: modes ?? (isMain ? undefined : FEWER_MODES), press, parallel }));
      }
      const script = createScript({ browser, folder, base: new URL(path, server.url).href, site: { ...site, models }, report, out, engine });
      if (scenario && isMain && wanted.includes('roteiro')) jobs.push(() => script.run('personalizado', scenario, views));
      for (const name of models.filter((model) => Object.hasOwn(registry.modelos, model))) {
        const { default: walk, variacoes = [] } = await loadScript(name);
        if (wanted.includes('roteiro')) jobs.push(() => script.run(name, walk, views));
        if (wanted.includes('variacoes') && isMain) jobs.push(async () => script.variations(name, variacoes, await readFile(join(folder, 'index.html'), 'utf8')));
      }
    }
    if (wanted.includes('roteiro') && !site.models.length && !scenario) report.manual('ação principal', 'o <html> não tem data-modelo: percorra a ação principal à mão, do primeiro clique ao resultado');
    // The common part and the walk of each model do not depend on each other.
    await Promise.all(jobs.map((job) => job()));
  } finally {
    await server?.close();
    if (!shared) await browser.close();
  }
  return { site, report };
}

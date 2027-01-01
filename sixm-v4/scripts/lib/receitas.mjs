/** Cada receita dos guias, sozinha numa página: larguras, sem script, menos movimento e o comportamento prometido. */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { SKILL } from './estatico.mjs';
import { walkWithKeyboard } from './comum.mjs';
import { decodeEntities } from './html.mjs';
import { openScene } from './navegador.mjs';
import { serve } from './servidor.mjs';

const EXPECTED = 19;
const LANES = 3;
const WATCH_MS = 300;
const framesIn = (page) => page.evaluate(async (time) => { const from = globalThis.__frames; await new Promise((done) => { setTimeout(done, time); }); return globalThis.__frames - from; }, WATCH_MS);
/** One frame may still be on its way when the count starts. */
const RESTING = 1;
/** The page hears about the preference a moment after it changes. */
const turn = async (page, value) => { await page.emulateMedia({ reducedMotion: value }); await page.waitForTimeout(120); };

/** What each recipe promises in its text. `say` receives a sentence and whether it held. */
const BEHAVIOR = {
  'Seguir com suavidade': async ({ page, settled }, say) => {
    // The browser announces the pointer at 0,0 when the page opens; the first trip ends before the count.
    await page.waitForTimeout(1600);
    say('parado, não desenha', await framesIn(page) <= RESTING);
    await page.mouse.move(40, 50);
    await page.mouse.move(120, 90);
    say('o ponteiro liga o movimento', await framesIn(page) > 3);
    await settled(() => page.evaluate(() => getComputedStyle(document.querySelector('.dot')).translate.startsWith('120px 90px')));
    say('chega ao ponteiro', /^120px 90px/.test(await page.evaluate(() => getComputedStyle(document.querySelector('.dot')).translate)));
    say('e volta a descansar', await framesIn(page) <= RESTING);
    await turn(page, 'reduce');
    await page.mouse.move(60, 60);
    say('com menos movimento, vai direto', (await page.evaluate(() => getComputedStyle(document.querySelector('.dot')).translate)).startsWith('60px 60px') && await framesIn(page) <= RESTING);
  },
  'Faixa que passa sem fim': async ({ page }, say) => {
    const state = () => page.evaluate(() => ({ lists: document.querySelectorAll('.marquee ul').length, hidden: document.querySelectorAll('.marquee ul[aria-hidden="true"]').length, moving: globalThis.__sixm.endless().length, button: document.querySelector('.hold').checkVisibility() }));
    const before = await state();
    say('uma cópia, fora do leitor de tela', before.lists === 2 && before.hidden === 1 && before.moving === 2);
    await page.locator('.hold').click();
    say('o botão para a faixa', (await state()).moving === 0);
    await page.locator('.hold').click();
    await page.mouse.move(0, 0);
    say('e volta a mover', (await state()).moving === 2);
    await turn(page, 'reduce');
    const calm = await state();
    say('ao pedir menos movimento, vira lista comum', calm.lists === 1 && calm.moving === 0 && !calm.button);
    await turn(page, 'no-preference');
    say('ligar de novo não junta cópias', (await state()).lists === 2);
  },
  'Troca de conteúdo com transição': async ({ page }, say) => {
    await page.evaluate(() => { const button = document.querySelector('button'); button.click(); button.click(); button.click(); });
    await page.waitForFunction(() => document.querySelector('.plan').textContent === 'Plano anual', null, { timeout: 3000 }).catch(() => {});
    say('três cliques seguidos valem três trocas', await page.locator('.plan').textContent() === 'Plano anual');
    await turn(page, 'reduce');
    await page.locator('button').click();
    say('com menos movimento, troca na hora', await page.locator('.plan').textContent() === 'Plano mensal');
  },
  'Cartão que vira': async ({ page }, say) => {
    const heard = () => page.evaluate(() => [...document.querySelectorAll('.side')].filter((side) => side.getAttribute('aria-hidden') !== 'true').map((side) => side.textContent));
    say('o leitor de tela recebe só a frente', (await heard()).join().startsWith('Plano Básico') && (await heard()).length === 1);
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    say('Enter vira o cartão', (await heard()).join() === '1 página e botão de contato');
    await page.keyboard.press('Space');
    say('Espaço desvira', (await heard()).join().startsWith('Plano Básico'));
  },
  'Carrossel em anel': async ({ page }, say) => {
    await page.locator('[data-turn="1"]').click();
    say('anuncia o item da frente', await page.locator('.now').textContent() === 'Barba, 2 de 6');
    say('os de trás não recebem foco', await page.locator('.ring li[inert]').count() === 5);
    await page.locator('[data-turn="-1"]').click();
    await page.locator('[data-turn="-1"]').click();
    say('dá a volta para trás', await page.locator('.now').textContent() === 'Infantil, 6 de 6');
    say('a página não rola para o lado', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  },
  Órbita: async ({ page }, say) => {
    say('gira à vista', await framesIn(page) > 3);
    await page.locator('.hold').click();
    say('o botão para', await framesIn(page) <= RESTING);
    await page.locator('.hold').click();
    await turn(page, 'reduce');
    say('para se a pessoa pedir menos movimento', await framesIn(page) <= RESTING);
    await turn(page, 'no-preference');
    await page.evaluate(() => { const space = document.createElement('div'); space.style.cssText = 'height: 3000px; width: 100%'; document.body.style.display = 'block'; document.body.append(space); scrollTo(0, 2500); });
    await page.waitForTimeout(150);
    say('para fora da tela', await page.evaluate(() => scrollY > 2000) && await framesIn(page) <= RESTING);
  },
  'Cartão que inclina': (tools, say) => keepsStyle(tools, say, '.tilt', '.tilt'),
  'Profundidade com o ponteiro': (tools, say) => keepsStyle(tools, say, '.scene', '.deck'),
};
async function keepsStyle({ page }, say, zone, target) {
  await page.evaluate((selector) => { document.querySelector(selector).style.outline = '1px solid red'; }, target);
  const box = await page.locator(zone).boundingBox();
  const own = () => page.evaluate((selector) => { const { style } = document.querySelector(selector); return { rx: style.getPropertyValue('--rx'), outline: style.outlineStyle }; }, target);
  await page.mouse.move(box.x + 8, box.y + 8);
  await page.mouse.move(box.x + 14, box.y + 12);
  say('segue o mouse', (await own()).rx !== '');
  await page.evaluate((selector) => document.querySelector(selector).dispatchEvent(new PointerEvent('pointerleave')), zone);
  const after = await own();
  say('ao sair, apaga só o que criou', after.rx === '' && after.outline === 'solid');
}

export async function checkRecipes(browser, report) {
  const page = await readFile(join(SKILL, 'assets', 'exemplos.html'), 'utf8');
  const recipes = [...page.matchAll(/<iframe[^>]*title="([^"]*)" srcdoc="([^"]*)"/g)].map(([, name, code]) => ({ name: decodeEntities(name), code: decodeEntities(code) }));
  report.list(`${EXPECTED} receitas na página de exemplos`, recipes.length === EXPECTED ? [] : [`são ${recipes.length}`]);
  report.list('exemplos sem internet', recipes.filter(({ code }) => /https?:\/\/(?!www\.w3\.org)/.test(code)).map(({ name }) => name));
  const server = await serve(join(SKILL, 'assets'), { overlay: Object.fromEntries(recipes.map(({ code }, i) => [`receita-${i}.html`, code])) });
  const line = recipes.map((recipe, i) => ({ ...recipe, path: `receita-${i}.html` }));
  const one = async ({ name, path, code }) => {
    const cenario = `receita “${name}”`;
    const problems = [];
    const visit = async (options, look) => {
      const scene = await openScene(browser, server.url, { path, ...options });
      try { await look(scene); problems.push(...scene.errors); } finally { await scene.close(); }
    };
    await visit({ view: { width: 288, height: 288, touch: true } }, async ({ page: view }) => {
      const wide = await view.evaluate(() => globalThis.__sixm.sideways());
      if (wide) problems.push(`celular de 320 px: ${wide}`);
      problems.push(...await view.evaluate(() => globalThis.__sixm.checkControls({ minimum: 44, touch: true }).small));
    });
    await visit({ js: false }, async ({ page: view }) => {
      const dead = await view.evaluate(() => [...document.querySelectorAll('.item, .side, li, h1')].filter((node) => !node.checkVisibility({ opacityProperty: true, visibilityProperty: true })).length);
      if (dead) problems.push(`sem JavaScript, ${dead} parte(s) não aparecem`);
    });
    await visit({ reduced: true }, async ({ page: view }) => {
      const left = await view.evaluate(() => globalThis.__sixm.endless().length);
      if (left || await framesIn(view) > RESTING) problems.push('continua se movendo para quem pede menos movimento');
    });
    if (/<(?:button|a|input)\b/.test(code)) {
      await visit({}, async (scene) => {
        const { hidden, unmarked, lost, stuck } = await walkWithKeyboard(scene);
        problems.push(...hidden, ...unmarked, ...lost, ...(stuck ? [`o Tab não sai de ${stuck}`] : []));
      });
    }
    if (BEHAVIOR[name]) {
      await visit({}, async (scene) => {
        const settled = (test) => scene.page.waitForFunction(() => true).then(async () => { const until = Date.now() + 4000; while (Date.now() < until && !await test()) await scene.page.waitForTimeout(40); });
        await BEHAVIOR[name]({ page: scene.page, settled }, (sentence, held) => { if (!held) problems.push(`não cumpriu: ${sentence}`); });
      });
    }
    report.list(cenario, [...new Set(problems)], { observado: BEHAVIOR[name] ? 'larguras, sem script, menos movimento e comportamento' : 'larguras, sem script e menos movimento' });
  };
  try {
    await Promise.all(Array.from({ length: LANES }, async () => {
      while (line.length) {
        const recipe = line.shift();
        try { await one(recipe); } catch (error) { report.fail(`receita “${recipe.name}”`, `parou no meio: ${error.message.split('\n')[0]}`); }
      }
    }));
  } finally {
    await server.close();
  }
}

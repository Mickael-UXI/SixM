/** Portfólio com desenho: filtro, linha escolhida, legenda e listas incomuns. */
import { swap } from '../lib/roteiro.mjs';

const readProjects = (t) => t.read(() => ({
  ready: Boolean(document.querySelector('#list')),
  projects: [...document.querySelectorAll('#list [data-projeto]')].map((item) => ({ name: item.querySelector('[data-nome]').textContent.trim(), note: item.querySelector('[data-nota]')?.textContent.trim() ?? '', kind: item.dataset.tipo })),
  filters: [...document.querySelectorAll('[data-filtro]')].map((button) => button.dataset.filtro),
}));
const chosen = (scene) => scene.all('#list .row[aria-pressed="true"]', (list) => list.map((row) => row.querySelector('[data-nome]').textContent.trim()));
const listed = (scene) => scene.all('#list li:not([hidden]) [data-nome]', (list) => list.map((node) => node.textContent.trim()));
/** The chosen row is on screen, alone, and its drawing and note are the ones shown. */
async function checkChoice(t, scene, name, project) {
  t.equal(`${name}: uma linha escolhida, e está à vista`, [await chosen(scene), await scene.shows('#list .row[aria-pressed="true"]')], [[project.name], true], scene);
  t.equal(`${name}: legenda da mesma obra`, await scene.text('#note'), project.note.replace(/\s+/g, ' '));
  t.ok(`${name}: desenho da mesma obra`, await scene.page.evaluate((text) => { const media = document.querySelector('#media > *'); const box = media?.getBoundingClientRect(); return Boolean(box && box.width > 40 && box.height > 40 && ((media.getAttribute('aria-label') ?? media.alt ?? '').includes(text) || media.tagName === 'IMG')); }, project.name), { scene });
}

export default async function (t) {
  const { ready, projects, filters } = await readProjects(t);
  if (!t.need('lista de projetos', ready)) return;
  if (!projects.length) {
    await t.visit('sem projetos', {}, async (scene) => t.ok('a página explica', (await scene.text('#empty')).length > 10, { scene }));
    return;
  }
  await t.visit('escolher projetos', {}, async (scene) => {
    await checkChoice(t, scene, 'ao abrir', projects[0]);
    for (const project of projects.slice(1)) {
      const choose = () => scene.press(scene.page.locator('#list .row').filter({ hasText: project.name }));
      if (project === projects[1]) await t.announces('trocar de projeto', scene, project.name, choose); else await choose();
      await checkChoice(t, scene, project.name, project);
    }
  });
  if (projects.length < 2 || !filters.length) { t.skip('filtros', 'não há o que filtrar'); return; }
  await t.visit('filtros', {}, async (scene) => {
    await scene.press(scene.page.locator('#list .row').last());
    for (const kind of [...filters.filter((name) => name !== 'todos'), 'todos']) {
      const button = scene.page.locator(`[data-filtro="${kind}"]`);
      if (!await button.count()) continue;
      const before = (await chosen(scene))[0];
      const expected = projects.filter((project) => kind === 'todos' || project.kind === kind);
      if (expected.length) await scene.press(button);
      else await t.announces(`${kind}: categoria vazia`, scene, 'Nenhum projeto', () => scene.press(button));
      t.equal(`${kind}: lista`, await listed(scene), expected.map(({ name }) => name), scene);
      if (expected.length) await checkChoice(t, scene, kind, expected.find(({ name }) => name === before) ?? expected[0]);
      else t.ok(`${kind}: categoria vazia explica`, (await scene.text('#empty')).length > 10 && !await scene.shows('#stage'), { scene });
    }
  });
  if (t.view.startsWith('celular')) return;
  await t.visit('passar o mouse só mostra', {}, async (scene) => {
    const row = scene.page.locator('#list .row').nth(1);
    await row.hover();
    await scene.settle();
    t.equal('prévia da segunda', await scene.text('#note'), projects[1].note, scene);
    t.equal('a escolha não muda', await chosen(scene), [projects[0].name]);
    await scene.page.mouse.move(5, 5);
    await scene.settle();
    t.equal('sair volta à escolhida', await scene.text('#note'), projects[0].note);
    await row.focus();
    await scene.page.keyboard.press('Enter');
    await scene.settle();
    await checkChoice(t, scene, 'pelo teclado', projects[1]);
  });
}

const PROJECT = /\s*<li data-projeto="(\w+)"[\s\S]*?<\/li>/g;
const keep = (html, test) => { let index = -1; return swap(html, PROJECT, (all, id) => { index += 1; return test(id, index) ? all : ''; }); };
const general = async (t) => (await import('./prancheta.mjs')).default(t);
export const variacoes = [
  { nome: 'primeiro projeto renomeado', telas: ['computador', 'celular'], editar: (html) => swap(swap(html, 'data-projeto="ladeira"', 'data-projeto="casa &quot;nova&quot;"'), 'Casa da Ladeira', 'Casa &quot;Nova&quot; d’Água &amp; Sal'), conferir: general },
  { nome: 'sem a ladeira', editar: (html) => keep(html, (id) => id !== 'ladeira'), conferir: general },
  { nome: 'ordem trocada', editar: (html) => { const items = html.match(PROJECT); return html.replace(items.join(''), items.toReversed().join('')); }, conferir: general },
  { nome: 'um projeto', editar: (html) => keep(html, (id, index) => index === 2), conferir: async (t) => { await general(t); await t.visit('um só', {}, async (scene) => t.equal('sem filtros inúteis', await scene.shows('.filters'), false, scene)); } },
  { nome: 'nenhum projeto', editar: (html) => keep(html, () => false), conferir: general },
  { nome: 'categoria vazia', editar: (html) => html.replaceAll('data-tipo="publico"', 'data-tipo="casa"'), conferir: async (t) => { await general(t); await t.visit('voltar', {}, async (scene) => { await scene.press('[data-filtro="publico"]'); await scene.press('#empty button'); t.equal('volta a ver todos', (await listed(scene)).length, 5, scene); }); } },
  { nome: 'projeto sem desenho nem foto', editar: (html) => swap(html, /data-volumes="[^"]*" data-arvores="[^"]*"/, ''), conferir: general },
  { nome: 'foto que não carrega', editar: (html) => swap(html, /data-volumes="[^"]*" data-arvores="[^"]*"/, 'data-foto="fotos/nao-existe.webp" data-alt="Fachada"'), conferir: (t) => t.visit('sem foto', { accept: /nao-existe|404/ }, async (scene) => { await checkChoice(t, scene, 'cai para o nome', { name: 'Casa da Ladeira', note: 'Três patamares acompanham a rua em declive.' }); }) },
  { nome: 'telas pequenas', telas: ['celular estreito', 'celular deitado'], conferir: general },
];

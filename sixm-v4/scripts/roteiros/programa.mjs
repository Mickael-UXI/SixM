/** Programação: dias, filtros, detalhes, lista guardada, conflitos e aparelho que não guarda. */
import { instantAt, swap, toMinutes } from '../lib/roteiro.mjs';

const DAY = 1440;
const readDays = (t) => t.read(() => [...document.querySelectorAll('[data-dia]')].map((section) => ({
  date: section.dataset.dia,
  sessions: [...section.querySelectorAll('[data-sessao]')].map(({ dataset, children, ...node }, i) => { const item = section.querySelectorAll('[data-sessao]')[i]; return { id: dataset.sessao, from: dataset.inicio, to: dataset.fim, venue: dataset.local, track: dataset.trilha, name: item.querySelector('[data-nome]').textContent.trim(), about: item.querySelector('[data-sobre]')?.textContent.trim().replace(/\s+/g, ' ') ?? '' }; }),
})));
/** Absolute minutes, so a session that passes midnight meets the next day correctly. */
const withTimes = (days) => days.flatMap(({ date, sessions }) => sessions.map((session) => {
  const base = Date.parse(`${date}T00:00:00Z`) / 60_000;
  const [from, to] = [toMinutes(session.from), toMinutes(session.to)];
  return { ...session, date, start: base + from, end: base + (to > from ? to : to + DAY) };
}));
const clash = (a, b) => a.start < b.end && b.start < a.end;
const listed = (scene) => scene.all('[data-dia]:not([hidden]) [data-sessao]:not([hidden]) .session strong', (list) => list.map((node) => node.textContent.trim()));
const star = (scene, session) => scene.page.locator(`[data-sessao="${session.id}"] .keep`);
const openDay = async (scene, days, date) => scene.press(scene.page.locator('#dates button').nth(days.findIndex((day) => day.date === date)));
const mine = (scene) => scene.all('#mine li strong', (list) => list.map((node) => node.textContent.trim()));

export default async function (t) {
  const days = await readDays(t);
  if (!t.need('programação na página', days.length)) return;
  const all = withTimes(days);
  await t.visit('dias e filtros', { at: `${days[0].date}T03:30:00Z` }, async (scene) => {
    for (const { date, sessions } of days) {
      await openDay(scene, days, date);
      t.equal(`${date}: sessões`, await listed(scene), sessions.map(({ name }) => name), scene);
    }
    const last = days.at(-1);
    for (const kind of await scene.all('#track option', (list) => list.map((option) => option.value).filter(Boolean))) {
      const expected = last.sessions.filter(({ track }) => track === kind).map(({ name }) => name);
      const choose = async () => { await scene.find('#track').selectOption(kind); await scene.settle(); };
      if (expected.length) await choose(); else await t.announces(`trilha ${kind}: vazia`, scene, 'Nenhuma sessão', choose);
      t.equal(`trilha ${kind}`, await listed(scene), expected, scene);
      if (!expected.length) t.ok(`trilha ${kind}: vazia explica`, (await scene.text('#none')).length > 10, { scene });
    }
    const options = (id) => scene.all(`${id} option`, (list) => list.map((option) => option.value).filter(Boolean));
    const places = await options('#venue');
    const pairs = (await options('#track')).flatMap((kind) => places.map((place) => [kind, place]));
    const alone = pairs.find(([kind, place]) => last.sessions.some(({ track }) => track === kind) && !last.sessions.some(({ track, venue }) => track === kind && venue === place));
    if (alone) {
      await scene.find('#track').selectOption(alone[0]);
      await t.announces('filtro sem resultado', scene, 'Nenhuma sessão', async () => { await scene.find('#venue').selectOption(alone[1]); await scene.settle(); });
    }
  });
  if (!all.length) return;

  await t.visit('detalhes', {}, async (scene) => {
    const session = all[0];
    await openDay(scene, days, session.date);
    await scene.press(`[data-sessao="${session.id}"] .session`);
    t.equal('sessão certa', [await scene.text('#details-title'), await scene.text('#details-text')], [session.name, session.about], scene);
    await scene.press('#details-keep');
    t.ok('guardar pelos detalhes', /Tirar/.test(await scene.text('#details-keep')), { observado: await scene.text('#details-keep') });
    if (scene.touch) await scene.press('#details-close'); else { await scene.page.keyboard.press('Escape'); await scene.settle(); }
    t.equal('fecha e o foco volta à sessão', [await scene.page.locator('#details[open]').count(), await scene.page.evaluate(() => document.activeElement.closest('[data-sessao]')?.dataset.sessao)], [0, session.id]);
    t.equal('estrela marcada', await star(scene, session).getAttribute('aria-pressed'), 'true');
  });

  const pair = all.flatMap((a, i) => all.slice(i + 1).filter((b) => clash(a, b)).map((b) => [a, b]))[0];
  const apart = all.flatMap((a, i) => all.slice(i + 1).filter((b) => b.date === a.date && a.end === b.start).map((b) => [a, b]))[0];
  await t.visit('lista e conflitos', {}, async (scene) => {
    const wanted = pair ?? all.slice(0, 2);
    for (const session of wanted) { await openDay(scene, days, session.date); await scene.press(star(scene, session)); }
    const names = await mine(scene);
    t.equal('guardadas na ordem do dia', names.map((name) => wanted.find((session) => name.startsWith(session.name))?.id), wanted.toSorted((a, b) => a.start - b.start).map(({ id }) => id), scene);
    if (pair) {
      const text = await scene.all('#mine .clash', (list) => list.map((node) => node.textContent));
      t.ok('avisa o conflito nas duas', text.length === 2 && text[0].includes(pair[1].name) && text[1].includes(pair[0].name), { observado: text, scene });
    } else t.skip('conflito', 'nenhuma sessão deste programa bate com outra');
    await scene.page.reload();
    await scene.ready();
    t.equal('continua guardada depois de recarregar', (await mine(scene)).length, wanted.length);
    await scene.press('#mine button');
    t.equal('tirar da lista', (await mine(scene)).length, wanted.length - 1);
    t.equal('sem conflito depois de tirar', await scene.page.locator('#mine .clash').count(), 0);
    t.ok('o foco não se perde', await scene.page.evaluate(() => document.activeElement !== document.body));
  });
  if (apart) {
    await t.visit('uma acaba quando a outra começa', {}, async (scene) => {
      for (const session of apart) { await openDay(scene, days, session.date); await scene.press(star(scene, session)); }
      t.equal('não é conflito', await scene.page.locator('#mine .clash').count(), 0, scene);
    });
  }
  const blocked = (context) => context.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('bloqueado', 'SecurityError'); } }));
  await t.visit('aparelho que não guarda', { prepare: blocked }, async (scene) => {
    await openDay(scene, days, all[0].date);
    await scene.press(star(scene, all[0]));
    t.equal('a lista funciona', (await mine(scene)).length, 1);
    t.ok('avisa que não ficou guardada', /não deixou guardar/i.test(await scene.text('#mine-note')), { observado: await scene.text('#mine-note'), scene });
  });
}

const day = (html, index, items) => { let i = -1; return swap(html, /(<section class="day"[^>]*>\s*<h2>[^<]*<\/h2>\s*<ol>)[\s\S]*?(<\/ol>)/g, (all, open, close) => { i += 1; return i === index ? open + items + close : all; }); };
const session = (id, from, to, venue, name) => `<li data-sessao="${id}" data-inicio="${from}" data-fim="${to}" data-local="${venue}" data-trilha="musica"><p class="when" data-hora></p><h3 data-nome>${name}</h3><p data-onde></p><p data-sobre>Teste.</p></li>`;
const general = async (t) => (await import('./programa.mjs')).default(t);
export const variacoes = [
  ...['Maré Cheia', 'Festival de Inverno da Serra', 'MAMMOTH', 'Rio', 'Interculturalidade'].map((name) => ({
    nome: `cartaz “${name}”`, telas: ['computador', 'celular', 'celular estreito'], editar: (html) => swap(html, 'data-marca>Vazante<', `data-marca>${name}<`), conferir: (t) => t.visit('nome do evento', {}, async (scene) => {
      const seen = await scene.page.evaluate(() => {
        const title = document.querySelector('.poster h1');
        const range = document.createRange();
        range.selectNodeContents(title);
        const lines = [...range.getClientRects()];
        const size = parseFloat(getComputedStyle(title).fontSize);
        return { lines: new Set(lines.map(({ top }) => Math.round(top))).size, right: Math.round(Math.max(...lines.map((box) => box.right))), room: document.documentElement.clientWidth, share: Math.round((size / innerWidth) * 100) };
      });
      t.ok('inteiro, sem partir palavra', seen.right <= seen.room && seen.lines <= Math.min(2, name.split(' ').length), { esperado: `até ${seen.room} px, em até ${Math.min(2, name.split(' ').length)} linha(s)`, observado: seen, scene });
    }),
  })),
  { nome: 'dia sem sessões', editar: (html) => day(html, 1, ''), conferir: general },
  {
    nome: 'conflito depois da meia-noite', editar: (html) => day(day(html, 0, session('noite', '23:00', '01:30', 'cais', 'Baile &quot;da&quot; Lua')), 1, session('madrugada', '01:00', '02:00', 'cine', 'Sessão da madrugada') + session('manha', '10:00', '11:00', 'cine', 'Café')), conferir: (t) => t.visit('virada', {}, async (scene) => {
      const days = await readDays(t);
      for (const item of withTimes(days).filter(({ id }) => ['noite', 'madrugada', 'manha'].includes(id))) { await openDay(scene, days, item.date); await scene.press(star(scene, item)); }
      const text = await scene.all('#mine .clash', (list) => list.map((node) => node.textContent));
      t.ok('só as duas da madrugada batem, da 1h à 1h30', text.length === 2 && text.every((line) => /1h às 1h30/.test(line)), { observado: text, scene });
    }),
  },
  {
    nome: 'duas sessões no mesmo lugar e hora', editar: (html) => day(html, 0, session('a', '19:00', '20:00', 'cais', 'Um') + session('b', '19:00', '20:30', 'cais', 'Outro')), conferir: (t) => t.visit('lado a lado', {}, async (scene) => {
      const boxes = await scene.all('[data-dia]:not([hidden]) [data-sessao] .session strong', (list) => list.map((node) => { const { left, right, top, bottom } = node.getBoundingClientRect(); return { left, right, top, bottom }; }));
      const [a, b] = boxes;
      t.ok('os dois nomes à vista', boxes.length === 2 && (a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top), { observado: boxes, scene });
    }),
  },
  {
    nome: 'acontecendo agora', conferir: async (t) => {
      const [first] = withTimes(await readDays(t));
      const zone = await t.read(() => document.documentElement.dataset.fuso);
      await t.visit('agora', { at: instantAt(first.date, toMinutes(first.from) + 5, zone), zone: 'Asia/Tokyo' }, async (scene) => {
        t.ok('marca a sessão em curso', /Acontecendo agora/.test(await scene.text(`[data-sessao="${first.id}"]`)), { scene });
        t.equal('abre no dia de hoje', await scene.shows(`[data-dia="${first.date}"]`), true);
      });
    },
  },
];

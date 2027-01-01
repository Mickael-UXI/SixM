/** Agendamento: horários oferecidos, troca de serviço, mensagem e datas. */
import { centsIn, dayAfter, instantAt, shifts, swap, weekdayOf } from '../lib/roteiro.mjs';

const readAgenda = (t) => t.read(() => {
  const box = document.querySelector('#marcar');
  return {
    zone: document.documentElement.dataset.fuso,
    ready: Boolean(box),
    grid: Number(box?.dataset.grade ?? 60), lead: Number(box?.dataset.antecedencia ?? 0), horizon: Number(box?.dataset.horizonte ?? 60), shown: Number(box?.dataset.dias ?? 6),
    services: [...document.querySelectorAll('[data-servico][data-online]')].map((row) => ({ id: row.dataset.servico, name: row.querySelector('[data-nome]').textContent.trim(), minutes: Number(row.dataset.min), cents: Number(row.dataset.centavos) })),
    week: Object.fromEntries([...document.querySelectorAll('tr[data-dia]')].map((row) => [row.dataset.dia, row.dataset.turnos])),
    special: Object.fromEntries([...document.querySelectorAll('[data-excecao]')].map((row) => [row.dataset.excecao, row.dataset.turnos])),
  };
});

/** The same rules, written again from the description: whole service inside one shift, with notice. */
function plan(agenda, service, today, nowMinutes) {
  const days = [];
  for (let i = 0; i <= agenda.horizon && days.length < agenda.shown; i += 1) {
    const date = dayAfter(today, i);
    const open = shifts(agenda.special[date] ?? agenda.special[date.slice(5)] ?? agenda.week[weekdayOf(date)]);
    const free = [];
    for (const [from, to] of open) for (let at = from; at < to && at < 1440; at += agenda.grid) if (at + service.minutes <= to && (i > 0 || at >= nowMinutes + agenda.lead)) free.push(at);
    if (free.length) days.push({ date, free });
  }
  return days;
}
const hour = (minutes) => `${Math.floor(minutes / 60)}h${minutes % 60 ? String(minutes % 60).padStart(2, '0') : ''}`;
const pick = async (scene, name, value) => scene.press(scene.page.locator(`#marcar label:has(input[name="${name}"][value="${value}"])`));
const freeTimes = (scene) => scene.all('#times input:not(:disabled)', (list) => list.map((input) => Number(input.value)));
const shownDays = (scene) => scene.all('#days input', (list) => list.map((input) => input.value));

export default async function (t) {
  const agenda = await readAgenda(t);
  if (!t.need('agenda na página', agenda.ready && agenda.services.length)) return;
  const zone = agenda.zone ?? 'America/Sao_Paulo';
  // A Monday morning, before most shops open.
  const today = '2027-02-01';
  const at = instantAt(today, 7 * 60, zone);
  const longest = agenda.services.reduce((a, b) => (b.minutes > a.minutes ? b : a));
  const shortest = agenda.services.reduce((a, b) => (b.minutes < a.minutes ? b : a));
  const open = plan(agenda, shortest, today, 7 * 60).length > 0;

  if (!open) {
    await t.visit('agenda sem dias', { at }, async (scene) => {
      t.ok('sem dias, a página oferece contato', await scene.shows('#empty a, #empty button'), { scene });
    });
    return;
  }

  await t.visit('horários oferecidos', { at }, async (scene) => {
    for (const service of agenda.services) {
      await pick(scene, 'service', service.id);
      const expected = plan(agenda, service, today, 7 * 60);
      t.equal(`dias livres para ${service.name}`, await shownDays(scene), expected.map(({ date }) => date), scene);
      const wrong = [];
      for (const { date, free } of expected) {
        await pick(scene, 'day', date);
        const shown = await freeTimes(scene);
        if (JSON.stringify(shown) !== JSON.stringify(free)) wrong.push(`${date}: ${shown.map(hour).join(' ')} em vez de ${free.map(hour).join(' ')}`);
      }
      t.equal(`horários livres para ${service.name}`, wrong, []);
    }
  });

  await t.visit('trocar de serviço não leva horário que não cabe', { at }, async (scene) => {
    const day = plan(agenda, shortest, today, 7 * 60).map((item) => ({ ...item, trap: item.free.find((time) => !plan(agenda, longest, today, 7 * 60).find(({ date }) => date === item.date)?.free.includes(time)) })).find(({ trap }) => trap !== undefined);
    if (!day) { t.skip('trocar de serviço', 'todos os serviços cabem nos mesmos horários'); return; }
    await pick(scene, 'service', shortest.id);
    if (await scene.page.locator(`#days input[value="${day.date}"]`).count() === 0) { t.skip('trocar de serviço', 'o dia de teste não aparece'); return; }
    await pick(scene, 'day', day.date);
    await pick(scene, 'time', day.trap);
    await pick(scene, 'service', longest.id);
    t.equal(`${hour(day.trap)} deixa de estar escolhido`, await scene.page.locator('#times input:checked').count(), 0);
    await scene.press('#marcar button[type="submit"]');
    t.equal('sem horário válido, nada é enviado', (await scene.opened()).length, 0, scene);
    t.ok('a página diz o que falta', /hor[áa]rio/i.test(await scene.text('#summary')), { observado: await scene.text('#summary') });
  });

  await t.visit('pedido completo', { at }, async (scene) => {
    const [first] = plan(agenda, longest, today, 7 * 60);
    const time = first.free.at(-1);
    await pick(scene, 'service', longest.id);
    await t.announces('pedir sem horário', scene, 'Falta escolher o horário', () => scene.press('#marcar button[type="submit"]'));
    t.equal('sem escolher horário, nada é enviado', (await scene.opened()).length, 0);
    await pick(scene, 'day', first.date);
    await t.announces('escolher o horário', scene, hour(time), () => pick(scene, 'time', time));
    const screen = await scene.text('#summary');
    await scene.find('#name').fill('Pessoa "de" Teste & Cia');
    await t.announces('pedido pronto', scene, 'Pedido pronto', async () => {
      if (scene.touch) await scene.press('#marcar button[type="submit"]');
      else { await scene.find('#name').press('Enter'); await scene.settle(); }
    });
    if (!t.phone) { t.ok('sem telefone, a página entrega o texto para copiar', await scene.shows('#sent [data-copiar]'), { scene }); return; }
    const opened = await scene.opened();
    if (!t.equal('uma conversa preparada', opened.length, 1, scene)) return;
    const { problem, text } = await scene.message(opened[0]);
    t.equal('endereço da conversa', problem, null);
    const weekday = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', timeZone: 'UTC' }).format(new Date(`${first.date}T12:00:00Z`));
    for (const [what, piece] of [['serviço', longest.name], ['horário', hour(time)], ['dia', String(Number(first.date.slice(8)))], ['nome', 'Pessoa "de" Teste & Cia']]) t.ok(`mensagem com ${what}`, text.includes(piece), { esperado: piece, observado: text });
    t.equal('preço da mensagem', centsIn(text.slice(text.search(/R\$|€|\bUS/))), longest.cents);
    t.ok('tela e mensagem dizem o mesmo', screen.includes(longest.name) && screen.includes(hour(time)) && (await t.read(() => document.documentElement.lang) !== 'pt-BR' || screen.toLowerCase().includes(weekday)), { observado: screen });
    t.equal('o link de repetir leva a mesma mensagem', (await scene.message('#sent-link')).text, text);
  });

  await t.visit('visitante em outro fuso', { at, zone: 'Asia/Tokyo' }, async (scene) => {
    const expected = plan(agenda, agenda.services[0], today, 7 * 60);
    t.equal('os dias são os do negócio', await shownDays(scene), expected.map(({ date }) => date), scene);
    t.equal('os horários são os do negócio', await freeTimes(scene), expected[0].free);
    const notice = await scene.text('#zone');
    t.ok('a página avisa o fuso, com o nome que se usa', /\p{L}{3}/u.test(notice) && !/[/_]|\bSao\b/.test(notice), { observado: notice, scene });
    const [first] = expected;
    await pick(scene, 'day', first.date);
    await pick(scene, 'time', first.free[0]);
    await scene.press('#marcar button[type="submit"]');
    const text = t.phone ? (await scene.message('#sent-link')).text : await scene.find('#sent textarea').inputValue();
    t.ok('a mensagem diz de que relógio é a hora', text.includes(notice), { esperado: notice, observado: text });
  });

  await t.visit('página aberta de um dia para o outro', { at }, async (scene) => {
    const [first] = plan(agenda, shortest, today, 7 * 60);
    await pick(scene, 'service', shortest.id);
    await pick(scene, 'day', first.date);
    await pick(scene, 'time', first.free[0]);
    const later = dayAfter(first.date, 1);
    await scene.tick(instantAt(later, 30, zone));
    t.equal('dias recalculados', await shownDays(scene), plan(agenda, shortest, later, 30).map(({ date }) => date), scene);
    t.equal('a escolha vencida saiu', await scene.page.locator('#times input:checked').count(), 0);
  });
}

const SATURDAY = instantAt('2026-12-26', 8 * 60, 'America/Sao_Paulo');
const free = async (t, scene, service) => { await pick(scene, 'service', service); await pick(scene, 'day', '2026-12-26'); return freeTimes(scene); };
export const variacoes = [
  {
    nome: 'sábado 26/12/2026', telas: ['computador', 'celular'], conferir: (t) => t.visit('sábado', { at: SATURDAY }, async (scene) => {
      t.equal('16h aceita 40 min', (await free(t, scene, 'corte')).includes(960), true, scene);
      t.equal('16h recusa 70 min', (await free(t, scene, 'corte-barba')).includes(960), false, scene);
      t.equal('domingo não aparece', (await shownDays(scene)).includes('2026-12-27'), false);
      t.equal('ano-novo não aparece', (await shownDays(scene)).includes('2027-01-01'), false);
    }),
  },
  {
    nome: 'serviço de 60 min', editar: (html) => swap(html, 'data-servico="corte" data-min="40"', 'data-servico="corte" data-min="60"'), conferir: (t) => t.visit('60 min', { at: SATURDAY }, async (scene) => {
      t.equal('16h aceita 60 min, termina às 17h', (await free(t, scene, 'corte')).includes(960), true, scene);
      t.equal('nada depois das 16h', Math.max(...await freeTimes(scene)), 960);
    }),
  },
  {
    nome: 'pausa de almoço', conferir: (t) => t.visit('almoço', { at: SATURDAY }, async (scene) => {
      await pick(scene, 'service', 'corte-barba');
      await pick(scene, 'day', '2026-12-28');
      t.equal('11h recusa 70 min antes do almoço', (await freeTimes(scene)).includes(660), false, scene);
      t.equal('meio-dia não é oferecido', (await freeTimes(scene)).includes(720), false);
      await pick(scene, 'service', 'corte');
      t.equal('11h aceita 40 min', (await freeTimes(scene)).includes(660), true);
    }),
  },
  {
    nome: 'turno que passa da meia-noite', editar: (html) => swap(html, 'data-turnos="09:00-17:00"><th scope="row">Sábado</th><td>9h às 17h', 'data-turnos="20:00-01:00"><th scope="row">Sábado</th><td>20h às 1h'), conferir: (t) => t.visit('madrugada', { at: SATURDAY, zone: 'Europe/Lisbon' }, async (scene) => {
      t.equal('inícios só até a meia-noite', (await free(t, scene, 'corte-barba')).at(-1), 1380, scene);
      const zone = 'America/Sao_Paulo';
      await scene.tick(instantAt('2026-12-27', 30, zone));
      t.ok('aberto na madrugada de domingo', /Aberto agora, até 1h/.test(await scene.text('#open')), { observado: await scene.text('#open'), scene });
      await scene.tick(instantAt('2026-12-27', 60, zone));
      t.ok('fechado a partir de 1h', /Fechado agora. Abre amanhã/.test(await scene.text('#open')), { observado: await scene.text('#open') });
    }),
  },
  {
    nome: 'semana inteira fechada', editar: (html) => html.replace(/data-turnos="[^"]*"(><th scope="row">[^<]*<\/th><td>)[^<]*/g, 'data-turnos=""$1Fechado'), conferir: (t) => t.visit('fechada', { at: SATURDAY }, async (scene) => {
      t.ok('a página responde e explica', /Não há atendimento/.test(await scene.text('#empty')), { observado: await scene.text('#empty'), scene });
      t.equal('contato disponível', (await scene.message('#empty a')).problem, null);
      t.equal('formulário escondido', await scene.shows('#agenda'), false);
    }),
  },
  {
    nome: 'sem telefone', editar: (html) => swap(html, 'data-whatsapp="5500000000000"', 'data-whatsapp=""'), conferir: (t) => t.visit('copiar', { at: SATURDAY }, async (scene) => {
      await free(t, scene, 'corte');
      await pick(scene, 'time', 960);
      await scene.press('#marcar button[type="submit"]');
      t.equal('nenhuma janela', (await scene.opened()).length, 0);
      await scene.press('#sent [data-copiar]');
      const text = await scene.find('#sent textarea').inputValue();
      t.ok('texto pronto para copiar', /Corte/.test(text) && /16h/.test(text), { observado: text, scene });
      t.equal('nenhum link para o vazio', await scene.page.locator('a[href*="wa.me"]').count(), 0);
    }),
  },
  {
    nome: 'Portugal, em euros', editar: (html) => swap(swap(swap(swap(html, 'lang="pt-BR"', 'lang="pt-PT"'), 'data-moeda="BRL"', 'data-moeda="EUR"'), 'data-fuso="America/Sao_Paulo"', 'data-fuso="Europe/Lisbon"'), /R\$/g, '€'), conferir: (t) => t.visit('euros', { at: '2026-12-22T08:00:00Z' }, async (scene) => {
      const price = await scene.text('[data-servico="corte"] [data-preco]');
      t.ok('preço em euros, sem conversão', /€/.test(price) && centsIn(price) === 4500, { observado: price });
      await pick(scene, 'service', 'corte');
      await scene.press(scene.page.locator('#times label:has(input:not(:disabled))').first());
      await scene.press('#marcar button[type="submit"]');
      const { text } = await scene.message((await scene.opened())[0]);
      t.ok('mensagem em euros', /45\s?€|€\s?45/.test(text) && !/R\$/.test(text), { observado: text });
    }),
  },
];

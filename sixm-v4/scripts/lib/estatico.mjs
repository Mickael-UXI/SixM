import { verificarScripts } from './sintaxe.mjs';
/** Conferências que leem os arquivos, sem navegador: ligações, dados, metadados e restos do exemplo. */
import { readFile, readdir, realpath, stat } from 'node:fs/promises';
import { basename, dirname, extname, join, posix, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inside, parseHtml, textOf } from './html.mjs';

export const SKILL = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export const registry = JSON.parse(await readFile(join(SKILL, 'assets', 'modelos', 'modelos.json'), 'utf8'));
const brief = JSON.parse(await readFile(join(SKILL,'assets/estudio/brief.json'),'utf8'));
const SAMPLE_PHONE = registry.telefoneDeExemplo;

const SKIPPED = new Set(['node_modules', '.git', '.next', '.cache']);
const REMOTE = /^(?:https?:)?\/\//i;
const OTHER_SCHEME = /^(?!https?:)[a-z][a-z\d+.-]*:/i;
const FONT = /\.(?:woff2?|ttf|otf)$/i;
const SECRETS = [/\bsk-[\w-]{20,}/, /\bAKIA[\dA-Z]{16}\b/, /\bgh[pousr]_\w{30,}/, /-----BEGIN [A-Z ]*PRIVATE KEY-----/, /\bAIza[\w-]{35}\b/];
const PLACEHOLDER = /lorem ipsum|\{\{[^}]*\}\}|\[(?:seu|sua|nome|telefone|endere[cç]o|cidade|pre[cç]o)\b[^\]]*\]|\bTODO:|\bXX+[:/]XX+/i;
const EXAMPLE_ADDRESS = /(?:^|[/@.\s])example\.(?:com|org|net)\b/i;

/** Words of Brazil that stand out in Portugal. The script texts are read too: that is where they are forgotten. */
const BRAZILIAN = /(?<![\p{L}\d#.\-_])(?:celular(?:es)?|contatos?|telas?|cadastr\p{L}+|registr(?:o|os)|equipes?|aplicativos?|(?<!O |o )[Mm]eu nome é|não \p{L}+ mais|est(?:á|ão|ou|amos) \p{L}+ndo)(?![\p{L}\d\-_])/gu;

/** Tool folders such as .claude and .git live beside the site and are not part of it; `all` lists them too. */
export async function listFiles(folder, { all = false } = {}) {
  const root = await realpath(folder);
  const files = [];
  const escaping = [];
  const walk = async (path) => {
    for (const entry of await readdir(path, { withFileTypes: true })) {
      if (!all && (SKIPPED.has(entry.name) || (entry.isDirectory() && entry.name.startsWith('.') && entry.name !== '.well-known'))) continue;
      const full = join(path, entry.name);
      if (entry.isSymbolicLink()) {
        const target = await realpath(full).catch(() => null);
        if (!target || !(target + sep).startsWith(root + sep)) { escaping.push(relative(root, full)); continue; }
        if ((await stat(target)).isFile()) files.push(relative(root, full).split(sep).join('/'));
      } else if (entry.isDirectory()) await walk(full);
      else files.push(relative(root, full).split(sep).join('/'));
    }
  };
  await walk(root);
  return { root, files: files.sort(), escaping };
}

/* ---------- money and time written in the page against their data ---------- */
/** "R$ 1.234,50" is 123450; "R$ 48" is 4800. */
export function centsIn(text) {
  // Preserve espaços entre algarismos até poder validar cada grupo de milhar.
  const label = String(text).replace(/\s+/gu,' ').trim().replace(/−/g,'-').replace(/ *\/ *(?:un\.?|unidade|hora|kg)$/i,'');
  const match = label.match(/^([+-]?) *(R\$|US\$|BRL|EUR|USD|[$€£])? *([+-]?) *(\d(?:[\d., ]*\d)?) *(R\$|US\$|BRL|EUR|USD|[$€£])?$/i);
  if (!match) return null;
  const [,sign,prefix,innerSign,raw,suffix] = match;
  if ((sign && innerSign) || (prefix && suffix)) return null;
  const fraction = raw.match(/([.,])(\d{1,2})$/);
  const amount = fraction ? raw.slice(0,-fraction[0].length) : raw;
  if (!/^\d+$/.test(amount)) {
    if (!/^\d{1,3}([., ])\d{3}(?:\1\d{3})*$/.test(amount) || (fraction && amount.includes(fraction[1]))) return null;
  }
  const total = Number(amount.replace(/[., ]/g,'') + (fraction?.[2] ?? '').padEnd(2,'0'));
  return Number.isSafeInteger(total) ? (sign+innerSign === '-' ? -total : total) : null;
}
export function durationIn(text) {
  const match = String(text).trim().match(/^(?:(\d+)\s*min(?:utos?)?|(\d+)\s*h(?:\s*([0-5]?\d)(?:\s*min)?)?)$/i);
  return match ? Number(match[1] ?? 0) + Number(match[2] ?? 0)*60 + Number(match[3] ?? 0) : null;
}
const minutesOf = (text) => { const [h, m = '0'] = text.split(':'); return (Number(h) * 60 + Number(m)) % 1440; };
const timesIn = (text) => [...text.matchAll(/\b(\d{1,2})(?:h(\d{2})?|:(\d{2}))(?!\w)/g)].map(([, h, a, b]) => Number(h) > 24 || Number(a ?? b ?? 0) > 59 || (Number(h)===24 && Number(a ?? b ?? 0)!==0) ? NaN : (Number(h) * 60 + Number(a ?? b ?? 0)) % 1440);
const sameList = (a, b) => a.length === b.length && a.every((value, i) => value === b[i]);

function checkData(page, problems, notes) {
  const { elements } = page;
  const models=(elements.find(n=>n.tag==='html')?.attrs['data-modelo']??'').split(/\s+/);
  const booking=models.includes('cadeira');
  // A agenda e os horários de funcionamento usam índices semanais independentes.
  const calendars = new Map();
  const holidays = new Set();
  const below = (root, test) => elements.find((node) => node !== root && test(node) && inside(node, (parent) => parent === root));
  const codes = new Map();
  const byId = new Map(elements.filter(n=>n.attrs.id).map(n=>[n.attrs.id,n]));
  for (const n of elements) {
    const a=n.attrs;
    if (!Object.keys(a).some(k=>['data-preco-de','data-sessao-de','data-minimo','data-maximo','data-limite-visivel'].includes(k))) continue;
    const label=textOf(page,n);
    const key=a['data-preco-de'];
    if (key && centsIn(label) !== Number(byId.get(key)?.attrs['data-centavos']))
      problems.push('linha '+n.line+': preço sem JavaScript diverge de '+key);
    const hour=a['data-sessao-de'];
    if (hour && (!byId.has(hour) || label !== textOf(page,byId.get(hour))))
      problems.push('linha '+n.line+': sessão sem JavaScript diverge de '+hour);
    for(const [key,field,attr] of [['data-minimo','amount','min'],['data-maximo','amount','max'],['data-limite-visivel','seats','data-limit']])
      if (key in a && label!==byId.get(field)?.attrs[attr]) problems.push('linha '+n.line+': limite exibido diverge de '+attr);
  }
  const grid=byId.get('seats')?.attrs;
  if (grid && 'data-rows' in grid) {
    const rows=grid['data-rows'], cols=Number(grid['data-columns']), limit=Number(grid['data-limit']);
    if (!/^[A-Z]+$/.test(rows) || new Set(rows).size!==rows.length || !Number.isSafeInteger(cols) || cols<1 || !Number.isSafeInteger(limit) || limit<1 || limit>cols*rows.length)
      problems.push('mapa de lugares: fileiras, colunas ou limite inválidos');
    for(const {attrs,line} of elements.filter(n=>'data-busy' in n.attrs)) {
      const seats=attrs['data-busy'].trim().split(/\s+/).filter(Boolean);
      if (new Set(seats).size!==seats.length || seats.some(id=>!(/^[A-Z][1-9]\d*$/.test(id) && rows.includes(id[0]) && Number(id.slice(1))<=cols)))
        problems.push('linha '+line+': lugar ocupado inexistente ou duplicado');
    }
  }
  for (const node of elements) {
    const { attrs, line } = node;
    if ('data-answer' in attrs) {
      const count=elements.filter(el=>el.tag==='button' && inside(el,p=>p===node)).length;
      if (!/^\d+$/.test(attrs['data-answer']) || Number(attrs['data-answer'])>=count || count<2) problems.push('linha '+line+': alternativa correta inválida');
    }
    for (const chave of ['data-min','data-minutes','data-length']) if(chave in attrs && (!/^\d+$/.test(attrs[chave]) || Number(attrs[chave])<1)) problems.push('linha '+line+': valor inválido em '+chave);
    if (booking && attrs.id==='marcar') {
      // Os valores ausentes têm padrões no modelo. Valide o valor explícito antes da coerção.
      for (const [key,min] of [['data-grade',5],['data-antecedencia',0],['data-horizonte',0],['data-dias',1]]) {
        const value=attrs[key];
        if (value!==undefined && (!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value)) || Number(value)<min))
          problems.push('linha '+line+': configuração da agenda inválida em '+key);
      }
    }
    if (booking && node.tag==='tr' && inside(node,n=>n.tag==='table' && n.attrs.class?.split(/\s+/).includes('hours'))) {
      if (!('data-dia' in attrs) && 'data-turnos' in attrs) problems.push('linha '+line+': linha da agenda sem data-dia');
      if ('data-dia' in attrs && !('data-turnos' in attrs)) problems.push('linha '+line+': linha da agenda sem data-turnos');
    }
    if (booking && 'data-servico' in attrs) {
      const code=attrs['data-servico'].trim();
      if (!code || codes.has('data-servico='+code)) problems.push('linha '+line+': código de serviço vazio ou repetido');
      if (!('data-min' in attrs)) problems.push('linha '+line+': serviço sem data-min');
      if (!('data-centavos' in attrs)) problems.push('linha '+line+': serviço sem data-centavos');
      if (!below(node,child=>'data-preco' in child.attrs)) problems.push('linha '+line+': serviço sem preço visível');
      const name=below(node,child=>'data-nome' in child.attrs);
      if (!name || !textOf(page,name)) problems.push('linha '+line+': serviço sem nome');
    }
    if ('data-min' in attrs) {
      const label = below(node, child => 'data-duracao' in child.attrs);
      if ((label || 'data-servico' in attrs) && (!label || durationIn(textOf(page,label)) !== Number(attrs['data-min'])))
        problems.push('linha '+line+': duração escrita diverge de data-min');
    }
    // Reconheça também os nomes usados na segunda edição ao auditar sites existentes.
    if ('data-price-cents' in attrs || 'data-cents' in attrs) {
      const expected=attrs['data-price-cents'] ?? attrs['data-cents'];
      const amount=below(node, child=>'data-amount' in child.attrs);
      if(!/^\d+$/.test(expected) || amount && centsIn(textOf(page,amount))!==Number(expected))
        problems.push('linha '+line+': preço escrito diverge dos centavos (V2)');
    }
    if ('data-length' in attrs && Number(attrs['data-minutes'])>0) {
      const label=below(node,child=>child.tag==='small');
      if(label){
        const m=textOf(page,label).match(/([\d.,]+)\s*km.*?(\d+)\s*min/);
        if(!m || Math.round(Number(m[1].replace(',','.'))*10)!==Number(attrs['data-length']) || Number(m[2])!==Number(attrs['data-minutes']))
          problems.push('linha '+line+': distância ou tempo divergente');
      }
    }
    if ('data-price' in attrs) problems.push(`linha ${line}: data-price é do modelo antigo; troque por data-centavos (R$ 48,00 vira 4800)`);
    for (const name of ['data-centavos', 'data-extra', 'data-entrega', 'data-limite']) {
      if (name in attrs && (attrs[name] !== '' || name === 'data-centavos') && (!/^\d+$/.test(attrs[name]) || !Number.isSafeInteger(Number(attrs[name])))) problems.push(`linha ${line}: ${name}="${attrs[name]}" precisa ser um número inteiro de centavos`);
    }
    if ('data-centavos' in attrs && /^\d+$/.test(attrs['data-centavos'])) {
      const scope = node.tag === 'input' && node.parent?.tag==='label' ? node.parent : node;
      const price = below(scope, (child) => 'data-preco' in child.attrs);
      const written = price ? centsIn(textOf(page, price)) : null;
      if (price && written !== Number(attrs['data-centavos'])) {
        problems.push({ causa: `linha ${line}: o preço escrito não bate com data-centavos`, esperado: `${attrs['data-centavos']} centavos`, observado: `${written} centavos` });
      }
    }
    if ('data-excecao' in attrs) {
      const date=attrs['data-excecao'];
      // O ano 2000 aceita 29 de fevereiro para uma exceção anual recorrente.
      const iso=date.length===5 ? '2000-'+date : date;
      const parsed=new Date(iso+'T00:00:00Z');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0,10)!==iso)
        problems.push('linha '+line+': data de exceção inválida');
      if (holidays.has(date)) problems.push('linha '+line+': exceção repetida');
      holidays.add(date);
    }
    if ('data-turnos' in attrs || 'data-periods' in attrs) {
      const periodos = attrs['data-turnos'] ?? attrs['data-periods'].replaceAll(',', ' ');
      const antes = problems.length;
      const parsed = [];
      for (const periodo of periodos.split(/\s+/).filter(Boolean)) {
        const [de, ate] = periodo.split('-');
        if (!/^(?:[01]?\d|2[0-3]):[0-5]\d-(?:(?:[01]?\d|2[0-3]):[0-5]\d|24:00)$/.test(periodo) || (minutesOf(de) === minutesOf(ate) && ate !== '24:00'))
          problems.push('linha '+line+': intervalo de atendimento inválido');
        else {
          const start = minutesOf(de), end = minutesOf(ate);
          const finish = end > start ? end : end + 1440;
          if (parsed.some(([a,b]) => a < finish && start < b))
            problems.push('linha '+line+': turnos sobrepostos');
          parsed.push([start, finish]);
        }
      }
      const days = attrs['data-dia'] ?? attrs['data-dias'];
      if (days !== undefined) {
        const single='data-dia' in attrs;
        const key=single?'data-dia':'data-dias';
        if (!calendars.has(key)) calendars.set(key,{assigned:new Set(),week:[]});
        const {assigned,week}=calendars.get(key);
        // O código do site usa Map.set por dia. Uma linha repetida substitui a anterior,
        // inclusive se os intervalos forem disjuntos ou a segunda linha vier fechada.
        if (!(single ? /^[0-6]$/ : /^[0-6](?: [0-6])*$/).test(days))
          problems.push('linha '+line+': dia da semana inválido');
        else for (const day of days.split(' ')) {
          if (assigned.has(day)) {
            problems.push('linha '+line+': dia da semana repetido');
            continue;
          }
          assigned.add(day);
          const offset = Number(day)*1440;
          for (const [a,b] of parsed) {
            const start = offset+a, end = offset+b;
            // Também há conflito entre dias diferentes da mesma linha agrupada.
            if (week.some(([x,y,d]) => d!==day && [-10080,0,10080].some(k=>x+k<end && start<y+k)))
              problems.push('linha '+line+': turnos sobrepostos na semana');
            week.push([start,end,day]);
          }
        }
      }
      const expected = periodos.split(/[\s-]+/).filter(Boolean).map(minutesOf);
      const written = timesIn(textOf(page, node));
      if (antes === problems.length && !sameList(expected, written) && (written.length || expected.length)) problems.push({ causa: `linha ${line}: o horário escrito não bate com data-turnos`, esperado: periodos || 'fechado', observado: textOf(page, node) });
    }
    if (models.includes('programa') && 'data-sessao' in attrs && (!('data-inicio' in attrs) || !('data-fim' in attrs)))
      problems.push('linha '+line+': horário de sessão incompleto');
    if ('data-inicio' in attrs && 'data-fim' in attrs) {
      const times = [attrs['data-inicio'], attrs['data-fim']];
      if (times.some(v => !/^(?:[01]?\d|2[0-3]):[0-5]\d$/.test(v)) || minutesOf(times[0]) === minutesOf(times[1])) problems.push('linha '+line+': horário de sessão inválido');
      const hour = below(node, (child) => 'data-hora' in child.attrs);
      if (hour && !sameList([attrs['data-inicio'], attrs['data-fim']].map(minutesOf), timesIn(textOf(page, hour)))) problems.push({ causa: `linha ${line}: o horário escrito não bate com data-inicio e data-fim`, esperado: `${attrs['data-inicio']} a ${attrs['data-fim']}`, observado: textOf(page, hour) });
    }
    for (const name of ['data-item', 'data-servico', 'data-projeto', 'data-sessao', 'data-pedido', 'data-passo']) {
      if (!(name in attrs) || (name === 'data-passo' && !('data-proximo' in attrs || node.tag === 'li'))) continue;
      const key = name+'='+attrs[name].trim();
      if (codes.has(key)) notes.push(`${key} aparece nas linhas ${codes.get(key)} e ${line}: use um código para cada um`);
      else codes.set(key, line);
    }
  }
}

/* ---------- WhatsApp ---------- */
export function readWhatsapp(href) {
  let url;
  try { url = new URL(href); } catch { return null; }
  const host = url.hostname.replace(/^www\./, '');
  if (!['wa.me', 'api.whatsapp.com', 'web.whatsapp.com'].includes(host) && url.protocol !== 'whatsapp:') return null;
  const phone = host === 'wa.me' ? url.pathname.slice(1) : url.searchParams.get('phone') ?? '';
  return { phone, message: url.searchParams.get('text') ?? '' };
}
export function whatsappProblem(href, declared) {
  const link = readWhatsapp(href);
  if (!link) return null;
  if (!/^[1-9]\d{7,14}$/.test(link.phone)) return `link de WhatsApp sem número válido (só dígitos, com o país): "${link.phone || 'vazio'}"`;
  if (declared && link.phone !== declared) return 'link de WhatsApp com número diferente de data-whatsapp: rode scripts/contato.mjs';
  if (/%[\dA-F]{2}/i.test(link.message)) return 'mensagem do WhatsApp codificada duas vezes';
  if (/undefined|NaN|\[object/.test(link.message)) return 'mensagem do WhatsApp com valor quebrado';
  return null;
}

/* ---------- sample content ---------- */
const BRAND_TAGS = new Set(['text', 'tspan', 'title', 'desc', 'footer']);
const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const wordIn = (word, text) => new RegExp(`(?<![\\p{L}\\d])${escape(word)}(?![\\p{L}\\d])`, 'u').test(text);
const squeeze = (text) => text.replace(/[\u00a0\u202f\s]+/g, ' ').trim();

/** Everything a visitor, a search engine or a screen reader can receive, with where it came from. */
function wordsOf(page) {
  const found = [];
  for (const { text, parent } of page.texts) {
    const slot = inside(parent, (node) => 'data-marca' in node.attrs || 'data-rotulo-marca' in node.attrs || BRAND_TAGS.has(node.tag));
    found.push({ text: squeeze(text), where: parent ? `<${parent.tag}>` : 'texto', brandSlot: Boolean(slot) });
  }
  for (const { tag, attrs, line } of page.elements) {
    for (const name of ['aria-label', 'alt', 'title', 'placeholder', 'content', 'data-mensagem', 'data-alt', 'value']) {
      if (attrs[name]) found.push({ text: squeeze(attrs[name]), where: `${name} na linha ${line}`, brandSlot: tag === 'meta' || name === 'aria-label' || name === 'alt' });
    }
    if (attrs.href && readWhatsapp(attrs.href)) found.push({ text: squeeze(readWhatsapp(attrs.href).message), where: `mensagem do link na linha ${line}`, brandSlot: true });
  }
  return found;
}

const sampleTexts = new Map();
async function textsOfSample(name) {
  if (!sampleTexts.has(name)) {
    const page = parseHtml(await readFile(join(SKILL, 'assets', 'modelos', name, 'index.html'), 'utf8'));
    sampleTexts.set(name, new Set(page.texts.filter(({ parent }) => !inside(parent, (node) => ['script', 'style', 'svg', 'nav', 'legend', 'label', 'button'].includes(node.tag))).map(({ text }) => squeeze(text)).filter((text) => text.split(' ').length >= 5)));
  }
  return sampleTexts.get(name);
}

/* ---------- the check ---------- */
const NOTES = /\.(?:md|log|skill)$|(?:^|\/)(?:relat[oó]rio-sixm|evid[eê]ncias-sixm|site-check)\b/i;
const PROTOCOL = /DeepWork \d|@lksaura|"estado_teste"/;
/** Research, reports and test records stay with whoever builds the site, never with its visitors. */
export async function workNotes(root, files) {
  const found = files.filter((file) => NOTES.test(file));
  for (const file of files.filter((name) => /\.(?:html?|js|mjs|css|json|txt|svg)$/i.test(name) && !found.includes(name))) {
    const match = (await readFile(join(root, file), 'utf8')).match(PROTOCOL);
    if (match) found.push(`${file} traz "${match[0]}"`);
  }
  return found;
}

export async function readSite(folder) {
  const listing = await listFiles(folder);
  const pages = new Map();
  for (const file of listing.files.filter((name) => /\.html?$/i.test(name))) {
    const source = await readFile(join(listing.root, file), 'utf8');
    pages.set(file, { file, source, ...parseHtml(source) });
  }
  const main = pages.get('index.html') ?? null;
  const html = main?.elements.find(({ tag }) => tag === 'html');
  return { ...listing, pages, main, models: (html?.attrs['data-modelo'] ?? '').split(/\s+/).filter(Boolean), phone: (html?.attrs['data-whatsapp'] ?? '').replace(/\D/g, ''), declaresPhone: 'data-whatsapp' in (html?.attrs ?? {}) };
}

export async function checkStatic(site, report, { final = false } = {}) {
  const { root, files, pages, main, models, phone, declaresPhone } = site;
  const known = new Set(files);
  const ownModel = models.length > 0;

  if (!main) {
    report.fail('página inicial', 'não há index.html na raiz da pasta');
    return;
  }
  report.list('arquivos dentro da pasta do site', site.escaping.map((name) => `${name} aponta para fora da pasta`));
  report.list('sintaxe JavaScript', await verificarScripts(site));
  const unknown = models.filter((name) => !Object.hasOwn(registry.modelos, name));
  report.list('identificador do modelo', unknown.map((name) => `data-modelo="${name}" não existe em modelos.json`));

  /* links, files, anchors */
  const broken = [];
  const remote = [];
  const notes = [];
  const idsOf = new Map([...pages].map(([file, page]) => [file, new Set(page.elements.flatMap(({ attrs }) => [attrs.id, attrs.name].filter(Boolean)))]));
  const locate = (from, address) => {
    const clean = address.split(/[?#]/)[0];
    let path;
    try { path = decodeURIComponent(clean); } catch { return { error: 'endereço mal escrito' }; }
    const target = path === '' ? from : path.startsWith('/') ? path.slice(1) : posix.normalize(posix.join(posix.dirname(from), path));
    if (target.startsWith('..')) return { error: 'sai da pasta do site' };
    const file = target === '' || target === '.' || target.endsWith('/') ? posix.join(target === '.' ? '' : target, 'index.html') : target;
    if (known.has(file)) return { file };
    if (known.has(posix.join(file, 'index.html'))) return { file: posix.join(file, 'index.html') };
    return { error: 'arquivo não encontrado' };
  };
  const follow = (from, address, where, { script = false } = {}) => {
    if (!address || address.startsWith('data:') || address.startsWith('blob:')) return;
    if (REMOTE.test(address)) { try { new URL(address,'https://x'); } catch { broken.push(from+': URL inválida'); return; } if (script) remote.push(`${from}: ${where} usa ${new URL(address, 'https://x').hostname}`); return; }
    if (OTHER_SCHEME.test(address)) return;
    if (address.startsWith('/')) notes.push(`${from}: ${where} usa o caminho "${address}", que não abre com dois cliques`);
    const { file, error } = locate(from, address);
    if (error) { broken.push(`${from}: ${where} aponta para "${address}" (${error})`); return; }
    const fragment = address.includes('#') ? address.split('#')[1] : '';
    if (fragment && fragment !== 'top' && idsOf.has(file) && !fragment.startsWith(':~:')) {
      let id = fragment;
      try { id = decodeURIComponent(fragment); } catch { /* compared as written */ }
      if (!idsOf.get(file).has(id)) broken.push(`${from}: ${where} aponta para "#${id}", que não existe`);
    }
  };
  const styleRefs = (from, css, where) => {
    const text = css.replace(/\/\*[\s\S]*?\*\//g, '');
    for (const [, quoted, bare] of text.matchAll(/url\(\s*(?:["']([^"']*)["']|([^)"'\s]+))\s*\)/g)) {
      const address = quoted ?? bare;
      if (!address.startsWith('#')) follow(from, address, where, { script: true });
      else if (idsOf.has(from) && !idsOf.get(from).has(address.slice(1))) broken.push(`${from}: ${where} usa ${address}, que não existe`);
    }
    for (const [, address] of text.matchAll(/@import\s+["']([^"']+)["']/g)) follow(from, address, where, { script: true });
  };
  const scriptRefs = (from, code, where) => {
    for (const [, address] of code.matchAll(/(?:^|[;\s])(?:import|export)\s[^;'"]*?from\s*["'](\.{0,2}\/[^"']+)["']/g)) follow(from, address, where);
    for (const [, address] of code.matchAll(/\bimport\(\s*["']([^"']+)["']\s*\)/g)) follow(from, address, where);
  };

  const repeated = [];
  const loose = [];
  const names = [];
  const meta = [];
  const metaNotes = [];
  const dataProblems = [];
  const phones = [];
  for (const [file, page] of pages) {
    const { elements } = page;
    const ids = idsOf.get(file);
    const seen = new Map();
    for (const { attrs, line } of elements) {
      if (!attrs.id) continue;
      if (seen.has(attrs.id)) repeated.push(`${file}: id="${attrs.id}" nas linhas ${seen.get(attrs.id)} e ${line}`);
      else seen.set(attrs.id, line);
    }
    for (const node of elements) {
      const { tag, attrs, line } = node;
      const where = `<${tag}> na linha ${line}`;
      if (tag === 'a' || tag === 'area') {
        if ('href' in attrs && ['', '#'].includes(attrs.href.trim())) broken.push(file+': '+where+' sem destino');
        if ('href' in attrs) follow(file, attrs.href, where);
        const problem = attrs.href ? whatsappProblem(attrs.href, ownModel ? phone : '') : null;
        if (problem) phones.push(`${file}, linha ${line}: ${problem}`);
      } else if (tag === 'link') {
        const rel = attrs.rel ?? '';
        if (/stylesheet|icon|preload|modulepreload|manifest/.test(rel)) follow(file, attrs.href, where, { script: true });
      } else {
        for (const name of ['src', 'poster', 'data-foto', 'data-src']) if (attrs[name]) follow(file, attrs[name], where, { script: true });
        if (attrs.srcset && !attrs.srcset.includes('data:')) for (const part of attrs.srcset.split(',')) follow(file, part.trim().split(/\s+/)[0], where,{script:true});
        for (const name of ['href', 'xlink:href']) if (tag !== 'base' && attrs[name]) follow(file, attrs[name], where,{script:true});
      }
      for (const name of ['aria-labelledby', 'aria-describedby', 'aria-controls', 'for', 'list']) {
        for (const id of (attrs[name] ?? '').split(/\s+/).filter(Boolean)) if (!ids.has(id)) loose.push(`${file}: ${name}="${id}" em ${where} não encontra o elemento`);
      }
      if (tag === 'img' && !('alt' in attrs)) names.push(`${file}: imagem sem alt na linha ${line}`);
      if (attrs.style) styleRefs(file, attrs.style, where);
      if (tag === 'style') styleRefs(file, node.raw, 'estilo');
      if (tag === 'script' && node.raw && !/json/.test(attrs.type ?? '')) scriptRefs(file, node.raw, 'script');
    }

    /* metadata */
    const html = elements.find(({ tag }) => tag === 'html');
    const metaOf = (key) => elements.find(({ tag, attrs }) => tag === 'meta' && (attrs.name === key || attrs.property === key))?.attrs.content?.trim();
    try { if (!html?.attrs.lang) throw new Error(); Intl.getCanonicalLocales(html.attrs.lang); } catch { meta.push(`${file}: falta um lang válido no <html>`); }
    if (html?.attrs['data-moeda'] && !/^[A-Z]{3}$/.test(html.attrs['data-moeda'])) meta.push(`${file}: data-moeda="${html.attrs['data-moeda']}" não é um código de moeda`);
    const title = elements.find(({ tag, parent }) => tag === 'title' && !inside(parent, (node) => node.tag === 'svg'));
    if (!title?.raw.trim()) meta.push(`${file}: falta o <title>`);
    if (!metaOf('description')) meta.push(`${file}: falta a descrição (meta description)`);
    if (html?.attrs['data-whatsapp'] && !/^[1-9]\d{7,14}$/.test(html.attrs['data-whatsapp'])) phones.push(file+': data-whatsapp inválido');
    if (html?.attrs['data-fuso']) try { new Intl.DateTimeFormat('pt', { timeZone: html.attrs['data-fuso'] }); } catch { meta.push(file+': fuso inválido'); }
    const viewport = metaOf('viewport')?.toLowerCase();
    if (!viewport) meta.push(`${file}: falta a meta viewport`);
    else if (/user-scalable\s*=\s*(?:no|0)|maximum-scale\s*=\s*1(?:\.0*)?\b/.test(viewport)) meta.push(`${file}: a meta viewport impede ampliar a página`);
    const headings = elements.filter(({ tag }) => tag === 'h1').length;
    if (headings !== 1) meta.push({ causa: `${file}: a página precisa de um título principal`, esperado: 'um <h1>', observado: String(headings) });
    const icon = elements.find(({ tag, attrs }) => tag === 'link' && /\bicon\b/.test(attrs.rel ?? ''));
    if (!icon || !icon.attrs.href?.trim()) meta.push(`${file}: sem ícone; use o símbolo da marca`);
    else if (/^data:,?$/.test(icon.attrs.href ?? '')) meta.push(`${file}: ícone vazio (data:,); use o símbolo da marca`);
    if (!metaOf('og:title')) metaNotes.push(`${file}: sem og:title, o link compartilhado sai pobre`);
    if (!metaOf('og:description')) metaNotes.push(`${file}: falta og:description`);
    const image = metaOf('og:image');
    if (final && !image) metaNotes.push(`${file}: sem imagem de compartilhamento (og:image); precisa do endereço completo do site publicado`);
    if (final && image && !/^https:\/\//.test(image)) metaNotes.push(`${file}: og:image precisa do endereço completo, com https`);
    checkData(page, dataProblems, notes);
  }
  for (const file of files) {
    if (/\.css$/i.test(file)) styleRefs(file, await readFile(join(root, file), 'utf8'), 'estilo');
    if (/\.m?js$/i.test(file)) scriptRefs(file, await readFile(join(root, file), 'utf8'), 'script');
  }
  report.list('ligações e arquivos locais', [...new Set(broken)]);
  report.list('ids sem repetição', repeated);
  report.list('referências de acessibilidade e rótulos', loose);
  report.list('texto alternativo das imagens', names);
  report.list('título, descrição, idioma e zoom', meta);
  report.list('dados e textos iguais', dataProblems);
  report.list('links de WhatsApp', phones);
  if (ownModel) report.list('registros de trabalho fora do site', await workNotes(root, files));
  if (ownModel) report.list('abre sem internet', [...new Set(remote)]);
  else for (const note of new Set(remote)) report.manual('abre sem internet', note);
  for (const note of new Set([...notes, ...metaNotes])) report.manual('revisão dos arquivos', note);

  /* fonts travel with their licences */
  const folders = new Set(files.filter((file) => FONT.test(file)).map((file) => posix.dirname(file)));
  const unlicensed = [...folders].filter((folder) => !files.some((file) => /licen[cs]e|licen[cç]a|\bOFL\b/i.test(basename(file)) && [folder, posix.dirname(folder)].includes(posix.dirname(file))));
  if (ownModel) report.list('licença das fontes', unlicensed.map((folder) => `${folder}: fontes sem o arquivo de licença ao lado`));
  else for (const folder of unlicensed) report.manual('licença das fontes', `${folder}: confirme a licença das fontes`);

  /* leftovers */
  const texts = [];
  const sources = [];
  for (const page of pages.values()) {
    texts.push(...wordsOf(page).map((item) => ({ ...item, file: page.file })));
    sources.push({ file: page.file, source: page.source });
    for (const { tag, raw } of page.elements) if (tag === 'script') for (const [, a, b, c] of raw.matchAll(/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)) texts.push({ text: squeeze(a ?? b ?? c ?? ''), where: 'texto dentro do script', brandSlot: false, file: page.file });
  }
  for (const file of files.filter((name) => ['.js', '.mjs', '.svg', '.json', '.webmanifest', '.css', '.txt'].includes(extname(name).toLowerCase()) && !/licen[cs]e/i.test(name))) {
    const source = await readFile(join(root, file), 'utf8');
    sources.push({ file, source });
    if (/\.svg$/i.test(file)) texts.push(...wordsOf(parseHtml(source)).map((item) => ({ ...item, file })));
    else texts.push({ text: squeeze(source), where: 'arquivo', brandSlot: false, file, whole: true });
  }
  report.list('nenhum segredo no site', sources.filter(({ source }) => SECRETS.some((pattern) => pattern.test(source))).map(({ file }) => `${file} tem algo com cara de chave ou senha; remova antes de publicar`));

  if (/^pt-PT$/i.test(main.elements.find(({ tag }) => tag === 'html')?.attrs.lang ?? '')) {
    const read = texts.filter(({ where, whole }) => !whole && where !== 'texto dentro do script').map(({ file, text, where }) => ({ place: `${file}, ${where}`, text }));
    // Whole lines, because a sentence inside ${} of another sentence has no quotes of its own to find it by.
    for (const { file, elements } of pages.values()) for (const { tag, raw } of elements) if (tag === 'script') read.push(...raw.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').filter((line) => !/^\s*\/\//.test(line)).map((text) => ({ place: `${file}, no script`, text: squeeze(text) })));
    const found = read.flatMap(({ place, text }) => [...text.matchAll(BRAZILIAN)].map(({ 0: word, index }) => `${place}: "${word}" em "${text.slice(Math.max(0, index - 20), index + 50)}"`));
    if (found.length) report.manual('português de Portugal', `${found.length} texto(s) com palavra do Brasil: ${[...new Set(found)].slice(0, 5).join('; ')}`);
    else report.pass('português de Portugal', { observado: 'nenhuma das palavras do Brasil da lista' });
  }

  const declared = squeeze((() => {
    const brand = main.elements.find(({ attrs }) => 'data-marca' in attrs);
    if (brand) return textOf(main, brand);
    return main.elements.find(({ tag }) => tag === 'title')?.raw.split(/[|–,]/)[0] ?? '';
  })());
  const leftovers = [];
  for (const phrase of [brief.titulo,brief.marca,brief.descricao]) {
    const found=texts.find(t=>wordIn(phrase,t.text));
    if(found) leftovers.push(found.file+': resta conteúdo do briefing autoral de exemplo');
  }
  const doubts = [];
  const marked = [...pages.values()].filter(({ elements }) => elements.some(({ tag, attrs }) => 'data-demo' in attrs || 'data-fixture' in attrs));
  for (const { file } of marked) leftovers.push(`${file}: data-demo ou data-fixture ainda marca a página como exemplo`);
  for (const { file, source } of sources) {
    if (source.includes(SAMPLE_PHONE)) leftovers.push(`${file}: telefone de exemplo`);
    if (EXAMPLE_ADDRESS.test(source)) leftovers.push(`${file}: endereço example.com`);
  }
  for (const { file, text, where, whole } of texts) if (!whole && PLACEHOLDER.test(text)) leftovers.push(`${file}: texto provisório em ${where}: "${text.slice(0, 60)}"`);
  for (const [name, model] of Object.entries(registry.modelos)) {
    for (const phrase of model.exemplo) {
      if (declared.includes(phrase)) { doubts.push(`o site se chama mesmo "${phrase}"? É do exemplo ${name}`); continue; }
      const hit = texts.find(({ text }) => wordIn(phrase, text));
      if (hit) leftovers.push(`${hit.file}: "${phrase}", do exemplo ${name}, em ${hit.where}`);
    }
    if (!models.includes(name) && !marked.length) continue;
    // One common word can be a real name: it only fails where a brand is written and the site has another one.
    if (!model.exemplo.includes(model.marca)) {
      const hits = texts.filter(({ text, whole }) => !whole && wordIn(model.marca, text));
      if (wordIn(model.marca, declared)) doubts.push(`o site se chama mesmo "${model.marca}"? É o nome do exemplo ${name}`);
      else {
        for (const { file, where } of hits.filter(({ brandSlot }) => brandSlot)) leftovers.push(`${file}: marca de exemplo "${model.marca}" em ${where}`);
        const others = hits.filter(({ brandSlot }) => !brandSlot);
        if (others.length) doubts.push(`"${model.marca}" aparece ${others.length} vez(es) no texto: confirme que não é resto do exemplo ${name}`);
      }
    }
  }
  if (final) {
    report.list('sem restos do exemplo', [...new Set(leftovers)]);
    for (const doubt of doubts) report.manual('sem restos do exemplo', doubt);
    const same = [];
    for (const name of models.filter((model) => registry.modelos[model])) {
      const sample = await textsOfSample(name);
      same.push(...texts.filter(({ text }) => sample.has(text)).map(({ text }) => text));
    }
    if (same.length) report.manual('frases iguais às do modelo', `${new Set(same).size} frase(s) vieram do modelo. Confirme que valem para este negócio: ${[...new Set(same)].slice(0, 4).map((text) => `"${text.slice(0, 70)}"`).join(' ')}`);
    if (declaresPhone && !phone && !main.elements.some(({ tag, attrs }) => tag === 'a' && /^(?:tel|mailto):|^https?:/.test(attrs.href ?? ''))) report.manual('contato', 'o site ainda não tem telefone, e-mail nem outro contato');
  } else if (leftovers.length) report.skip('sem restos do exemplo', `modo de exemplo: ${new Set(leftovers).size} item(ns) seriam recusados com --final`);
}

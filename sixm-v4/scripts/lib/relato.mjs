/**
 * Resultado de cada conferência, sempre com os mesmos campos, em texto e em JSON.
 *
 * Estados: aprovado; reprovado (defeito do site); bloqueado (faltou ferramenta no ambiente);
 * dispensado (recurso opcional que o site não usa, com o motivo); pendente (precisa de olho humano).
 * Pendente nunca conta como aprovado.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

export const STATES = ['aprovado', 'reprovado', 'bloqueado', 'dispensado', 'pendente'];
export const EXIT = { ok: 0, product: 1, blocked: 2, usage: 64 };
const LONGEST_VALUE = 220;

/** Reports travel further than the site: phones are masked and long messages are cut. */
export function clean(value) {
  if (value === undefined || value === null) return null;
  const text = typeof value === 'string' ? value : JSON.stringify(value);
  const masked = text.replace(/(?<![\d#.])\d{10,15}(?!\d)/g, (digits) => `${digits.slice(0, 2)}${'•'.repeat(digits.length - 4)}${digits.slice(-2)}`);
  return masked.length > LONGEST_VALUE ? `${masked.slice(0, LONGEST_VALUE)}…` : masked;
}

export function createReport({ modelo, modo }) {
  const results = [];
  const add = ({ cenario, viewport = null, estado, causa = null, esperado, observado, evidencia = null }) => {
    if (!STATES.includes(estado)) throw new Error(`estado desconhecido: ${estado}`);
    results.push({ modelo, modo, cenario, viewport, estado, causa: clean(causa), esperado: clean(esperado), observado: clean(observado), evidencia });
  };
  const has = (estado) => results.some((result) => result.estado === estado);
  return {
    results,
    add,
    pass: (cenario, extra = {}) => add({ ...extra, cenario, estado: 'aprovado' }),
    fail: (cenario, causa, extra = {}) => add({ ...extra, cenario, causa, estado: 'reprovado' }),
    skip: (cenario, causa, extra = {}) => add({ ...extra, cenario, causa, estado: 'dispensado' }),
    manual: (cenario, causa, extra = {}) => add({ ...extra, cenario, causa, estado: 'pendente' }),
    blocked: (cenario, causa, extra = {}) => add({ ...extra, cenario, causa, estado: 'bloqueado' }),
    /** One line per check: passes when the list of problems is empty. */
    list(cenario, problems, extra = {}) {
      if (!problems.length) return add({ ...extra, cenario, estado: 'aprovado' });
      for (const problem of problems) add({ ...extra, cenario, estado: 'reprovado', ...(typeof problem === 'string' ? { causa: problem } : problem) });
      return undefined;
    },
    exitCode: () => (has('reprovado') ? EXIT.product : has('bloqueado') ? EXIT.blocked : EXIT.ok),
  };
}

const count = (results, estado) => results.filter((result) => result.estado === estado).length;
export const totals = (results) => Object.fromEntries(STATES.map((estado) => [estado, count(results, estado)]));

export function asText(results, { verbose = false } = {}) {
  const lines = [];
  const show = verbose ? STATES : ['reprovado', 'bloqueado', 'pendente'];
  for (const estado of show) {
    const seen = new Map();
    for (const result of results.filter((item) => item.estado === estado)) {
      const detail = [
        result.causa,
        result.esperado !== null ? `esperado: ${result.esperado}` : null,
        result.observado !== null ? `observado: ${result.observado}` : null,
        result.evidencia ? `ver ${result.evidencia}` : null,
      ].filter(Boolean).join('; ');
      const key = `${result.cenario}${detail ? `: ${detail}` : ''}`;
      seen.set(key, [...(seen.get(key) ?? []), result.viewport].filter(Boolean));
    }
    for (const [text, views] of seen) lines.push(`${estado.toUpperCase().padEnd(10)} ${views.length ? `[${[...new Set(views)].join(', ')}] ` : ''}${text}`);
  }
  const sum = totals(results);
  lines.push(STATES.filter((estado) => sum[estado]).map((estado) => `${sum[estado]} ${estado}${sum[estado] > 1 ? 's' : ''}`).join(', '));
  return lines.join('\n');
}

export async function writeJson(file, results, extra = {}) {
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, `${JSON.stringify({ ...extra, totais: totals(results), resultados: results }, null, 2)}\n`);
}

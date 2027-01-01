/**
 * Registro de um ensaio do DeepWork. O registro nasce como "nao_executado" e só muda depois da evidência.
 *
 * { caso, modo, acesso, entrada, esperado_*, observado_*, estado_teste, evidencias, limite, ensaio?, avaliador? }
 *   esperado_centavos / observado_centavos, ou qualquer outro par esperado_x / observado_x
 *   ensaio: execucao, simulacao ou leitura
 *   avaliador: independente (outra pessoa ou equipe), sessao_separada (sessão nova, sem a opinião do autor) ou autoavaliacao
 *   evidencias: arquivos dentro da pasta dos registros, com "arquivo#trecho" se for preciso apontar um texto
 */
import { readFile, realpath } from 'node:fs/promises';
import { isAbsolute, join, sep } from 'node:path';

const LISTS = {
  modo: ['direto', 'rapido', 'padrao', 'profundo'],
  acesso: ['local', 'externo', 'misto'],
  estado_teste: ['nao_executado', 'passou', 'falhou', 'bloqueado'],
};
const OPTIONAL = { ensaio: ['execucao', 'simulacao', 'leitura'], avaliador: ['independente', 'sessao_separada', 'autoavaliacao'] };
const TEXTS = ['caso', 'entrada', 'limite'];
const filled = (value) => typeof value === 'string' && value.trim() !== '';

async function missing(folder, evidence) {
  if (!filled(evidence)) return 'evidência vazia';
  const [file, passage] = evidence.split(/#(.*)/s);
  if (isAbsolute(file) || file.split(/[\\/]/).includes('..')) return `evidência fora da pasta: ${file}`;
  try {
    const root = await realpath(folder);
    const real = await realpath(join(root, file));
    if (!real.startsWith(root + sep)) return `evidência fora da pasta: ${file}`;
    const content = await readFile(real);
    if (!content.length) return `evidência sem conteúdo: ${file}`;
    if (passage && !content.toString('utf8').includes(passage)) return `o trecho "${passage}" não está em ${file}`;
  } catch {
    return `evidência não encontrada: ${file}`;
  }
  return null;
}

/** Problems of one record; an empty list means that it can be trusted as a record, not that the case passed. */
export async function checkRecord(record, folder) {
  if (!record || typeof record !== 'object' || Array.isArray(record)) return ['o registro não é um objeto'];
  const problems = [];
  for (const name of TEXTS) if (!filled(record[name])) problems.push(`falta ${name}`);
  for (const [name, values] of Object.entries(LISTS)) if (!values.includes(record[name])) problems.push(`${name} precisa ser ${values.join(', ')}`);
  for (const [name, values] of Object.entries(OPTIONAL)) if (record[name] !== undefined && !values.includes(record[name])) problems.push(`${name} precisa ser ${values.join(', ')}`);
  const evidence = Array.isArray(record.evidencias) ? record.evidencias : null;
  if (!evidence) problems.push('evidencias precisa ser uma lista');
  const pairs = Object.keys(record).filter((name) => name.startsWith('esperado_')).map((name) => ({ wanted: name, seen: name.replace('esperado_', 'observado_') }));
  for (const { seen } of pairs) if (!(seen in record)) problems.push(`falta ${seen}`);

  if (record.estado_teste === 'nao_executado') {
    for (const { seen } of pairs) if (record[seen] !== null && record[seen] !== undefined) problems.push(`${seen} preenchido num teste que não rodou`);
  }
  if (record.estado_teste === 'passou') {
    if (!evidence?.length) problems.push('aprovado sem evidência');
    for (const { wanted, seen } of pairs) {
      if (record[seen] === null || record[seen] === undefined) problems.push(`aprovado sem ${seen}`);
      else if (JSON.stringify(record[seen]) !== JSON.stringify(record[wanted])) problems.push(`aprovado com ${seen} diferente do esperado: ${JSON.stringify(record[seen])}`);
    }
    if (record.ensaio !== 'execucao') problems.push('aprovado sem ensaio "execucao": leitura e simulação não aprovam comportamento');
    if (!record.avaliador) problems.push('aprovado sem dizer quem avaliou');
  }
  for (const item of evidence ?? []) {
    const problem = await missing(folder, item);
    if (problem) problems.push(problem);
  }
  return problems;
}

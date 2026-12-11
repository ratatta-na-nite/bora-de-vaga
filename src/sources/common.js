export const pageSize = 50;

export function fold(value) {
  return String(value ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
}

const states = new Map(
  'AC:Acre;AL:Alagoas;AP:Amapá;AM:Amazonas;BA:Bahia;CE:Ceará;DF:Distrito Federal;ES:Espírito Santo;GO:Goiás;MA:Maranhão;MT:Mato Grosso;MS:Mato Grosso do Sul;MG:Minas Gerais;PA:Pará;PB:Paraíba;PR:Paraná;PE:Pernambuco;PI:Piauí;RJ:Rio de Janeiro;RN:Rio Grande do Norte;RS:Rio Grande do Sul;RO:Rondônia;RR:Roraima;SC:Santa Catarina;SP:São Paulo;SE:Sergipe;TO:Tocantins'
    .split(';').flatMap(pair => {
      const [uf, name] = pair.split(':');
      return [[fold(name), uf], [fold(uf), uf]];
    })
);

export function stateCode(value) {
  return states.get(fold(value)) ?? null;
}

export function internshipTitle(value) {
  const title = fold(value);
  if (/\b(supervisor\w*|orientador\w*|docente|professor\w*|coordenador\w*|preceptor\w*)\b/.test(title)) return false;
  return /\b(estagio|estagiari[oa]s?|intern|internship)\b/.test(title);
}

export async function getJSON(url, params) {
  const target = new URL(url);
  target.search = new URLSearchParams(params);
  const response = await fetch(target, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(15000)
  });
  if (!response.ok) throw new Error(`HTTP ${response.status} em ${target.hostname}`);
  return response.json();
}

export function rows(value) {
  if (!Array.isArray(value)) throw new Error('Listagem em formato inesperado');
  return value;
}

export function job(source, board, id, fields) {
  if (id == null || !fields.titulo?.trim() || !URL.canParse(fields.url)) return null;
  if (new URL(fields.url).protocol !== 'https:') return null;
  return {
    id: [source, board, id].filter(value => value != null).join(':'),
    fonte: source, tipo: 'estagio', empresa: null, local: null,
    uf: null, modalidade: null, bolsa: null, publicadaEm: null, ...fields
  };
}

import assert from 'node:assert/strict';
import test from 'node:test';
import { collect, refresh } from '../src/catalogo.js';
import { ciee } from '../src/sources/ciee.js';
import { gupy } from '../src/sources/gupy.js';
import { greenhouse } from '../src/sources/greenhouse.js';
import { smartrecruiters } from '../src/sources/smartrecruiters.js';

test('CIEE conserva bolsa mensal e não deduz modalidade pelo endereço', async () => {
  const row = { codigoVaga: 21, nomeEmpresa: 'Exemplo', tipoVaga: 'ESTAGIO', local: { cidade: 'Recife', uf: 'PE' },
    bolsaAuxilio: 700, tipoValorBolsa: 'FIXO', tipoAuxilioBolsa: 'Mensal' };
  const result = await ciee(0, async () => ({ content: [row, { ...row, tipoVaga: 'APRENDIZ' }], last: true }));
  assert.equal(result.vagas.length, 1);
  assert.deepEqual(result.vagas[0].bolsa, { valor: 700, periodicidade: 'Mensal', moeda: 'BRL' });
  assert.equal(result.vagas[0].modalidade, null);
  assert.equal(new URL(result.vagas[0].url).searchParams.get('codigoVaga'), '21');
});

test('Gupy usa o tipo publicado e a UF, inclusive quando o título de uma vaga de docente menciona estágio', async () => {
  const row = { id: 7, name: 'Estágio em educação', type: 'vacancy_type_internship', state: 'Goiás',
    jobUrl: 'https://example.org/jobs/7', workplaceType: 'remote' };
  const result = await gupy(1, async (_url, { offset }) => ({
    pagination: { offset, total: offset + 5 },
    data: [row, { ...row, type: 'vacancy_type_lecturer' }, { ...row, state: 'Lisboa' },
      { ...row, id: 8, state: null }, { ...row, id: 9, state: null, country: 'Portugal' }]
  }));
  assert.equal(result.vagas.length, 2);
  assert.equal(result.vagas[1].local, null);
  assert.equal(result.vagas[0].uf, 'GO');
  assert.equal(result.vagas[0].modalidade, 'remoto');
  assert.equal(result.more, false);
});

test('Greenhouse respeita localidade, ocupação e prazo explícito', async () => {
  const row = { id: 2, title: 'Estágio de Engenharia', location: { name: 'São Paulo, SP' }, absolute_url: 'https://example.org/job/2' };
  const result = await greenhouse(0, async () => ({ jobs: [row, { ...row, title: 'Supervisor de estágio' },
    { ...row, location: { name: 'Lisboa' } }, { ...row, application_deadline: '2001-01-01' }] }));
  assert.equal(result.vagas.length, 1);
  assert.equal(result.vagas[0].uf, 'SP');
});

test('SmartRecruiters reconhece um estágio brasileiro publicado como tempo integral', async () => {
  const row = { id: '1234', name: 'ESTÁGIO SUPERIOR', typeOfEmployment: { id: 'permanent' },
    location: { city: 'Campinas', country: 'br', region: 'SP', hybrid: true } };
  const result = await smartrecruiters(0, async () => ({ offset: 0, totalFound: 2, content: [row, { ...row, name: 'Gerente' }] }));
  assert.equal(result.vagas.length, 1);
  assert.equal(result.vagas[0].modalidade, 'híbrido');
  assert.equal(result.vagas[0].url, 'https://jobs.smartrecruiters.com/BoschGroup/1234');
});

test('paginação substitui duplicatas e informa quando restam páginas', async () => {
  const result = await collect(async page => ({ vagas: [{ id: 'a', page }], more: true }), 2);
  assert.deepEqual(result.vagas, [{ id: 'a', page: 1 }]);
  assert.equal(result.limitado, true);
});

test('falha na segunda página conserva a coleta anterior sem descartar resultados das demais fontes', async () => {
  const old = { status: 'ok', vagas: [{ id: 'antiga' }], verificadaEm: '2026-12-01', limitado: false };
  const result = await refresh({ fontes: { a: old } }, {
    a: async page => {
      if (page > 0) throw new Error('Falha simulada na segunda página');
      return { vagas: [{ id: 'parcial' }], more: true };
    },
    b: async () => ({ vagas: [], more: false })
  }, 2);
  assert.deepEqual(result.fontes.a, { ...old, status: 'desatualizada' });
  assert.equal(result.fontes.b.status, 'ok');
});

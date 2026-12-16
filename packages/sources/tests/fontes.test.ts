import assert from 'node:assert/strict';
import test from 'node:test';
import { ciee } from '../src/ciee.ts';
import { gupy } from '../src/gupy.ts';
import { greenhouse } from '../src/greenhouse.ts';
import { smartrecruiters } from '../src/smartrecruiters.ts';

test('CIEE conserva bolsa mensal e não deduz modalidade pelo endereço', async () => {
  const row = {
    codigoVaga: 21,
    nomeEmpresa: 'Exemplo',
    tipoVaga: 'ESTAGIO',
    local: { cidade: 'Recife', uf: 'PE' },
    bolsaAuxilio: 700,
    tipoValorBolsa: 'FIXO',
    tipoAuxilioBolsa: 'Mensal'
  };
  const result = await ciee(0, async () => ({
    content: [row, { ...row, tipoVaga: 'APRENDIZ' }],
    last: true
  }));
  assert.equal(result.vagas.length, 1);
  assert.deepEqual(result.vagas[0].bolsa, { valor: 700, periodicidade: 'Mensal', moeda: 'BRL' });
  assert.equal(result.vagas[0].modalidade, null);
  assert.equal(new URL(result.vagas[0].url).searchParams.get('codigoVaga'), '21');
});

test('Gupy usa o tipo publicado e a UF, inclusive quando o título de uma vaga de docente menciona estágio', async () => {
  const row = {
    id: 7,
    name: 'Estágio em educação',
    type: 'vacancy_type_internship',
    state: 'Goiás',
    jobUrl: 'https://example.org/jobs/7',
    workplaceType: 'remote'
  };
  const result = await gupy(1, async (_url, { offset }) => ({
    pagination: { offset, total: Number(offset) + 5 },
    data: [
      row,
      { ...row, type: 'vacancy_type_lecturer' },
      { ...row, state: 'Lisboa' },
      { ...row, id: 8, state: null },
      { ...row, id: 9, state: null, country: 'Portugal' }
    ]
  }));
  assert.equal(result.vagas.length, 2);
  assert.equal(result.vagas[1].local, null);
  assert.equal(result.vagas[0].uf, 'GO');
  assert.equal(result.vagas[0].modalidade, 'remoto');
  assert.equal(result.more, false);
});

test('Greenhouse respeita localidade, ocupação e prazo explícito', async () => {
  const row = {
    id: 2,
    title: 'Estágio de Engenharia',
    location: { name: 'São Paulo, SP' },
    absolute_url: 'https://example.org/job/2'
  };
  const result = await greenhouse(0, async () => ({
    jobs: [
      row,
      { ...row, title: 'Supervisor de estágio' },
      { ...row, location: { name: 'Lisboa' } },
      { ...row, application_deadline: '2001-01-01' }
    ]
  }));
  assert.equal(result.vagas.length, 1);
  assert.equal(result.vagas[0].uf, 'SP');
});

test('SmartRecruiters reconhece um estágio brasileiro publicado como tempo integral', async () => {
  const row = {
    id: '1234',
    name: 'ESTÁGIO SUPERIOR',
    typeOfEmployment: { id: 'permanent' },
    location: { city: 'Campinas', country: 'br', region: 'SP', hybrid: true }
  };
  const result = await smartrecruiters(0, async () => ({
    offset: 0,
    totalFound: 2,
    content: [row, { ...row, name: 'Gerente' }]
  }));
  assert.equal(result.vagas.length, 1);
  assert.equal(result.vagas[0].modalidade, 'híbrido');
  assert.equal(result.vagas[0].url, 'https://jobs.smartrecruiters.com/BoschGroup/1234');
});

test('CIEE rejeita identificadores ausentes e páginas parciais, mas aceita uma última página vazia', async () => {
  for (const data of [
    { content: [{ tipoVaga: 'ESTAGIO' }], last: true },
    { content: [{ tipoVaga: 'ESTAGIO', codigoVaga: ' ' }], last: true },
    { content: [], last: false },
    { content: [], last: true, totalPages: 3 },
    { content: [], last: true, numberOfElements: 1 },
    { number: 1, content: [], last: true }
  ])
    await assert.rejects(ciee(0, async () => data));
  assert.deepEqual(await ciee(0, async () => ({ content: [], last: true })), {
    vagas: [],
    more: false
  });
});

test('Gupy e SmartRecruiters rejeitam paginação negativa, truncada ou com deslocamento incorreto', async () => {
  for (const [offset, total] of [
    [0, -1],
    [0, 2],
    [50, 0]
  ]) {
    await assert.rejects(gupy(0, async () => ({ data: [], pagination: { offset, total } })));
    await assert.rejects(
      smartrecruiters(0, async () => ({ content: [], offset, totalFound: total }))
    );
  }
});

test('Greenhouse rejeita linhas inválidas antes de filtrar os estágios', async () => {
  await assert.rejects(greenhouse(0, async () => ({ jobs: [{ title: 'Estágio' }] })));
  assert.deepEqual(await greenhouse(0, async () => ({ jobs: [] })), { vagas: [], more: false });
});

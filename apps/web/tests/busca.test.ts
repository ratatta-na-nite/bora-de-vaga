import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test, { type TestContext } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { JSDOM } from 'jsdom';
import { job } from '@bora/core/vagas';
import { mountSearch } from '../src/busca.ts';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const vaga = job('gupy', null, 42, {
  titulo: 'Estágio em Física',
  modalidade: 'remoto',
  url: 'https://example.org/42'
});
const fontes = {
  gupy: { status: 'desatualizada', verificadaEm: '2026-12-01T12:00:00Z', limitado: false }
};
const result = { pagina: 1, paginas: 1, total: 1, fontes, vagas: [vaga] };

function mount(
  t: TestContext,
  fetchData: (url: string, options: RequestInit) => Promise<Response>,
  query = ''
) {
  const dom = new JSDOM(html, { url: 'https://example.org/' + query });
  t.after(() => dom.window.close());
  t.mock.method(globalThis, 'fetch', fetchData);
  const { document } = dom.window;
  const form = document.querySelector('form')!;
  form.scrollIntoView = () => {};
  mountSearch(document);
  return { window: dom.window, document, form };
}

test('renderiza o anúncio oficial, o aviso de fonte e a região desconhecida', async (t) => {
  const { document } = mount(t, async () => Response.json(result), '?q=fisica&fonte=gupy');
  await setImmediate();
  assert.equal(document.querySelector('select')!.value, 'gupy');
  assert.equal(document.querySelector('input')!.value, 'fisica');
  const link = document.querySelector<HTMLAnchorElement>('#resultados a')!;
  assert.equal(link.href, vaga.url);
  assert.equal(link.textContent, vaga.titulo);
  assert.match(document.querySelector('li')!.textContent!, /Região não informada/);
  assert.match(document.querySelector('#aviso')!.textContent!, /Gupy: desatualizada/);
  assert.equal(document.querySelector('nav')!.hidden, true);
});

test('paginação, histórico e novos filtros mantêm a URL sincronizada', async (t) => {
  const urls: string[] = [];
  const { window, document, form } = mount(
    t,
    async (url) => {
      urls.push(url);
      const second = url.includes('pagina=2');
      const vagas = second
        ? [vaga]
        : Array.from({ length: 20 }, (_, id) => ({ ...vaga, id: 'gupy:' + id }));
      return Response.json({ ...result, pagina: second ? 2 : 1, paginas: 2, total: 21, vagas });
    },
    '?fonte=gupy'
  );
  await setImmediate();
  const next = document.querySelector<HTMLButtonElement>('#proxima')!;
  assert.equal(next.disabled, false);
  next.click();
  await setImmediate();
  assert.equal(window.location.search, '?fonte=gupy&pagina=2');
  assert.equal(next.disabled, true);
  document.querySelector('input')!.value = 'química';
  form.requestSubmit();
  await setImmediate();
  assert.equal(window.location.search, '?q=qu%C3%ADmica&fonte=gupy');
  const back = new Promise<void>((resolve) =>
    window.addEventListener('popstate', () => resolve(), { once: true })
  );
  window.history.back();
  await back;
  await setImmediate();
  assert.equal(document.querySelector('input')!.value, '');
  assert.equal(document.querySelector('#pagina')!.textContent, 'Página 2 de 2');
  assert.equal(urls.at(-1), '/api/vagas?fonte=gupy&pagina=2');
});

test('busca mais recente prevalece sobre resposta atrasada e mostra lista vazia', async (t) => {
  const first = Promise.withResolvers<Response>();
  let previous: AbortSignal | null | undefined;
  const { document, form } = mount(t, async (url, options) => {
    if (!url.includes('q=')) {
      previous = options.signal;
      return first.promise;
    }
    return Response.json({ ...result, paginas: 0, total: 0, vagas: [] });
  });
  document.querySelector('input')!.value = 'outro';
  form.requestSubmit();
  await setImmediate();
  assert.equal(previous?.aborted, true);
  first.resolve(Response.json(result));
  await setImmediate();
  assert.match(document.querySelector('#resumo')!.textContent!, /Nenhum estágio/);
  assert.equal(document.querySelectorAll('li').length, 0);
});

test('página de erro externa mostra uma mensagem segura e permite tentar novamente', async (t) => {
  let calls = 0;
  const { document, form } = mount(t, async () =>
    ++calls === 1 ? new Response('<html>erro</html>', { status: 502 }) : Response.json(result)
  );
  await setImmediate();
  assert.equal(document.querySelector('#resumo')!.textContent, 'Busca indisponível.');
  assert.equal(document.querySelector('nav')!.hidden, true);
  form.requestSubmit();
  await setImmediate();
  assert.equal(document.querySelectorAll('li').length, 1);
});

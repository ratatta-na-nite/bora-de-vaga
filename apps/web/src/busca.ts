import { ApiError, buscarVagas } from '@bora/core/queries/vagas';
import { fontes } from '@bora/core/contracts';
import { jobItem } from './components/vaga.ts';

export function mountSearch(document: Document) {
  const window = document.defaultView!;
  const { history, location } = window;

  const form = document.querySelector<HTMLFormElement>('#busca')!;
  const query = form.querySelector<HTMLInputElement>('[name=q]')!;
  const source = form.querySelector<HTMLSelectElement>('[name=fonte]')!;
  const summary = document.querySelector('#resumo')!;
  const note = document.querySelector('#aviso')!;
  const list = document.querySelector('#resultados')!;
  const pager = document.querySelector<HTMLElement>('#paginacao')!;
  const page = document.querySelector('#pagina')!;
  const prev = document.querySelector<HTMLButtonElement>('#anterior')!;
  const next = document.querySelector<HTMLButtonElement>('#proxima')!;

  for (const [name, label] of Object.entries(fontes)) source.add(new window.Option(label, name));
  let request: AbortController | undefined;

  async function render() {
    request?.abort();
    request = new AbortController();
    const { signal } = request;
    const params = new URLSearchParams(location.search);
    query.value = params.get('q') ?? '';
    source.value = params.get('fonte') ?? '';
    summary.textContent = 'Buscando estágios…';
    note.textContent = '';
    list.replaceChildren();
    pager.hidden = true;
    try {
      const data = await buscarVagas(params, signal);
      if (signal.aborted) return;
      summary.textContent = data.total
        ? `${data.total} ${data.total === 1 ? 'estágio encontrado' : 'estágios encontrados'} no catálogo`
        : 'Nenhum estágio encontrado no catálogo.';
      const labels: Record<string, string> = fontes;
      note.textContent = Object.entries(data.fontes)
        .filter(([, info]) => info.status !== 'ok')
        .map(([name, info]) => `${labels[name]}: ${info.status}.`)
        .join(' ');
      list.replaceChildren(
        ...data.vagas.map((job) => jobItem(document, job, data.fontes[job.fonte]?.verificadaEm))
      );
      prev.disabled = data.pagina <= 1;
      next.disabled = data.pagina >= data.paginas;
      pager.hidden = data.paginas <= 1 && data.pagina === 1;
      page.textContent = `Página ${data.pagina} de ${data.paginas}`;
    } catch (error) {
      if (!signal.aborted)
        summary.textContent = error instanceof ApiError ? error.message : 'Busca indisponível.';
    }
  }

  function navigate(params: URLSearchParams) {
    const search = params.toString();
    history.pushState(null, '', search ? `?${search}` : location.pathname);
    render();
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (query.value.trim()) params.set('q', query.value);
    if (source.value) params.set('fonte', source.value);
    navigate(params);
  });

  function turn(delta: number) {
    const params = new URLSearchParams(location.search);
    params.set('pagina', String(Number(params.get('pagina') || 1) + delta));
    navigate(params);
    form.scrollIntoView();
  }
  prev.addEventListener('click', () => turn(-1));
  next.addEventListener('click', () => turn(1));
  window.addEventListener('popstate', render);
  render();
}

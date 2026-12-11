const form = document.querySelector('#busca');
const summary = document.querySelector('#resumo');
const note = document.querySelector('#aviso');
const list = document.querySelector('#resultados');
const pager = document.querySelector('#paginacao');
const prev = document.querySelector('#anterior');
const next = document.querySelector('#proxima');
const sources = Object.fromEntries([...form.elements.fonte.options].map(option => [option.value, option.text]));
const date = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo' });
const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
let request;

function jobItem(job, verified) {
  const li = document.createElement('li');
  const heading = document.createElement('h2');
  const title = document.createElement('a');
  title.href = job.url;
  title.textContent = job.titulo;
  heading.append(title);
  const details = document.createElement('p');
  const bolsa = job.bolsa && [currency.format(job.bolsa.valor), job.bolsa.periodicidade].filter(Boolean).join(' · ');
  const place = job.local || (job.modalidade === 'remoto' ? 'Região não informada' : null);
  details.textContent = [job.empresa, place, job.modalidade, bolsa].filter(Boolean).join(' · ');
  const origin = document.createElement('p');
  origin.textContent = `${sources[job.fonte]} · Consultada em ${date.format(new Date(verified))}`;
  li.append(heading, details, origin);
  return li;
}

async function render() {
  request?.abort();
  request = new AbortController();
  const params = new URLSearchParams(location.search);
  form.elements.q.value = params.get('q') ?? '';
  form.elements.fonte.value = params.get('fonte') ?? '';
  summary.textContent = 'Buscando estágios…';
  note.textContent = '';
  list.replaceChildren();
  pager.hidden = true;
  try {
    const response = await fetch(`/api/vagas?${params}`, { signal: request.signal });
    const data = await response.json();
    if (!response.ok) throw new Error(data.erro || 'Busca indisponível.');
    summary.textContent = data.total ? `${data.total} ${data.total === 1 ? 'estágio encontrado' : 'estágios encontrados'} no catálogo` : 'Nenhum estágio encontrado no catálogo.';
    const alerts = Object.entries(data.fontes).filter(([, info]) => info.status !== 'ok');
    note.textContent = alerts.map(([name, info]) => `${sources[name]}: ${info.status}.`).join(' ');
    list.replaceChildren(...data.vagas.map(job => jobItem(job, data.fontes[job.fonte].verificadaEm)));
    prev.disabled = data.pagina <= 1;
    next.disabled = data.pagina >= data.paginas;
    pager.hidden = data.paginas <= 1 && data.pagina === 1;
    document.querySelector('#pagina').textContent = `Página ${data.pagina} de ${data.paginas}`;
  } catch (error) {
    if (error.name !== 'AbortError') summary.textContent = error.message;
  }
}

function navigate(params) {
  const query = params.toString();
  history.pushState(null, '', query ? `?${query}` : location.pathname);
  render();
}

form.addEventListener('submit', event => {
  event.preventDefault();
  const params = new URLSearchParams(new FormData(form));
  for (const key of ['q', 'fonte']) if (!params.get(key).trim()) params.delete(key);
  navigate(params);
});
function turn(delta) {
  const params = new URLSearchParams(location.search);
  params.set('pagina', Number(params.get('pagina') || 1) + delta);
  navigate(params);
  form.scrollIntoView();
}
prev.addEventListener('click', () => turn(-1));
next.addEventListener('click', () => turn(1));
window.addEventListener('popstate', render);
render();

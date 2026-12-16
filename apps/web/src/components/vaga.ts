import { fontes, type Vaga } from '@bora/core/contracts';

const date = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo' });
const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function jobItem(document: Document, job: Vaga, verified?: string | null) {
  const li = document.createElement('li');
  const heading = document.createElement('h2');
  const title = document.createElement('a');
  title.href = job.url;
  title.textContent = job.titulo;
  heading.append(title);
  const details = document.createElement('p');
  const bolsa =
    job.bolsa &&
    [currency.format(job.bolsa.valor), job.bolsa.periodicidade].filter(Boolean).join(' · ');
  const place = job.local || (job.modalidade === 'remoto' ? 'Região não informada' : null);
  details.textContent = [job.empresa, place, job.modalidade, bolsa].filter(Boolean).join(' · ');
  const origin = document.createElement('p');
  origin.textContent = fontes[job.fonte];
  if (verified) origin.textContent += ` · Consultada em ${date.format(new Date(verified))}`;
  li.append(heading, details, origin);
  return li;
}

import { CATEGORIES, LEGACY_CAT_MAP } from './constants';
import { $, $$, byTime, catOf, esc, fmtBR, isoOf, makeISO, normalizeName, pad, plural, taskStatus, todayISO, addDays } from './utils';
import { fail, modal, toast } from './ui';
import { icon } from './icons';
import { addTask, commit, data, findCarteira, isLeader, notifyUser, ui, users, userName, viewed } from './store';
import type { TaskItem } from './types';

const lib = () => import('xlsx');

async function download(wb: import('xlsx').WorkBook, name: string) {
  const X = await lib(), c = (window as any).claude;
  if (c?.use) {
    // Página de teste publicada no Claude: o navegador bloqueia download direto.
    const dl = await c.use('downloads');
    if (!dl) throw new Error('indisponível');
    await dl.save({ filename: name, data: new Blob([X.write(wb, { type: 'array', bookType: 'xlsx' })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }) });
  } else X.writeFile(wb, name);
}

/* ---------- Leitura de células ---------- */
export function cellDate(v: unknown): string | null {
  if (v instanceof Date) return isNaN(v.getTime()) ? null : isoOf(v);
  if (typeof v === 'number' && v > 0) {
    const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(v) * 86400000);
    return makeISO(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
  }
  const s = String(v ?? '').trim();
  let m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/.exec(s);
  if (m) return makeISO(+m[3] + (m[3].length === 2 ? 2000 : 0), +m[2], +m[1]);
  m = /^(\d{4})[/.-](\d{1,2})[/.-](\d{1,2})$/.exec(s);
  return m ? makeISO(+m[1], +m[2], +m[3]) : null;
}
/** '' = vazio, null = ilegível. */
export function cellTime(v: unknown): string | null {
  if (v === '' || v === null || v === undefined) return '';
  if (v instanceof Date) return `${pad(v.getHours())}:${pad(v.getMinutes())}`;
  if (typeof v === 'number') { const n = Math.round((v % 1) * 1440) % 1440; return v < 0 ? null : `${pad(Math.floor(n / 60))}:${pad(n % 60)}`; }
  const m = /^(\d{1,2})(?:[:hH.](\d{2}))?(?::\d{2})?\s*h?$/.exec(String(v).trim());
  return m && +m[1] < 24 && +(m[2] || 0) < 60 ? `${pad(+m[1])}:${m[2] || '00'}` : null;
}
export function cellCat(v: unknown): string | null {
  const n = normalizeName(String(v ?? ''));
  if (!n) return null;
  for (const [k, c] of Object.entries(CATEGORIES)) if ([k, c.label, c.short].some(x => normalizeName(x) === n)) return k;
  return Object.entries(LEGACY_CAT_MAP).find(([k]) => normalizeName(k) === n)?.[1] || null;
}
const COLS = {
  date: ['data (dd/mm/aaaa)', 'data', 'date', 'dia'], start: ['hora inicio', 'inicio', 'start'], end: ['hora fim', 'fim', 'end', 'hora final'],
  title: ['descricao', 'titulo', 'title', 'atividade', 'acao'], cat: ['categoria', 'category', 'cat'], car: ['carteira', 'portfolio', 'carteiras']
};
export interface Linha { n: number; iso: string; shown: string; start: string; end: string; title: string; cat: string; catRaw: string; car: string; errs: string[] }
export function parseRows(rows: Record<string, unknown>[]): Linha[] {
  const get = (r: Record<string, unknown>, names: string[]) => { for (const n of names) for (const k in r) if (normalizeName(k) === n && r[k] !== '') return r[k]; return ''; };
  return rows.map((r, i) => {
    const raw = Object.fromEntries(Object.entries(COLS).map(([k, n]) => [k, get(r, n)])) as Record<keyof typeof COLS, unknown>;
    if (Object.values(raw).every(v => String(v ?? '').trim() === '')) return null;
    const iso = cellDate(raw.date), start = cellTime(raw.start), end = cellTime(raw.end), title = String(raw.title).trim().slice(0, 120), cat = cellCat(raw.cat), car = String(raw.car).trim(), known = findCarteira(car), errs: string[] = [];
    if (!iso) errs.push('data inválida, use DD/MM/AAAA');
    if (start === null || end === null) errs.push('hora inválida, use HH:MM');
    else if (start && end && end <= start) errs.push('fim antes do início');
    if (!title) errs.push('falta a descrição');
    if (!cat) errs.push(raw.cat ? `categoria "${raw.cat}" não existe` : 'falta a categoria');
    if (!car) errs.push('falta a carteira'); else if (!known) errs.push(`carteira "${car}" não cadastrada`);
    return { n: i + 2, iso: iso || '', shown: iso ? fmtBR(iso) : String(raw.date), start: start || '', end: end || '', title, cat: cat || '', catRaw: String(raw.cat), car: known || car, errs };
  }).filter((x): x is Linha => !!x);
}

/* ---------- Importar ---------- */
export function importForm() {
  let rows: Linha[] = [];
  const who = new Set<string>(viewed() ? [viewed()!.id] : []);
  const dup = (u: string, l: Linha) => (data.daily[l.iso] || []).some(t => t.ownerId === u && t.title === l.title && (t.start || '') === l.start);
  modal({
    title: 'Importar cronograma', ok: 'Importar', wide: true,
    body: `<p>Colunas: Data, Hora Início, Hora Fim, Descrição, Categoria e Carteira. <button type="button" class="lk" id="i-model">Baixar planilha-modelo</button></p>
    ${isLeader() ? `<div class="f"><span>Para quem são as tarefas</span><div class="picks" id="i-who"></div></div>` : ''}
    <label class="f"><span>Arquivo (.xlsx, .xls ou .csv)</span><input type="file" id="i-file" accept=".xlsx,.xls,.csv"></label><div id="i-prev"></div>`,
    onOpen: d => {
      const okBtn = $<HTMLButtonElement>('[data-ok]', d)!;
      const draw = () => {
        const good = rows.filter(r => !r.errs.length), n = [...who].reduce((a, u) => a + good.filter(r => !dup(u, r)).length, 0), skip = good.length * who.size - n;
        if ($('#i-who', d)) $('#i-who', d)!.innerHTML = users().map(u => `<button type="button" class="pick" aria-pressed="${who.has(u.id)}" data-n="${esc(u.id)}">${who.has(u.id) ? icon('check', 14) : ''}${esc(u.name)}</button>`).join('');
        okBtn.disabled = !n;
        okBtn.textContent = n ? `Importar ${plural(n, 'tarefa')}` : 'Importar';
        $('#i-prev', d)!.innerHTML = rows.length ? `<p><b>${plural(good.length, 'linha pronta', 'linhas prontas')}</b>${rows.length > good.length ? `, ${rows.length - good.length} com erro (ficam de fora)` : ''}${skip ? `, ${skip} já existem e não serão repetidas` : ''}.${who.size ? '' : ' Escolha para quem são as tarefas.'}</p><div class="scroll prev"><table><thead><tr><th>Linha</th><th>Situação</th><th>Data</th><th>Hora</th><th>Descrição</th><th>Categoria</th><th>Carteira</th></tr></thead><tbody>${rows.slice().sort((a, b) => b.errs.length - a.errs.length).slice(0, 200).map(r => `<tr class="${r.errs.length ? 'bad' : ''}"><td>${r.n}</td><td>${r.errs.length ? esc(r.errs.join('; ')) : 'Pronta'}</td><td>${esc(r.shown)}</td><td>${esc(r.start)}${r.end ? ' às ' + esc(r.end) : ''}</td><td>${esc(r.title)}</td><td>${esc(r.cat ? catOf(r.cat).label : r.catRaw)}</td><td>${esc(r.car)}</td></tr>`).join('')}</tbody></table></div>` : '';
      };
      $('#i-who', d)?.addEventListener('click', e => {
        const id = (e.target as HTMLElement).closest<HTMLElement>('[data-n]')?.dataset.n;
        if (id) { who.has(id) ? who.delete(id) : who.add(id); draw(); $$('[data-n]', d).find(b => b.dataset.n === id)?.focus(); }
      });
      $('#i-model', d)!.addEventListener('click', () => model().catch(() => fail(d, 'O download não foi concluído. Tente de novo.')));
      $('#i-file', d)!.addEventListener('change', async e => {
        const f = (e.target as HTMLInputElement).files?.[0];
        if (!f) return;
        $('.err', d)!.hidden = true;
        try {
          const X = await lib(), buf = await f.arrayBuffer();
          // CSV vem como texto: sem isto, 05/01 seria lido no padrão americano e acentos se perderiam.
          let text = '';
          if (/\.csv$/i.test(f.name)) try { text = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { text = new TextDecoder('windows-1252').decode(buf); }
          const wb = text ? X.read(text, { type: 'string', raw: true }) : X.read(buf);
          rows = parseRows(X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '', raw: true }));
          draw();
          if (!rows.length) fail(d, 'Nenhuma tarefa encontrada. Confira se os títulos das colunas estão na primeira linha.');
        } catch { rows = []; draw(); fail(d, 'Não foi possível ler o arquivo. Salve como .xlsx e tente de novo.'); }
      });
      draw();
    },
    onOk: () => {
      const made: string[] = [];
      for (const u of who) {
        const mine = rows.filter(r => !r.errs.length && !dup(u, r));
        mine.forEach(r => made.push(addTask(r.iso, { ownerId: u, title: r.title, start: r.start, end: r.end, cat: r.cat, carteira: r.car, prio: 'media', notes: '' }, false).id));
        if (mine.length) notifyUser(u, 'created', `${plural(mine.length, 'tarefa importada', 'tarefas importadas')}`, mine[0].iso);
      }
      commit();
      toast(`${plural(made.length, 'tarefa importada', 'tarefas importadas')}.`);
    }
  });
}
async function model() {
  const X = await lib(), h = todayISO(), wb = X.utils.book_new();
  const ws = X.utils.aoa_to_sheet([['Data (DD/MM/AAAA)', 'Hora Início', 'Hora Fim', 'Descrição', 'Categoria', 'Carteira'], [fmtBR(h), '09:00', '10:30', 'Exemplo: reunião de alinhamento', 'Reunião', data.carteiras[0] || ''], [fmtBR(addDays(h, 1)), '14:00', '15:00', 'Exemplo: escuta de ligações', 'Acompanhamento', data.carteiras[1] || '']]);
  ws['!cols'] = [18, 12, 12, 44, 24, 22].map(wch => ({ wch }));
  X.utils.book_append_sheet(wb, ws, 'Cronograma');
  X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet([['Categorias aceitas', 'Carteiras cadastradas'], ...Array.from({ length: Math.max(8, data.carteiras.length) }, (_, i) => [Object.values(CATEGORIES)[i]?.label || '', data.carteiras[i] || ''])]), 'Listas');
  await download(wb, 'cronoplano-modelo-importacao.xlsx');
}

/* ---------- Exportar ---------- */
export function exportForm() {
  modal({
    title: 'Exportar cronogramas', ok: 'Baixar .xlsx',
    body: `<label class="f"><span>De quem</span><select id="x-who"><option value="">Toda a equipe (aba geral e uma aba por pessoa)</option>${users().map(u => `<option value="${esc(u.id)}" ${u.id === ui.viewId ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}</select></label><div class="g2"><label class="f"><span>De (opcional)</span><input type="date" id="x-a"></label><label class="f"><span>Até (opcional)</span><input type="date" id="x-b"></label></div><p class="mut">Inclui uma aba com os prazos.</p>`,
    onOk: async d => {
      const g = (s: string) => $<HTMLInputElement>(s, d)!.value, who = g('#x-who'), a = g('#x-a'), b = g('#x-b');
      if (a && b && b < a) return fail(d, 'A data final precisa ser posterior à inicial.', '#x-b');
      const all = Object.entries(data.daily).filter(([i]) => (!a || i >= a) && (!b || i <= b)).sort(([x], [y]) => x.localeCompare(y)).flatMap(([i, ts]) => ts.slice().sort(byTime).map(t => ({ i, t }))).filter(({ t }) => !who || t.ownerId === who);
      const plans = data.planned.filter(t => (!who || t.ownerId === who) && (!a || (t.endDate || t.date) >= a) && (!b || t.date <= b));
      if (!all.length && !plans.length) return fail(d, 'Nada para exportar com estes filtros.');
      try {
        const X = await lib(), wb = X.utils.book_new(), S = { done: 'Concluída', late: 'Atrasada', pending: 'Pendente' }, P = { alta: 'Alta', media: 'Média', baixa: 'Baixa' };
        const used = new Set<string>();
        const sheet = (name: string, h: string[], rows: string[][]) => {
          const ws = X.utils.aoa_to_sheet([h, ...rows]);
          ws['!cols'] = h.map((x, c) => ({ wch: Math.min(48, Math.max(x.length, ...rows.map(r => r[c].length)) + 2) }));
          let n = name.replace(/[\\/?*[\]:]/g, ' ').slice(0, 28), k = 2;
          while (used.has(n.toLowerCase())) n = `${n.slice(0, 26)} ${k++}`;
          used.add(n.toLowerCase());
          X.utils.book_append_sheet(wb, ws, n);
        };
        const H = ['Data (DD/MM/AAAA)', 'Colaborador', 'Carteira', 'Início', 'Fim', 'Descrição', 'Categoria', 'Prioridade', 'Status', 'Observações'];
        const line = ({ i, t }: { i: string; t: TaskItem }) => [fmtBR(i), userName(t.ownerId), t.carteira || '', t.start || '', t.end || '', t.title, catOf(t.cat).label, P[t.prio] || '', S[taskStatus(t, i)], t.notes || ''];
        sheet('Cronograma', H, all.map(line));
        if (!who) users().forEach(u => { const m = all.filter(x => x.t.ownerId === u.id); if (m.length) sheet(u.name, H, m.map(line)); });
        sheet('Prazos', ['Começa em', 'Prazo final', 'Colaborador', 'Carteira', 'Descrição', 'Categoria', 'Prioridade', 'Status', 'Observações'], plans.map(t => [fmtBR(t.date), fmtBR(t.endDate || t.date), userName(t.ownerId), t.carteira || '', t.title, catOf(t.cat).label, P[t.prio] || '', S[taskStatus(t, t.endDate || t.date)], t.notes || '']));
        await download(wb, `cronoplano-${fmtBR(todayISO()).replace(/\//g, '-')}.xlsx`);
        toast('Planilha pronta.');
      } catch { return fail(d, 'O download não foi concluído. Tente de novo.'); }
    }
  });
}

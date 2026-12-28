import { TESTE } from './config';
import { CATEGORIES, HORA_OPERACIONAL_MIN, holidayNameOf } from './constants';
import { avatar, addDays, byTime, cap, catOf, dateOf, daysBetween, durationMin, esc, firstName, fmtBR, fmtDM, fmtDur, fmtLong, fmtMonth, fmtShort, fmtStamp, isoOf, mondayOf, plural, taskStatus, todayISO } from './utils';
import { balao, crono, icon, logo, logoEscuro, logoMini } from './icons';
import { parseQuick } from './quick';
import { allTasks, data, horaOp, isLeader, isTeamView, lateTasks, me, sync, tasksOn, ui, userName, users, viewed, visible } from './store';
import type { PlannedTaskItem, TaskItem, UserProfile } from './types';

const DIAS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];
const ibtn = (a: string, ic: string, label: string, extra = '') => `<button type="button" class="ib" data-a="${a}" aria-label="${esc(label)}" title="${esc(label)}" ${extra}>${icon(ic, 18)}</button>`;
const bar = (pct: number, label: string) => `<span class="bar" role="img" aria-label="${esc(label)}"><i style="width:${Math.min(100, Math.round(pct))}%"></i></span>`;
const pct = (a: number, b: number) => b ? Math.round(a / b * 100) : 0;
export const isWorkday = (iso: string) => { const d = dateOf(iso).getDay(); return d > 0 && d < 6 && !holidayNameOf(iso); };
const greet = () => { const h = new Date().getHours(); return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'; };

/* ================= Estrutura ================= */
const NAV: [string, string, string][] = [['daily', 'day', 'Dia'], ['month', 'month', 'Mês'], ['planned', 'planned', 'Prazos'], ['dashboard', 'dashboard', 'Painel'], ['team', 'team', 'Equipe'], ['settings', 'settings', 'Ajustes']];

const planLate = () => data.planned.filter(t => t.ownerId && planStatus(t) === 'late' && visibleScope(t)).length;
const visibleScope = (t: TaskItem) => { const v = viewed(); return v ? t.ownerId === v.id : isLeader(); };

export function shell(): string {
  const u = me()!;
  const st = { ok: ['cloud', 'Tudo salvo'], saving: ['cloud', 'Salvando'], offline: ['off', 'Sem conexão'], local: ['cloud', 'Salvo no navegador'] }[sync.status];
  const unread = data.notifications.filter(n => n.userId === u.id && !n.seen).length;
  const nl = planLate();
  const nav = NAV.filter(([k]) => k !== 'team' || isLeader()).map(([k, ic, l]) =>
    `<button type="button" id="nav-${k}" class="nav nav-${k}" data-a="tab" data-v="${k}" ${ui.tab === k ? 'aria-current="page"' : ''} title="${l}">${icon(ic)}<span>${l}</span>${k === 'planned' && nl ? `<b class="n" title="${plural(nl, 'prazo vencido', 'prazos vencidos')}">${nl}</b>` : ''}</button>`).join('');
  const view = ({ daily, month, planned, dashboard, team, settings } as Record<string, () => string>)[ui.tab]();
  return `${TESTE ? `<div class="teste"><span><b>Versão de teste.</b> Pessoas e tarefas fictícias, gravadas só neste navegador.</span><button type="button" data-a="reset">Recomeçar dados</button></div>` : ''}
  <div class="shell ${ui.collapsed ? 'mini' : ''}">
    <aside class="side">
      <div class="brand">${crono(36)}<span>Cronoplano</span></div>
      <nav aria-label="Principal">${nav}</nav>
      <button type="button" class="nav fold" id="fold" data-a="fold" aria-expanded="${!ui.collapsed}" title="${ui.collapsed ? 'Expandir menu' : 'Recolher menu'}">${icon('side')}<span>Recolher menu</span></button>
      <div class="sig">${ui.collapsed ? logoMini : logo()}</div>
    </aside>
    <div class="body">
      <header class="top">
        <div class="brand only-m">${crono(30)}<span>Cronoplano</span></div>
        <button type="button" id="sync" class="sync ${sync.status}" data-a="save" title="O salvamento é automático. Clique para salvar agora.">${icon(st[0], 18)}<span aria-live="polite">${st[1]}</span></button>
        <button type="button" id="bell" class="ib bell" data-a="bell" aria-expanded="${ui.bell}" aria-label="Avisos${unread ? `, ${plural(unread, 'novo')}` : ''}">${icon('bell')}${unread ? `<b class="n">${unread > 9 ? '9+' : unread}</b>` : ''}</button>
        <button type="button" id="perfil" class="me" data-a="profile" aria-label="Abrir meu perfil">${avatar(u)}<span><b>${esc(firstName(u.name))}</b><small>${u.role === 'leader' ? 'Líder' : 'Membro'}</small></span></button>
        ${ui.bell ? bell(u) : ''}
      </header>
      <main id="main">${sync.bytes > 800000 && isLeader() ? `<p class="note warn">${icon('late', 18)}O banco de dados está em ${Math.round(sync.bytes / 10485.76)}% do limite. Exporte e peça a migração antes que novos salvamentos falhem.</p>` : ''}${view}</main>
    </div>
  </div>`;
}

function bell(u: UserProfile): string {
  const rows: string[] = [], h = todayISO();
  const late = allTasks().filter(({ iso, t }) => iso < h && !t.done && (isLeader() || t.ownerId === u.id)).length;
  if (late) rows.push(`<button type="button" class="al" data-a="see-late"><b>${plural(late, 'tarefa atrasada', 'tarefas atrasadas')}</b><small>${isLeader() ? 'Na equipe' : 'Na sua agenda'}. Abrir para reagendar ou concluir.</small></button>`);
  if (u.role !== 'leader' && isWorkday(h)) {
    const { total } = horaOp(u.id, h, durationMin);
    if (total < HORA_OPERACIONAL_MIN) rows.push(`<button type="button" class="al" data-a="today"><b>Meta operacional: faltam ${fmtDur(HORA_OPERACIONAL_MIN - total)}</b><small>${fmtDur(total)} de 2h planejadas para hoje.</small></button>`);
  }
  const mine = data.notifications.filter(n => n.userId === u.id).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 12);
  mine.forEach(n => rows.push(`<button type="button" class="al ${n.seen ? '' : 'new'}" data-a="open-day" data-v="${esc(n.taskDate)}"><b>${esc(n.taskTitle)}</b><small>${esc(firstName(userName(n.byUserId)))} ${n.action === 'created' ? 'incluiu' : 'alterou'} em ${fmtStamp(n.at)}. Data: ${fmtDM(n.taskDate)}.</small></button>`));
  return `<div class="pop" role="dialog" aria-label="Avisos"><div class="pop-h"><h2>Avisos</h2>${mine.some(n => !n.seen) ? '<button type="button" class="lk" data-a="read-all">Marcar como lidos</button>' : ''}</div>${rows.join('') || '<p class="mut">Nenhum aviso agora.</p>'}</div>`;
}

const opt = (v: string, l: string, sel: string) => `<option value="${esc(v)}" ${v === sel ? 'selected' : ''}>${esc(l)}</option>`;
function filters(): string {
  const on = ui.carteira || ui.cat;
  return `<div class="filters">
    ${isLeader() ? `<label class="sel ${ui.viewId ? 'on' : ''}"><span class="vh">Ver agenda de</span><select id="f-user" data-c="user">${opt('', 'Toda a equipe', ui.viewId || '')}${users().map(u => opt(u.id, u.name, ui.viewId || '')).join('')}</select></label>` : ''}
    <label class="sel ${ui.carteira ? 'on' : ''}"><span class="vh">Carteira</span><select id="f-car" data-c="carteira">${opt('', 'Todas as carteiras', ui.carteira)}${[...new Set([...data.carteiras, ...(ui.carteira ? [ui.carteira] : [])])].map(c => opt(c, c, ui.carteira)).join('')}</select></label>
    <label class="sel ${ui.cat ? 'on' : ''}"><span class="vh">Categoria</span><select id="f-cat" data-c="cat">${opt('', 'Todas as categorias', ui.cat)}${Object.entries(CATEGORIES).map(([k, c]) => opt(k, c.label, ui.cat)).join('')}</select></label>
    ${on ? '<button type="button" class="lk" data-a="clear">Limpar filtros</button>' : ''}
  </div>`;
}
const head = (title: string, sub: string, right = '', withFilters = true) => `<div class="head"><div><h1>${esc(title)}</h1><p class="mut">${sub}</p></div>${right ? `<div class="acts">${right}</div>` : ''}</div>${withFilters ? filters() : ''}`;
const scope = () => isTeamView() ? 'Toda a equipe' : viewed()?.id === ui.userId ? 'Sua agenda' : `Agenda de ${esc(viewed()?.name)}`;
const empty = (t: string, d: string, btn = '') => `<div class="empty"><b>${t}</b><p>${d}</p>${btn}</div>`;

/* ================= Dia ================= */
function meta(t: TaskItem, who: boolean): string {
  return `${who ? `<span class="who">${esc(firstName(userName(t.ownerId)))}</span>` : ''}<span class="cat">${icon(t.cat, 15)}${esc(catOf(t.cat).short)}</span>${t.carteira ? `<span>${esc(t.carteira)}</span>` : ''}${t.prio === 'alta' ? `<span class="hi">${icon('high', 14)}Alta</span>` : ''}`;
}
function row(t: TaskItem, iso: string, o: { who?: boolean; late?: boolean } = {}): string {
  const st = taskStatus(t, iso), id = esc(t.id);
  return `<li class="task ${st}" data-id="${id}">
    <button type="button" id="ck-${id}" class="ck" role="checkbox" aria-checked="${t.done}" data-a="toggle" aria-label="Concluir: ${esc(t.title)}"><i>${icon('check', 15)}</i></button>
    <span class="tm">${o.late ? `<b>${esc(fmtShort(iso))}</b>` : t.start ? `<b>${esc(t.start)}</b>${t.end ? `<small>${esc(t.end)}</small>` : ''}` : '<small>Sem hora</small>'}</span>
    <button type="button" id="ed-${id}" class="tt" data-a="edit"><b>${esc(t.title)}</b><span class="mt">${meta(t, !!o.who)}</span>${t.notes ? `<span class="nt">${esc(t.notes)}</span>` : ''}</button>
    <span class="ra">${o.late ? `<button type="button" class="btn sm" data-a="to-today">Trazer para hoje</button>` : `${st === 'late' ? '<span class="tag late">Atrasada</span>' : ''}${t.done ? '' : ibtn('postpone', 'next', 'Adiar para o próximo dia útil')}${ibtn('del', 'trash', 'Excluir')}`}</span>
  </li>`;
}

export function quickChips(): string {
  if (!ui.quick.trim()) return `<span class="mut">Exemplo: Reunião com a GM amanhã das 14h às 15h !alta${isLeader() ? ' @bruno' : ''}</span>`;
  const q = quickParse();
  return [
    ['day', fmtShort(q.date)], ['hora-operacional', q.start ? q.start + (q.end ? ` às ${q.end}` : '') : 'Sem hora'], [q.cat, catOf(q.cat).label],
    ['tag', q.carteira || 'Sem carteira'], ...(q.prio !== 'media' ? [['high', 'Prioridade ' + q.prio.replace('media', 'média')]] : []), ...(isLeader() ? [['user', firstName(userName(q.ownerId))]] : [])
  ].map(([i, l]) => `<span class="chip">${icon(i, 15)}${esc(l)}</span>`).join('');
}
export const quickParse = () => parseQuick(ui.quick, { date: ui.date, today: todayISO(), ownerId: viewed()?.id || ui.userId!, carteiras: data.carteiras, users: isLeader() ? users() : [] });

function daily(): string {
  const iso = ui.date, h = todayISO(), team = isTeamView(), list = tasksOn(iso).sort(byTime), v = viewed();
  const done = list.filter(t => t.done).length, late = iso === h ? lateTasks() : [];
  const mon = mondayOf(iso);
  const strip = DIAS.map((d, i) => {
    const day = addDays(mon, i), ts = tasksOn(day), dn = ts.filter(t => t.done).length;
    return `<button type="button" id="d-${day}" class="wd ${day === h ? 'hoje' : ''}" data-a="day" data-v="${day}" ${day === iso ? 'aria-current="date"' : ''} aria-label="${esc(fmtLong(day))}, ${ts.length ? `${dn} de ${plural(ts.length, 'tarefa')} concluídas` : 'sem tarefas'}"><small>${day === h ? 'hoje' : d}</small><b>${+day.slice(8)}</b><span>${ts.length ? `${dn}/${ts.length}` : '–'}</span></button>`;
  }).join('');
  const hol = holidayNameOf(iso);

  let agenda: string;
  if (!list.length) agenda = empty(hol ? `Feriado: ${esc(hol)}` : 'Nenhuma tarefa neste dia', ui.carteira || ui.cat ? 'Há filtros ativos. Limpe para ver a agenda completa.' : 'Escreva a primeira no campo acima ou abra o formulário.', `<button type="button" class="btn" data-a="new">${icon('plus', 18)}Nova tarefa</button>`);
  else if (team) agenda = users().filter(u => list.some(t => t.ownerId === u.id)).map(u => {
    const ts = list.filter(t => t.ownerId === u.id), ho = horaOp(u.id, iso, durationMin).total;
    return `<section class="grp"><button type="button" class="gh" data-a="person" data-v="${esc(u.id)}" title="Abrir a agenda de ${esc(u.name)}">${avatar(u)}<b>${esc(u.name)}</b><span class="mut">${ts.filter(t => t.done).length} de ${ts.length} concluídas${u.role === 'leader' ? '' : ` · Operacional ${fmtDur(ho)} de 2h`}</span>${icon('right', 16)}</button><ul class="tasks">${ts.map(t => row(t, iso)).join('')}</ul></section>`;
  }).join('');
  else agenda = `<ul class="tasks">${list.map(t => row(t, iso)).join('')}</ul>`;

  const plans = data.planned.filter(t => visible(t) && !t.done && t.date <= iso && ((t.endDate || t.date) >= iso || iso === h)).sort((a, b) => (a.endDate || a.date).localeCompare(b.endDate || b.date));
  const mins = list.reduce((a, t) => a + durationMin(t), 0);
  const showLate = ui.allLate ? late : late.slice(0, 3);
  const mine = iso === h && v?.id === ui.userId, title = mine ? `${greet()}, ${firstName(me()!.name)}` : fmtLong(iso);

  return `${head(title, `${mine ? `Hoje, ${fmtLong(iso).toLowerCase()}` : iso === h ? 'Hoje' : iso < h ? 'Dia passado' : 'Dia futuro'}. ${scope()}.${hol && list.length ? ` Feriado: ${esc(hol)}.` : ''}`, `<button type="button" class="btn red" id="novo" data-a="new">${icon('plus', 18)}<span>Nova tarefa</span></button>`)}
  <div class="week">${ibtn('week-1', 'left', 'Semana anterior')}<div class="days">${strip}</div>${ibtn('week1', 'right', 'Próxima semana')}${iso !== h ? '<button type="button" class="btn sm" data-a="today">Ir para hoje</button>' : ''}</div>
  <div class="cols">
    <div>
      <form class="quick" id="quick-form"><label for="quick" class="vh">Adicionar tarefa rápida</label>${icon('plus')}<input id="quick" autocomplete="off" maxlength="160" placeholder="O que precisa ser feito?" value="${esc(ui.quick)}"><button class="btn sm" id="quick-go">Adicionar</button><div class="chips" id="chips">${quickChips()}</div></form>
      ${late.length ? `<section class="card atraso"><div class="sh"><h2>${icon('late')}${plural(late.length, 'tarefa atrasada', 'tarefas atrasadas')}</h2>${v && late.length > 1 ? '<button type="button" class="lk" data-a="all-today">Trazer todas para hoje</button>' : ''}</div><ul class="tasks">${showLate.map(({ iso: i, t }) => row(t, i, { late: true, who: team })).join('')}</ul>${late.length > 3 ? `<button type="button" class="lk more" data-a="all-late">${ui.allLate ? 'Mostrar menos' : `Ver mais ${late.length - 3}`}</button>` : ''}</section>` : ''}
      <section><div class="sh"><h2>Agenda do dia</h2><span class="mut">${list.length ? `${plural(list.length, 'tarefa')}${mins ? `, ${fmtDur(mins)}` : ''}` : ''}</span></div>${agenda}</section>
    </div>
    <aside class="rail">
      <section class="card"><h2>Andamento</h2><p class="big">${done}<small> de ${plural(list.length, 'concluída')}</small></p>${bar(pct(done, list.length), `${pct(done, list.length)}% concluído`)}${team ? teamHo(iso) : v && v.role !== 'leader' ? hoBox(v, iso) : ''}</section>
      <section class="card"><h2>Prazos em andamento</h2>${plans.length ? `<ul class="mini-l">${plans.slice(0, 5).map(t => `<li><button type="button" data-a="edit-plan" data-v="${esc(t.id)}"><b>${esc(t.title)}</b><small class="${planStatus(t) === 'late' ? 'late' : ''}">${team ? esc(firstName(userName(t.ownerId))) + '. ' : ''}${due(t)}</small></button></li>`).join('')}</ul>` : '<p class="mut">Nenhum prazo aberto nesta data.</p>'}<button type="button" class="lk" data-a="tab" data-v="planned">Ver todos os prazos</button></section>
      ${miniCal()}
    </aside>
  </div>`;
}

function hoBox(u: UserProfile, iso: string): string {
  const { ho, ac, total } = horaOp(u.id, iso, durationMin), ok = total >= HORA_OPERACIONAL_MIN;
  return `<div class="ho"><div class="sh"><h3>Meta operacional</h3><b>${fmtDur(total)} de 2h</b></div>${bar(total / HORA_OPERACIONAL_MIN * 100, `${fmtDur(total)} de 2h`)}<p class="mut">${ok ? `Meta atingida.` : `Faltam ${fmtDur(HORA_OPERACIONAL_MIN - total)}.`} Hora operacional ${fmtDur(ho)}, acompanhamento ${fmtDur(ac)}.</p></div>`;
}
function teamHo(iso: string): string {
  const m = users().filter(u => u.role !== 'leader'), ok = m.filter(u => horaOp(u.id, iso, durationMin).total >= HORA_OPERACIONAL_MIN);
  const miss = m.filter(u => !ok.includes(u));
  return `<div class="ho"><div class="sh"><h3>Meta operacional</h3><b>${ok.length} de ${m.length} pessoas</b></div>${bar(pct(ok.length, m.length), `${ok.length} de ${m.length}`)}<p class="mut">${miss.length ? `Abaixo de 2h: ${esc(miss.map(u => firstName(u.name)).join(', '))}.` : 'Todos com 2h ou mais planejadas.'}</p></div>`;
}

function grid(): string[] {
  const { year, month } = ui.cal, first = mondayOf(isoOf(new Date(year, month, 1))), last = isoOf(new Date(year, month + 1, 0)), out: string[] = [];
  for (let d = first; d <= last || out.length % 7; d = addDays(d, 1)) out.push(d);
  return out;
}
function miniCal(): string {
  const h = todayISO();
  return `<section class="card cal"><div class="sh"><h2>${fmtMonth(ui.cal.year, ui.cal.month)}</h2><span>${ibtn('cal-1', 'left', 'Mês anterior')}${ibtn('cal1', 'right', 'Próximo mês')}</span></div><div class="cg">${DIAS.map(d => `<small>${d[0].toUpperCase()}</small>`).join('')}${grid().map(d => {
    const ts = tasksOn(d), l = ts.some(t => taskStatus(t, d) === 'late'), hol = holidayNameOf(d);
    return `<button type="button" id="c-${d}" data-a="day" data-v="${d}" class="${+d.slice(5, 7) - 1 !== ui.cal.month ? 'out' : ''} ${d === h ? 'hoje' : ''} ${ts.length ? 'has' : ''} ${l ? 'late' : ''} ${hol ? 'hol' : ''}" ${d === ui.date ? 'aria-current="date"' : ''} aria-label="${esc(fmtLong(d))}, ${plural(ts.length, 'tarefa')}${l ? ', com atraso' : ''}${hol ? ', feriado ' + esc(hol) : ''}">${+d.slice(8)}</button>`;
  }).join('')}</div></section>`;
}

/* ================= Mês ================= */
function month(): string {
  const h = todayISO(), team = isTeamView(), g = grid();
  const total = g.filter(d => +d.slice(5, 7) - 1 === ui.cal.month).reduce((a, d) => a + tasksOn(d).length, 0);
  return `${head(fmtMonth(ui.cal.year, ui.cal.month), `${scope()}. ${plural(total, 'tarefa')} no mês. Clique em um dia para ver os detalhes.`, `<span class="seg">${ibtn('cal-1', 'left', 'Mês anterior')}<button type="button" class="btn sm" data-a="cal-today">Hoje</button>${ibtn('cal1', 'right', 'Próximo mês')}</span>`)}
  <div class="mg"><div class="mw">${DIAS.map(d => `<span>${d}</span>`).join('')}</div>${g.map(d => {
    const ts = tasksOn(d).sort(byTime), out = +d.slice(5, 7) - 1 !== ui.cal.month, hol = holidayNameOf(d), l = ts.filter(t => taskStatus(t, d) === 'late').length;
    const inside = team
      ? users().map(u => [u, ts.filter(t => t.ownerId === u.id)] as const).filter(([, a]) => a.length).map(([u, a]) => `<button type="button" class="mp" data-a="person-day" data-v="${esc(u.id)}" data-d="${d}" data-tip aria-label="${esc(u.name)}, ${plural(a.length, 'tarefa')}">${avatar(u, 'xs')}<span>${esc(firstName(u.name))}</span><b>${a.length}</b></button>`).join('')
      : ts.slice(0, 3).map(t => `<span class="mt1 ${taskStatus(t, d)}">${icon(t.cat, 14)}<span>${esc(t.title)}</span></span>`).join('') + (ts.length > 3 ? `<small class="mut">Mais ${ts.length - 3}</small>` : '');
    return `<div class="md ${out ? 'out' : ''} ${d === h ? 'hoje' : ''} ${ts.length ? 'has' : ''}" data-a="open-detail" data-v="${d}"><div class="mh"><button type="button" id="m-${d}" class="dn" data-a="open-detail" data-v="${d}" aria-label="${esc(fmtLong(d))}, ${plural(ts.length, 'tarefa')}">${+d.slice(8)}</button>${l ? `<span class="tag late" title="${plural(l, 'atrasada')}">${l}<span class="vh"> atrasadas</span></span>` : ''}<span class="cnt">${ts.length || ''}</span>${ibtn('new-on', 'plus', `Nova tarefa em ${fmtDM(d)}`, `data-v="${d}"`)}</div>${hol ? `<small class="hol">${esc(hol)}</small>` : ''}<div class="mi">${inside}</div></div>`;
  }).join('')}</div>`;
}
export function dayDetail(iso: string): string {
  const ts = tasksOn(iso).sort(byTime);
  return ts.length ? `<ul class="tasks">${ts.map(t => row(t, iso, { who: isTeamView() })).join('')}</ul>` : empty('Nenhuma tarefa neste dia', 'Inclua a primeira pelo botão abaixo.');
}
export function tip(uidv: string, iso: string): string {
  const ts = tasksOn(iso).filter(t => t.ownerId === uidv).sort(byTime);
  return `<b>${esc(userName(uidv))}</b><small>${esc(fmtShort(iso))}. ${ts.filter(t => t.done).length} de ${ts.length} concluídas, ${fmtDur(ts.reduce((a, t) => a + durationMin(t), 0))}</small><ul>${ts.slice(0, 8).map(t => `<li class="${t.done ? 'done' : ''}"><i>${esc(t.start || '--:--')}</i>${esc(t.title)}</li>`).join('')}</ul>${ts.length > 8 ? `<small>Mais ${ts.length - 8}</small>` : ''}`;
}

/* ================= Prazos (tarefas planejadas) ================= */
export const planStatus = (t: PlannedTaskItem) => taskStatus(t, t.endDate || t.date);
function due(t: PlannedTaskItem): string {
  const end = t.endDate || t.date, n = daysBetween(todayISO(), end);
  return n < 0 ? `Venceu há ${plural(-n, 'dia')}` : n === 0 ? 'Vence hoje' : n === 1 ? 'Vence amanhã' : `Vence em ${n} dias`;
}
function planned(): string {
  const all = data.planned.filter(visible).sort((a, b) => (a.endDate || a.date).localeCompare(b.endDate || b.date));
  const by = { all, pending: all.filter(t => planStatus(t) === 'pending'), late: all.filter(t => planStatus(t) === 'late'), done: all.filter(t => t.done) };
  const h = todayISO(), sun = addDays(mondayOf(h), 6), list = by[ui.plannedFilter];
  const groups: [string, PlannedTaskItem[]][] = [
    ['Vencidos', list.filter(t => planStatus(t) === 'late')],
    ['Vencem nesta semana', list.filter(t => planStatus(t) === 'pending' && (t.endDate || t.date) <= sun)],
    ['Mais adiante', list.filter(t => planStatus(t) === 'pending' && (t.endDate || t.date) > sun)],
    ['Finalizados', list.filter(t => t.done).reverse()]];
  return `${head('Prazos', `Tarefas planejadas com início e fim, da mais urgente à mais distante. ${scope()}.`, `<button type="button" class="btn red" id="novo" data-a="new-plan">${icon('plus', 18)}<span>Novo prazo</span></button>`)}
  <div class="tabs" role="group" aria-label="Situação">${([['all', 'Todos'], ['pending', 'Pendentes'], ['late', 'Vencidos'], ['done', 'Finalizados']] as const).map(([k, l]) => `<button type="button" id="pf-${k}" data-a="pf" data-v="${k}" aria-pressed="${ui.plannedFilter === k}">${l} <span>${by[k].length}</span></button>`).join('')}</div>
  ${list.length ? groups.filter(g => g[1].length).map(([n, ts]) => `<section class="pg"><h2>${n}</h2><ul class="tasks">${ts.map(t => `<li class="task ${planStatus(t)}" data-id="${esc(t.id)}" data-plan>
    <button type="button" id="ck-${esc(t.id)}" class="ck" role="checkbox" aria-checked="${t.done}" data-a="toggle" aria-label="Finalizar: ${esc(t.title)}"><i>${icon('check', 15)}</i></button>
    <button type="button" id="ed-${esc(t.id)}" class="tt" data-a="edit"><b>${esc(t.title)}</b><span class="mt">${meta(t, isTeamView())}</span>${t.notes ? `<span class="nt">${esc(t.notes)}</span>` : ''}</button>
    <span class="dl"><b>${t.done ? 'Finalizado' : due(t)}</b><small>${fmtBR(t.date)}${t.endDate && t.endDate !== t.date ? ` a ${fmtBR(t.endDate)}` : ''}</small></span>
    <span class="ra">${ibtn('del', 'trash', 'Excluir')}</span></li>`).join('')}</ul></section>`).join('') : empty('Nenhum prazo aqui', ui.plannedFilter === 'all' ? 'Cadastre entregas que levam mais de um dia, como apostilas e turmas.' : 'Troque a situação acima para ver outros prazos.')}`;
}

/* ================= Painel ================= */
export function periodRange(): [string, string, string] {
  if (ui.period === 'week') { const a = mondayOf(ui.periodRef), b = addDays(a, 6); return [a, b, `${fmtDM(a)} a ${fmtDM(b)}`]; }
  const d = dateOf(ui.periodRef), y = d.getFullYear(), m = d.getMonth();
  return [isoOf(new Date(y, m, 1)), isoOf(new Date(y, m + 1, 0)), fmtMonth(y, m)];
}
function dashboard(): string {
  const [a, b, label] = periodRange(), h = todayISO(), all = allTasks().filter(({ t }) => visible(t)), inP = all.filter(({ iso }) => iso >= a && iso <= b);
  const done = inP.filter(x => x.t.done).length, late = all.filter(({ iso, t }) => taskStatus(t, iso) === 'late').length, mins = inP.reduce((s, x) => s + durationMin(x.t), 0);
  const due = inP.filter(x => x.iso <= h).length, doneDue = inP.filter(x => x.iso <= h && x.t.done).length;
  const agg = (key: (t: TaskItem) => string) => {
    const m = new Map<string, { n: number; d: number; m: number }>();
    for (const { t } of inP) { const k = key(t), e = m.get(k) || { n: 0, d: 0, m: 0 }; e.n++; if (t.done) e.d++; e.m += durationMin(t); m.set(k, e); }
    return [...m].sort((x, y) => y[1].m - x[1].m || y[1].n - x[1].n);
  };
  const table = (title: string, first: string, rows: ReturnType<typeof agg>, name: (k: string) => string) => `<section class="card"><h2>${title}</h2><div class="scroll"><table><thead><tr><th>${first}</th><th class="r">Tarefas</th><th class="r">Concluídas</th><th class="r">Tempo</th><th>Parte do tempo</th></tr></thead><tbody>${rows.map(([k, e]) => { const p = mins ? e.m / mins * 100 : e.n / inP.length * 100; return `<tr><td>${name(k)}</td><td class="r">${e.n}</td><td class="r">${e.d}</td><td class="r">${fmtDur(e.m)}</td><td class="pb">${bar(p, `${Math.round(p)}%`)}<b>${Math.round(p)}%</b></td></tr>`; }).join('')}</tbody></table></div></section>`;
  return `${head('Painel', `${scope()}. ${label}.`, `<span class="seg"><span class="tabs sm" role="group" aria-label="Período"><button type="button" id="p-week" data-a="period" data-v="week" aria-pressed="${ui.period === 'week'}">Semana</button><button type="button" id="p-month" data-a="period" data-v="month" aria-pressed="${ui.period === 'month'}">Mês</button></span>${ibtn('per-1', 'left', 'Período anterior')}<button type="button" class="btn sm" data-a="per0">Atual</button>${ibtn('per1', 'right', 'Próximo período')}</span>`)}
  <div class="kpis"><div><h2>Realizadas</h2><p class="big">${done}<small> de ${inP.length}</small></p><p class="mut">No período escolhido</p></div>
  <div><h2>Conclusão até hoje</h2><p class="big">${pct(doneDue, due)}<small>%</small></p><p class="mut">${doneDue} de ${due} com data até hoje</p></div>
  <div><h2>Tempo planejado</h2><p class="big">${fmtDur(mins)}</p><p class="mut">Soma das tarefas com início e fim</p></div>
  <button type="button" data-a="see-late" class="${late ? 'alerta' : ''}"><h2>Atrasadas</h2><p class="big">${late}</p><p class="mut">${late ? 'De qualquer data. Abrir para resolver' : 'Nada pendente de dias anteriores'}</p></button></div>
  ${inP.length ? table('Tempo por categoria', 'Categoria', agg(t => t.cat), k => `<span class="cat">${icon(k, 18)}${esc(catOf(k).label)}</span>`) + table('Tempo por carteira', 'Carteira', agg(t => t.carteira), k => esc(k || 'Sem carteira')) : empty('Sem tarefas neste período', 'Escolha outro período ou limpe os filtros.')}`;
}

/* ================= Equipe ================= */
function team(): string {
  const h = todayISO(), all = allTasks(), late = all.filter(({ iso, t }) => taskStatus(t, iso) === 'late').length;
  const cats = Object.entries(all.reduce((m, { t }) => { (m[t.cat] ||= [0, 0])[0]++; m[t.cat][1] += durationMin(t); return m; }, {} as Record<string, number[]>)).sort((a, b) => b[1][0] - a[1][0]).slice(0, 3);
  const line = (u: UserProfile) => {
    const c = { done: 0, late: 0, pending: 0 };
    all.forEach(({ iso, t }) => { if (t.ownerId === u.id) c[taskStatus(t, iso)]++; });
    const ho = horaOp(u.id, h, durationMin).total, mine = u.id === ui.userId;
    return { late: c.late, html: `<li class="person"><button type="button" class="pn" data-a="person" data-v="${esc(u.id)}" title="Abrir agenda">${avatar(u, 'lg')}<span><b>${esc(u.name)}${mine ? ' <em>Você</em>' : ''}</b><small>${esc(u.cargo || (u.role === 'leader' ? 'Líder' : 'Membro'))}${u.email ? ` · ${esc(u.email)}` : ''}</small>${u.carteiras.length ? `<small>${esc(u.carteiras.join(', '))}</small>` : ''}</span></button>
      <div class="ph">${u.role === 'leader' ? '' : `<small>Meta hoje: <b>${fmtDur(ho)} de 2h</b></small>${bar(ho / HORA_OPERACIONAL_MIN * 100, `${fmtDur(ho)} de 2h`)}`}</div>
      <dl><div><dt>Realizadas</dt><dd>${c.done}</dd></div><div><dt>Pendentes</dt><dd>${c.pending}</dd></div><div class="${c.late ? 'late' : ''}"><dt>Atrasadas</dt><dd>${c.late}</dd></div></dl>
      <span class="ra">${mine ? ibtn('profile', 'edit', 'Editar meu perfil') : ibtn('edit-user', 'edit', `Editar ${u.name}`, `data-v="${esc(u.id)}"`) + ibtn('del-user', 'trash', `Remover ${u.name}`, `data-v="${esc(u.id)}"`)}</span></li>` };
  };
  const sec = (n: string, us: UserProfile[]) => us.length ? `<section class="pg"><h2>${n} <span class="mut">${us.length}</span></h2><ul class="people">${us.map(line).sort((a, b) => b.late - a.late).map(x => x.html).join('')}</ul></section>` : '';
  return `${head('Equipe', `${plural(users().length, 'pessoa')}. Quem tem mais atrasos aparece primeiro.`, `<button type="button" class="btn" data-a="carteiras">${icon('tag', 18)}Carteiras</button><button type="button" class="btn red" id="novo" data-a="new-user">${icon('plus', 18)}<span>Adicionar pessoa</span></button>`, false)}
  <div class="kpis two"><button type="button" data-a="team-late" class="${late ? 'alerta' : ''}"><h2>Tarefas atrasadas</h2><p class="big">${late}</p><p class="mut">${late ? 'Em toda a equipe. Abrir a lista' : 'Nenhuma em toda a equipe'}</p></button>
  <div><h2>Onde a equipe mais atua</h2><ul class="top3">${cats.map(([k, [n, m]]) => `<li><span class="cat">${icon(k, 18)}${esc(catOf(k).label)}</span><b>${plural(n, 'tarefa')}, ${fmtDur(m)}</b></li>`).join('') || '<li class="mut">Nenhuma tarefa cadastrada.</li>'}</ul></div></div>
  ${sec('Membros', users().filter(u => u.role !== 'leader'))}${sec('Líderes', users().filter(u => u.role === 'leader'))}`;
}

/* ================= Ajustes ================= */
function settings(): string {
  const it = (a: string, ic: string, t: string, d: string) => `<li><button type="button" data-a="${a}" id="s-${a}">${icon(ic, 22)}<span><b>${t}</b><small>${d}</small></span>${icon('right', 16)}</button></li>`;
  const dark = document.documentElement.dataset.theme === 'dark', L = isLeader();
  return `${head('Ajustes', 'Dados, equipe e preferências da sua conta.', '', false)}<div class="sets">
  <section><h2>Dados</h2><ul>${it('import', 'import', 'Importar cronograma', 'Planilha Excel ou CSV, com conferência antes de gravar')}${L ? it('export', 'export', 'Exportar cronogramas', 'Planilha .xlsx da equipe ou de uma pessoa') : ''}</ul></section>
  ${L ? `<section><h2>Equipe</h2><ul><li class="only-m2">${it('go-team', 'team', 'Ver equipe', 'Situação de cada pessoa').slice(4, -5)}</li>${it('new-user', 'user', 'Adicionar pessoa', 'Novo membro ou líder')}${it('carteiras', 'tag', 'Gerenciar carteiras', 'Lista usada por toda a equipe')}</ul></section>` : ''}
  <section><h2>Sua conta</h2><ul>${it('profile', 'user', 'Meu perfil', 'Foto, cargo, e-mail e carteiras')}${it('password', 'key', 'Alterar senha', 'Pede a senha atual')}${it('theme', 'theme', dark ? 'Usar modo claro' : 'Usar modo escuro', 'Vale só para este navegador')}${it('logout', 'exit', 'Sair', 'Encerra o acesso neste navegador')}</ul></section></div>`;
}

/* ================= Entrada ================= */
export const login = { step: 'name' as 'name' | 'pwd' | 'setup' | 'wait', userId: '', error: '', name: '' };
export function loginView(): string {
  const u = data.users[login.userId], err = login.error ? `<p class="err" role="alert">${esc(login.error)}</p>` : '';
  const who = u ? `<div class="lw">${avatar(u, 'lg')}<span><b>${esc(u.name)}</b><small>${esc(u.cargo || (u.role === 'leader' ? 'Líder' : 'Membro'))}</small></span><button type="button" class="lk" data-a="login-back">Trocar</button></div>` : '';
  const form = login.step === 'name' ? `<label class="f"><span>Nome e sobrenome</span><input id="l-name" autocomplete="username" value="${esc(login.name)}" required></label>${err}<button class="btn red wide">Continuar</button>`
    : login.step === 'pwd' ? `${who}<label class="f"><span>Senha</span><input type="password" id="l-pwd" autocomplete="current-password" required></label>${err}<button class="btn red wide">Entrar</button><button type="button" class="lk" data-a="forgot">Esqueci minha senha</button>`
    : login.step === 'setup' ? `${who}<p class="mut">Primeiro acesso. Crie a senha que você vai usar daqui em diante.</p><label class="f"><span>Nova senha (mínimo de 4 caracteres)</span><input type="password" id="l-new" autocomplete="new-password" minlength="4" required></label><label class="f"><span>Repita a senha</span><input type="password" id="l-new2" autocomplete="new-password" required></label>${err}<button class="btn red wide">Criar senha e entrar</button>`
    : `<p class="mut" role="status">Conectando ao banco de dados…</p>`;
  return `<div class="login"><div class="lp"><div class="brand xl">${crono(56)}<h1>Cronoplano</h1></div><p class="mut">O dia da equipe de Qualidade & Treinamento, organizado em um só lugar.</p><form id="login-form">${form}</form>
  ${TESTE ? `<div class="demo"><b>Versão de teste</b><p>Dados fictícios. Entre direto em um dos perfis ou digite o nome com a senha 1234.</p><button type="button" class="btn" data-a="demo" data-v="bruno-lima">Entrar como membro</button><button type="button" class="btn" data-a="demo" data-v="helena-prado">Entrar como líder</button></div>` : ''}</div>
  <div class="lr">${logoEscuro}${balao}</div></div>`;
}

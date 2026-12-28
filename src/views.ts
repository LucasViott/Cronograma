import { TESTE } from './config';
import { CATEGORIES, HORA_OPERACIONAL_MIN, holidayNameOf } from './constants';
import { avatar, addDays, byTime, cap, catOf, dateOf, daysBetween, durationMin, esc, firstName, fmtBR, fmtDM, fmtDur, fmtLong, fmtMonth, fmtShort, fmtStamp, isoOf, isWeekend, weekStart, plural, taskStatus, timeToMin, todayISO } from './utils';
import { balao, crono, icon, logo, logoEscuro, logoMini } from './icons';
import { bar, columns, donut, hint, ranks, ring, trend, type Slice } from './charts';
import { parseQuick } from './quick';
import { allTasks, data, findPlanned, findTask, horaOp, isLeader, isTeamView, lateTasks, me, sync, tasksOn, ui, userName, users, viewed, visible } from './store';
import type { PlannedTaskItem, TaskItem, UserProfile } from './types';

const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const ibtn = (a: string, ic: string, label: string, extra = '') => `<button type="button" class="ib" data-a="${a}" aria-label="${esc(label)}" title="${esc(label)}" ${extra}>${icon(ic, 18)}</button>`;
const pct = (a: number, b: number) => b ? Math.round(a / b * 100) : 0;
export const isWorkday = (iso: string) => { const d = dateOf(iso).getDay(); return d > 0 && d < 6 && !holidayNameOf(iso); };
export const greet = () => { const h = new Date().getHours(); return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'; };

/* ================= Estrutura ================= */
const NAV: [string, string, string][] = [['daily', 'day', 'Dia'], ['week', 'week', 'Semana'], ['month', 'month', 'Mês'], ['planned', 'planned', 'Prazos'], ['dashboard', 'dashboard', 'Painel'], ['team', 'team', 'Equipe'], ['settings', 'settings', 'Ajustes']];

const planLate = () => data.planned.filter(t => t.ownerId && planStatus(t) === 'late' && visibleScope(t)).length;
const visibleScope = (t: TaskItem) => { const v = viewed(); return v ? t.ownerId === v.id : isLeader(); };

export function shell(): string {
  const u = me()!;
  const st = { ok: ['cloud', 'Tudo salvo'], saving: ['cloud', 'Salvando'], offline: ['off', 'Sem conexão'], local: ['cloud', 'Salvo no navegador'] }[sync.status];
  const unread = data.notifications.filter(n => n.userId === u.id && !n.seen).length;
  const nl = planLate();
  const nav = NAV.filter(([k]) => (k !== 'team' && k !== 'week') || isLeader()).map(([k, ic, l]) =>
    `<button type="button" id="nav-${k}" class="nav nav-${k}" data-a="tab" data-v="${k}" ${ui.tab === k ? 'aria-current="page"' : ''} title="${l}">${ui.tab === k ? '<i class="pill"></i>' : ''}${icon(ic)}<span>${l}</span>${k === 'planned' && nl ? `<b class="n" title="${plural(nl, 'prazo vencido', 'prazos vencidos')}">${nl}</b>` : ''}</button>`).join('');
  const view = ({ daily, week, month, planned, dashboard, team, settings } as Record<string, () => string>)[ui.tab]();
  return `<div class="shell ${ui.collapsed ? 'mini' : ''}">
    <aside class="side">
      <div class="brand">${crono(38)}<span>Cronoplano<small>Planejamento da equipe</small></span><button type="button" class="ib fold" id="fold" data-a="fold" aria-expanded="${!ui.collapsed}" aria-label="${ui.collapsed ? 'Expandir menu' : 'Recolher menu'}" title="${ui.collapsed ? 'Expandir menu' : 'Recolher menu'}">${icon('left', 16)}</button></div>
      <nav aria-label="Principal">${nav}</nav>
      <div class="sig">${ui.collapsed ? logoMini : logo()}</div>
    </aside>
    <div class="body">
      <header class="top">
        ${TESTE ? `<span class="teste" title="Pessoas e tarefas fictícias, gravadas só neste navegador"><span>Versão de teste</span><button type="button" data-a="reset">Recomeçar dados</button></span>` : ''}
        <button type="button" id="sync" class="sync ${sync.status}" data-a="save" title="O salvamento é automático. Clique para salvar agora.">${icon(st[0], 18)}<span aria-live="polite">${st[1]}</span></button>
        <button type="button" id="bell" class="ib bell" data-a="bell" aria-expanded="${ui.bell}" aria-label="Avisos${unread ? `, ${plural(unread, 'novo')}` : ''}">${icon('bell')}${unread ? `<b class="n">${unread > 9 ? '9+' : unread}</b>` : ''}</button>
        <button type="button" id="perfil" class="me" data-a="profile" aria-label="Meu perfil" title="Meu perfil">${avatar(u)}<span><b>${esc(firstName(u.name))}</b><small>${u.role === 'leader' ? 'Líder' : 'Membro'}</small></span></button>
        ${ui.bell ? bell(u) : ''}
      </header>
      <main id="main" class="v-${ui.tab}">${sync.bytes > 800000 && isLeader() ? `<p class="note warn">${icon('late', 18)}O banco de dados está em ${Math.round(sync.bytes / 10485.76)}% do limite. Exporte e peça a migração antes que novos salvamentos falhem.</p>` : ''}${view}</main>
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
  const n = +!!ui.carteira + +!!ui.cat;
  return `${isLeader() ? `<label class="sel ${ui.viewId ? 'on' : ''}"><span class="vh">Ver agenda de</span><select id="f-user" data-c="user">${opt('', 'Toda a equipe', ui.viewId || '')}${users().map(u => opt(u.id, u.name, ui.viewId || '')).join('')}</select></label>` : ''}
  <span class="fw"><button type="button" class="btn ${n ? 'on' : ''}" id="filt" data-a="filt" aria-expanded="${ui.filt}">${icon('filter', 18)}<span>Filtros</span>${n ? `<b class="n">${n}</b>` : ''}</button>${ui.filt ? `<div class="pop fp" role="dialog" aria-label="Filtros">
    <label class="f"><span>Carteira</span><select id="f-car" data-c="carteira">${opt('', 'Todas as carteiras', ui.carteira)}${[...new Set([...data.carteiras, ...(ui.carteira ? [ui.carteira] : [])])].map(c => opt(c, c, ui.carteira)).join('')}</select></label>
    <label class="f"><span>Categoria</span><select id="f-cat" data-c="cat">${opt('', 'Todas as categorias', ui.cat)}${Object.entries(CATEGORIES).map(([k, c]) => opt(k, c.label, ui.cat)).join('')}</select></label>
    ${n ? '<button type="button" class="btn sm" data-a="clear">Limpar filtros</button>' : ''}</div>` : ''}</span>`;
}
const head = (title: string, sub: string, right = '', withFilters = true) => `<div class="head"><div><h1>${esc(title)}</h1><p class="mut">${sub}${withFilters && (ui.carteira || ui.cat) ? ` Filtro: ${esc([ui.carteira, ui.cat && catOf(ui.cat).label].filter(Boolean).join(', '))}.` : ''}</p></div><div class="acts">${withFilters ? filters() : ''}${right}</div></div>`;
const scope = () => isTeamView() ? 'Toda a equipe' : viewed()?.id === ui.userId ? 'Sua agenda' : `Agenda de ${esc(viewed()?.name)}`;
const empty = (t: string, d: string, btn = '') => `<div class="empty"><b>${t}</b><p>${d}</p>${btn}</div>`;

/* ================= Dia ================= */
function meta(t: TaskItem, who: boolean): string {
  return `${who ? `<span class="who">${esc(firstName(userName(t.ownerId)))}</span>` : ''}<span class="cat">${icon(t.cat, 15)}${esc(catOf(t.cat).short)}</span>${t.carteira ? `<span>${esc(t.carteira)}</span>` : ''}${t.prio === 'alta' ? `<span class="hi">${icon('high', 14)}Alta</span>` : ''}`;
}
function row(t: TaskItem, iso: string, o: { who?: boolean; late?: boolean; now?: boolean; next?: boolean } = {}): string {
  const st = taskStatus(t, iso), id = esc(t.id);
  return `<li class="task ${st} ${o.now ? 'next' : ''}" data-id="${id}" data-k="${id}">
    <button type="button" id="ck-${id}" class="ck" role="checkbox" aria-checked="${t.done}" data-a="toggle" aria-label="Concluir: ${esc(t.title)}"><i>${icon('check', 15)}</i></button>
    <button type="button" id="ed-${id}" class="tt" data-a="open-task" aria-haspopup="dialog"><span class="tm">${o.late ? esc(fmtShort(iso)) : t.start ? esc(t.start) : 'Livre'}</span><span class="tx"><b>${esc(t.title)}</b><span class="mt">${meta(t, !!o.who)}</span></span></button>
    <span class="ra">${o.late ? `<button type="button" class="btn sm" data-a="to-today">Trazer para hoje</button>` : `${o.now ? '<span class="tag soon">Agora</span>' : o.next ? '<span class="tag">A seguir</span>' : st === 'late' ? '<span class="tag late">Atrasada</span>' : ''}<span class="hv">${ibtn('edit', 'edit', 'Editar')}${t.done ? '' : ibtn('postpone', 'next', 'Adiar para o próximo dia útil')}</span>`}</span>
  </li>`;
}
/** Detalhe que abre no clique. As observações e as ações saem da lista e moram aqui. */
export function taskCard(id: string, plan: boolean): { title: string; body: string; foot: string } | null {
  const p = plan ? findPlanned(id) : null, f = plan ? null : findTask(id), t = p || f?.t;
  if (!t) return null;
  const iso = f?.iso || p!.endDate || p!.date, st = taskStatus(t, iso);
  const li = (ic: string, l: string, v: string) => `<li>${icon(ic)}<span><small>${l}</small>${v}</span></li>`;
  const when = p ? `${fmtBR(p.date)}${p.endDate && p.endDate !== p.date ? ` a ${fmtBR(p.endDate)}` : ''}` : fmtLong(iso);
  return { title: t.title, body: `<span class="st ${st}">${st === 'done' ? 'Concluída' : p ? due(p) : st === 'late' ? 'Atrasada' : iso === todayISO() ? 'Para hoje' : 'Pendente'}</span><ul class="det">${li('day', p ? 'Período' : 'Quando', when)}${t.start ? li('hora-operacional', 'Horário', `${t.start}${t.end ? ` às ${t.end} (${fmtDur(durationMin(t))})` : ''}`) : ''}${li(t.cat, 'Categoria', esc(catOf(t.cat).label))}${li('tag', 'Carteira', esc(t.carteira || 'Sem carteira'))}${li('high', 'Prioridade', { alta: 'Alta', media: 'Média', baixa: 'Baixa' }[t.prio])}${isLeader() ? li('user', 'Responsável', esc(userName(t.ownerId))) : ''}</ul>${t.notes ? `<p class="obs">${esc(t.notes)}</p>` : ''}`,
    foot: `${ibtn('del', 'trash', 'Excluir')}<span class="sp"></span>${!p && !t.done ? (iso < todayISO() ? '<button type="button" class="btn" data-a="to-today">Trazer para hoje</button>' : '<button type="button" class="btn" data-a="postpone">Adiar</button>') : ''}<button type="button" class="btn" data-a="edit">Editar</button><button type="button" class="btn red" data-a="toggle">${t.done ? 'Reabrir' : 'Concluir'}</button>` };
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

const openPlans = (iso: string) => data.planned.filter(t => visible(t) && !t.done && t.date <= iso && ((t.endDate || t.date) >= iso || iso === todayISO())).sort((a, b) => (a.endDate || a.date).localeCompare(b.endDate || b.date));
const stat = (a: string, cls: string, pic: string, big: string, label: string) => `<button type="button" id="st-${a}" class="stat ${cls}" data-a="${a}" aria-haspopup="dialog">${pic}<span><b>${big}</b><small>${label}</small></span></button>`;

/** O que está no horário, o que vem depois e o que já passou da hora. Sem fim informado, a tarefa conta como de 1 hora. */
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const span = (t: TaskItem) => { const a = timeToMin(t.start); return a === null ? null : [a, a + (durationMin(t) || 60)]; };
function moment(open: TaskItem[]) {
  const n = nowMin(), at = open.map(t => [t, span(t)] as const);
  const on = at.filter(([, s]) => s && s[0] <= n && n < s[1]).map(x => x[0]);
  return { cur: on[on.length - 1], also: on.length - 1, next: at.find(([, s]) => s && s[0] > n)?.[0] || open.find(t => !t.start), gone: at.filter(([, s]) => s && s[1] <= n).length };
}
const hours = (t: TaskItem) => t.start ? esc(t.start) + (t.end ? ` às ${esc(t.end)}` : '') : 'sem horário';
function slots(a: TaskItem[], iso: string): string {
  const open = a.filter(t => !t.done), h = todayISO(), n = nowMin();
  const box = (l: string, t: TaskItem | undefined, none: string, cls = '', extra = '') => `<span class="slot ${cls} ${t ? '' : 'off'}"><small><em>${l}</em>${t ? hours(t) : ''}</small><b>${t ? esc(t.title) : none}</b>${t ? `<span class="mt">${meta(t, false)}</span>${extra}` : ''}</span>`;
  if (iso !== h) return box(iso < h ? 'Ficou em aberto' : 'Primeira tarefa', open[0], a.length ? 'Tudo concluído' : 'Agenda livre') + box(iso < h ? 'Também em aberto' : 'Depois', open[1], 'Nada mais neste dia');
  const m = moment(open), s = m.cur && span(m.cur);
  return box('Tarefa atual', m.cur, 'Nenhuma neste horário', 'cur', s ? `${bar(Math.max(3, (n - s[0]) / (s[1] - s[0]) * 100), 'Tempo decorrido', 'sl' + m.cur!.id, 'rd')}<small>Faltam ${fmtDur(s[1] - n)}${m.also ? `. Mais ${m.also} no mesmo horário` : ''}</small>` : '')
    + box('A seguir', m.next, a.length && !open.length ? 'Dia concluído' : 'Nada mais hoje')
    + (m.gone ? `<span class="gone">${icon('late', 15)}${m.gone === 1 ? '1 passou do horário sem concluir' : `${m.gone} passaram do horário sem concluir`}</span>` : '');
}

function daily(): string {
  const iso = ui.date, h = todayISO(), isTeam = isTeamView(), list = tasksOn(iso).sort(byTime), v = viewed();
  const done = list.filter(t => t.done), open = list.filter(t => !t.done), late = lateTasks();
  const mon = weekStart(iso), hol = holidayNameOf(iso), plans = openPlans(iso), planL = plans.filter(t => planStatus(t) === 'late').length;
  const strip = DIAS.map((d, i) => {
    const day = addDays(mon, i), ts = tasksOn(day), dn = ts.filter(t => t.done).length;
    return `<button type="button" id="d-${day}" class="wd ${day === h ? 'hoje' : ''}" data-a="day" data-v="${day}" ${day === iso ? 'aria-current="date"' : ''} aria-label="${esc(fmtLong(day))}, ${ts.length ? `${dn} de ${plural(ts.length, 'tarefa')} concluídas` : 'sem tarefas'}"><small>${day === h ? 'hoje' : d}</small><b>${+day.slice(8)}</b>${ts.length ? bar(pct(dn, ts.length), `${dn} de ${ts.length}`, 'wd' + day) : '<span class="bar no"></span>'}</button>`;
  }).join('');

  // Meta: a da pessoa em horas; a da equipe em quantas pessoas chegaram às 2h.
  const mem = users().filter(u => u.role !== 'leader'), okM = mem.filter(u => horaOp(u.id, iso, durationMin).total >= HORA_OPERACIONAL_MIN).length, ho = v ? horaOp(v.id, iso, durationMin).total : 0;
  const stats = `<div class="stats">
    ${stat('pop-day', '', ring(pct(done.length, list.length), 'r-day', `${pct(done.length, list.length)}% concluído`, `${pct(done.length, list.length)}%`), `${done.length} de ${list.length}`, list.length === 1 ? 'tarefa concluída' : 'tarefas concluídas')}
    ${isTeam || v?.role !== 'leader' ? stat('pop-meta', '', ring(isTeam ? pct(okM, mem.length) : ho / HORA_OPERACIONAL_MIN * 100, 'r-meta', 'Meta operacional', icon('hora-operacional', 22)), isTeam ? `${okM} de ${mem.length}` : `${fmtDur(ho)} de 2h`, isTeam ? 'pessoas na meta operacional' : 'meta operacional') : ''}
    ${stat('pop-late', late.length ? 'hot' : '', `<span class="disc">${icon(late.length ? 'late' : 'check', 26)}</span>`, late.length ? String(late.length) : 'Em dia', late.length ? (late.length === 1 ? 'tarefa atrasada' : 'tarefas atrasadas') : 'nenhuma tarefa atrasada')}
    ${stat('pop-plans', '', `<span class="disc">${icon('planned', 26)}</span>`, plans.length ? plural(plans.length, 'prazo') : 'Sem prazos', planL ? `<em class="late">${plural(planL, 'vencido')}</em>` : plans.length ? due(plans[0]).toLowerCase() : 'nada em andamento')}
  </div>`;

  let agenda: string;
  if (isTeam) agenda = `<div class="crew">${users().sort((a, b) => +(a.role === 'leader') - +(b.role === 'leader')).map(u => [u, list.filter(t => t.ownerId === u.id)] as const).filter(([u, a]) => a.length || (u.role !== 'leader' && !ui.carteira && !ui.cat)).map(([u, a]) => {
    const dn = a.filter(t => t.done).length;
    return `<button type="button" class="grp" id="g-${esc(u.id)}" data-k="g-${esc(u.id)}" data-a="pop-person" data-v="${esc(u.id)}" aria-haspopup="dialog"><span class="gt">${avatar(u, 'lg')}<span><b>${esc(u.name)}</b><small>${a.length ? `${dn} de ${a.length} concluídas` : 'Sem tarefas neste dia'}</small></span>${ring(pct(dn, a.length), 'g' + u.id, `${pct(dn, a.length)}%`, `${pct(dn, a.length)}%`, 48)}</span>${slots(a, iso)}</button>`;
  }).join('') || empty('Nenhuma tarefa neste dia', 'Há filtros ativos. Limpe para ver a agenda completa.')}</div>`;
  else if (!list.length) agenda = empty(hol ? `Feriado: ${esc(hol)}` : 'Nenhuma tarefa neste dia', ui.carteira || ui.cat ? 'Há filtros ativos. Limpe para ver a agenda completa.' : 'Escreva a primeira no campo acima.', '');
  else {
    const part = (t: TaskItem) => !t.start ? 'Sem horário' : t.start < '12:00' ? 'Manhã' : t.start < '18:00' ? 'Tarde' : 'Noite';
    const show = !open.length || ui.showDone, mo = iso === h ? moment(open) : null;
    agenda = `${['Manhã', 'Tarde', 'Noite', 'Sem horário'].map(p => [p, open.filter(t => part(t) === p)] as const).filter(x => x[1].length).map(([p, a]) => `<section class="part"><h2>${p}</h2><ul class="tasks">${a.map(t => row(t, iso, { now: t === mo?.cur, next: t === mo?.next })).join('')}</ul></section>`).join('')}
    ${done.length ? `<section class="part fin"><button type="button" class="dt" id="show-done" data-a="show-done" aria-expanded="${show}">${icon('down', 16)}${plural(done.length, 'concluída')}</button>${show ? `<ul class="tasks">${done.map(t => row(t, iso)).join('')}</ul>` : ''}</section>` : ''}`;
  }
  const mine = iso === h && v?.id === ui.userId, title = mine ? `${greet()}, ${firstName(me()!.name)}` : fmtLong(iso);
  return `${head(title, `${mine ? fmtLong(iso) : iso === h ? 'Hoje' : iso < h ? 'Dia passado' : 'Dia futuro'}.${mine ? '' : ` ${scope()}.`}${hol && list.length ? ` Feriado: ${esc(hol)}.` : ''}`)}
  ${stats}
  <div class="week">${ibtn('week-1', 'left', 'Semana anterior')}<div class="days move">${strip}</div>${ibtn('week1', 'right', 'Próxima semana')}${ibtn('pop-cal', 'month', 'Escolher no calendário', 'id="cal" aria-haspopup="dialog"')}${iso !== h ? '<button type="button" class="btn sm" data-a="today">Hoje</button>' : ''}</div>
  <form class="quick" id="quick-form"><label for="quick" class="vh">Adicionar tarefa rápida</label>${icon('plus')}<input id="quick" autocomplete="off" maxlength="160" placeholder="O que precisa ser feito?" value="${esc(ui.quick)}"><span class="qb"><button type="button" class="btn sm" id="novo" data-a="new" title="Abre o formulário com o que já foi escrito">Mais campos</button><button class="btn sm red" id="quick-go">Adicionar</button></span><div class="qh"><div class="chips" id="chips">${quickChips()}</div></div></form>
  <div class="agenda move">${agenda}</div>`;
}

/* Conteúdo dos popups da tela Dia */
export const popLate = () => { const l = lateTasks(); return l.length ? `<ul class="tasks">${l.map(({ iso, t }) => row(t, iso, { late: true, who: isTeamView() })).join('')}</ul>` : empty('Tudo em dia', 'Nenhuma tarefa de dias anteriores ficou para trás.'); };
export const popPlans = () => { const l = openPlans(ui.date); return l.length ? `<ul class="tasks">${l.map(planRow).join('')}</ul>` : empty('Nenhum prazo em andamento', 'Prazos são entregas que levam mais de um dia.'); };
export const popMeta = () => {
  const iso = ui.date, v = viewed();
  return `<p class="mut">São 2h por dia útil, somando hora operacional e acompanhamento. ${fmtLong(iso)}.</p><ul class="metas">${(v ? [v] : users().filter(u => u.role !== 'leader')).map(u => {
    const { ho, ac, total } = horaOp(u.id, iso, durationMin);
    return `<li>${avatar(u)}<span><span class="rl"><b>${esc(u.name)}</b><b>${fmtDur(total)}</b></span>${bar(total / HORA_OPERACIONAL_MIN * 100, `${fmtDur(total)} de 2h`, '', 'rd')}<small>${total >= HORA_OPERACIONAL_MIN ? 'Meta atingida' : `Faltam ${fmtDur(HORA_OPERACIONAL_MIN - total)}`}. Operacional ${fmtDur(ho)}, acompanhamento ${fmtDur(ac)}.</small></span></li>`;
  }).join('')}</ul>`;
};
export const popPerson = (id: string) => { const l = tasksOn(ui.date).filter(t => t.ownerId === id).sort((a, b) => +a.done - +b.done || byTime(a, b)); return l.length ? `<ul class="tasks">${l.map(t => row(t, ui.date)).join('')}</ul>` : empty('Agenda livre', 'Nenhuma tarefa nesta data.'); };

function grid(): string[] {
  const { year, month } = ui.cal, first = weekStart(isoOf(new Date(year, month, 1))), last = isoOf(new Date(year, month + 1, 0)), out: string[] = [];
  for (let d = first; d <= last || out.length % 7; d = addDays(d, 1)) out.push(d);
  return out;
}
export function miniCal(): string {
  const h = todayISO();
  return `<section class="cal"><div class="sh"><h2>${fmtMonth(ui.cal.year, ui.cal.month)}</h2><span>${ibtn('cal-1', 'left', 'Mês anterior')}${ibtn('cal1', 'right', 'Próximo mês')}</span></div><div class="cg">${DIAS.map(d => `<small>${d[0].toUpperCase()}</small>`).join('')}${grid().map(d => {
    const ts = tasksOn(d), l = ts.some(t => taskStatus(t, d) === 'late'), hol = holidayNameOf(d);
    return `<button type="button" id="c-${d}" data-a="day" data-v="${d}" class="${+d.slice(5, 7) - 1 !== ui.cal.month ? 'out' : ''} ${d === h ? 'hoje' : ''} ${ts.length ? 'has' : ''} ${l ? 'late' : ''} ${hol ? 'hol' : ''}" ${d === ui.date ? 'aria-current="date"' : ''} aria-label="${esc(fmtLong(d))}, ${plural(ts.length, 'tarefa')}${l ? ', com atraso' : ''}${hol ? ', feriado ' + esc(hol) : ''}">${+d.slice(8)}</button>`;
  }).join('')}</div></section>`;
}

/* ================= Semana da equipe (líder) ================= */
function week(): string {
  const a = weekStart(ui.date), days = Array.from({ length: 7 }, (_, i) => addDays(a, i)), h = todayISO(), v = viewed();
  const by = new Map(days.map(d => [d, tasksOn(d).sort(byTime)])), all = days.flatMap(d => by.get(d)!), plans = data.planned.filter(t => visible(t));
  const team = (v ? [v] : users().sort((x, y) => +(x.role === 'leader') - +(y.role === 'leader'))).filter(u => v || !(ui.carteira || ui.cat) || all.some(t => t.ownerId === u.id));
  const ends = (u: UserProfile, d: string) => plans.filter(t => t.ownerId === u.id && (t.endDate || t.date) === d);
  // Duas linhas por tarefa; o texto completo aparece ao apontar e o restante no popup.
  const item = (t: TaskItem, d: string, plan = false) => { const st = taskStatus(t, d), when = plan ? 'Prazo final' : t.start ? t.start + (t.end ? `-${t.end}` : '') : 'Sem hora'; return `<li class="wt ${st}" data-id="${esc(t.id)}" data-k="${esc(t.id)}" ${plan ? 'data-plan' : ''}><button type="button" id="w-${esc(t.id)}" data-a="open-task" aria-haspopup="dialog" ${hint(`<b>${esc(t.title)}</b><small>${esc([when, catOf(t.cat).label, t.carteira || 'Sem carteira', t.prio === 'alta' ? 'Prioridade alta' : '', { done: 'Concluída', late: 'Atrasada', pending: 'Em aberto' }[st]].filter(Boolean).join('. '))}</small>`)}><small>${icon(plan ? 'planned' : t.cat, 13)}<span>${when}</span><em>${esc(t.carteira)}</em>${t.prio === 'alta' ? icon('high', 13) : ''}${t.done ? icon('check', 13) : ''}</small><b>${esc(t.title)}</b></button></li>`; };
  const rows = team.map(u => {
    const ts = days.map(d => by.get(d)!.filter(t => t.ownerId === u.id)), l = ts.flat(), dn = l.filter(t => t.done).length;
    const late = days.reduce((n, d, i) => n + ts[i].filter(t => taskStatus(t, d) === 'late').length, 0), work = days.filter(isWorkday), op = plans.filter(t => t.ownerId === u.id && !t.done).length;
    const hit = work.filter(d => horaOp(u.id, d, durationMin).total >= HORA_OPERACIONAL_MIN).length, mem = u.role !== 'leader';
    const fact = (k: string, x: string, cls = '') => `<div class="${cls}"><dt>${k}</dt><dd>${x}</dd></div>`;
    return `<section class="wr" data-k="wr-${esc(u.id)}" aria-label="${esc(u.name)}"><div class="wp"><div class="gt">${avatar(u, 'lg')}<span><b>${esc(u.name)}</b><small>${esc(u.cargo || (mem ? 'Membro' : 'Líder'))}${u.carteiras.length ? `. ${esc(u.carteiras.join(', '))}` : ''}</small></span></div>${bar(pct(dn, l.length), `${dn} de ${l.length} concluídas`, 'wr' + u.id, 'rd')}<dl>${fact('Concluídas', `${dn} de ${l.length}`)}${fact('Tempo', fmtDur(l.reduce((s, t) => s + durationMin(t), 0)))}${mem ? fact('Meta de 2h', `${hit} de ${plural(work.length, 'dia')}`) : ''}${fact('Atrasadas', String(late), late ? 'late' : '')}${fact('Prazos abertos', String(op))}</dl></div>
      ${days.map((d, i) => { const m = horaOp(u.id, d, durationMin).total, e = ends(u, d); return `<div class="wc ${isWeekend(d) ? 'fds' : ''} ${d === h ? 'hoje' : ''}">${ts[i].length || e.length ? `<ul>${e.map(t => item(t, d, true)).join('')}${ts[i].map(t => item(t, d)).join('')}</ul>` : ''}${ts[i].length ? `<small class="wf"><span>${fmtDur(ts[i].reduce((s, t) => s + durationMin(t), 0))} no dia</span>${mem && isWorkday(d) ? `<span class="${m >= HORA_OPERACIONAL_MIN ? 'ok' : ''}">${m >= HORA_OPERACIONAL_MIN ? icon('check', 13) : ''}Meta ${fmtDur(m)}</span>` : ''}</small>` : isWeekend(d) ? '' : '<small class="mut">Livre</small>'}${ibtn('new-cell', 'plus', `Nova tarefa para ${firstName(u.name)} em ${fmtDM(d)}`, `data-v="${esc(u.id)}" data-d="${d}"`)}</div>`; }).join('')}</section>`;
  }).join('');
  return `${head('Semana', `${scope()}. ${fmtDM(a)} a ${fmtDM(days[6])}. ${plural(all.length, 'tarefa')}, ${all.filter(t => t.done).length} concluídas.`, `<span class="seg">${ibtn('week-1', 'left', 'Semana anterior')}<button type="button" class="btn sm" data-a="cal-today">Atual</button>${ibtn('week1', 'right', 'Próxima semana')}</span>`)}
  <div class="wk move"><div class="wh">${days.map(d => { const n = by.get(d)!.length, hol = holidayNameOf(d); return `<button type="button" class="${isWeekend(d) ? 'fds' : ''} ${d === h ? 'hoje' : ''}" data-a="open-day" data-v="${d}" title="Abrir ${esc(fmtLong(d))}${hol ? `, feriado: ${esc(hol)}` : ''}"><b>${DIAS[dateOf(d).getDay()]} ${+d.slice(8)}</b><small>${hol ? `Feriado${n ? `, ${n}` : ''}` : n ? (isWeekend(d) ? n : plural(n, 'tarefa')) : ''}</small></button>`; }).join('')}</div>${rows || empty('Ninguém com tarefas neste filtro', 'Limpe os filtros para ver a equipe completa.')}</div>`;
}

/* ================= Mês ================= */
function month(): string {
  const h = todayISO(), team = isTeamView(), g = grid();
  const total = g.filter(d => +d.slice(5, 7) - 1 === ui.cal.month).reduce((a, d) => a + tasksOn(d).length, 0);
  return `${head(fmtMonth(ui.cal.year, ui.cal.month), `${scope()}. ${plural(total, 'tarefa')} no mês.`, `<span class="seg">${ibtn('cal-1', 'left', 'Mês anterior')}<button type="button" class="btn sm" data-a="cal-today">Hoje</button>${ibtn('cal1', 'right', 'Próximo mês')}</span>`)}
  <div class="mg move"><div class="mw">${DIAS.map((d, i) => `<span class="${i % 6 ? '' : 'fds'}">${d}</span>`).join('')}</div>${g.map(d => {
    const ts = tasksOn(d).sort(byTime), out = +d.slice(5, 7) - 1 !== ui.cal.month, hol = holidayNameOf(d), l = ts.filter(t => taskStatus(t, d) === 'late').length;
    const dn = ts.filter(t => t.done).length, who = team ? users().map(u => [u, ts.filter(t => t.ownerId === u.id).length] as const).filter(x => x[1]) : [];
    const we = isWeekend(d), inside = we ? '' : team
      ? (ts.length ? `<span class="crowd">${who.slice(0, 7).map(([u, n]) => `<button type="button" class="mp" data-a="person-day" data-v="${esc(u.id)}" data-d="${d}" data-tip aria-label="${esc(u.name)}, ${plural(n, 'tarefa')}">${avatar(u, 'xs')}</button>`).join('')}${who.length > 7 ? `<small>+${who.length - 7}</small>` : ''}</span>` : '')
      : ts.slice(0, 3).map(t => `<span class="mt1 ${taskStatus(t, d)}">${icon(t.cat, 14)}<span>${esc(t.title)}</span></span>`).join('') + (ts.length > 3 ? `<small class="mut">mais ${ts.length - 3}</small>` : '');
    return `<div class="md ${we ? 'fds' : ''} ${out ? 'out' : ''} ${d === h ? 'hoje' : ''} ${ts.length ? 'has' : ''}" data-a="open-detail" data-v="${d}"><div class="mh"><button type="button" id="m-${d}" class="dn" data-a="open-detail" data-v="${d}" aria-label="${esc(fmtLong(d))}, ${plural(ts.length, 'tarefa')}">${+d.slice(8)}</button>${l ? `<span class="tag late" title="${plural(l, 'atrasada')}">${l}<span class="vh"> atrasadas</span></span>` : ''}<span class="cnt">${ts.length || ''}</span>${ibtn('new-on', 'plus', `Nova tarefa em ${fmtDM(d)}`, `data-v="${d}"`)}</div>${hol && !we ? `<small class="hol">${esc(hol)}</small>` : ''}<div class="mi">${inside}</div>${ts.length ? bar(pct(dn, ts.length), `${dn} de ${ts.length} concluídas`, 'm' + d) : ''}</div>`;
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
const planRow = (t: PlannedTaskItem) => `<li class="task ${planStatus(t)}" data-id="${esc(t.id)}" data-k="${esc(t.id)}" data-plan>
    <button type="button" id="ck-${esc(t.id)}" class="ck" role="checkbox" aria-checked="${t.done}" data-a="toggle" aria-label="Finalizar: ${esc(t.title)}"><i>${icon('check', 15)}</i></button>
    <button type="button" id="ed-${esc(t.id)}" class="tt" data-a="open-task" aria-haspopup="dialog"><span class="tx"><b>${esc(t.title)}</b><span class="mt">${meta(t, isTeamView())}</span></span></button>
    <span class="dl"><b>${t.done ? 'Finalizado' : due(t)}</b>${t.done ? `<small>${fmtBR(t.endDate || t.date)}</small>` : bar(Math.max(4, Math.min(100, daysBetween(t.date, todayISO()) / Math.max(1, daysBetween(t.date, t.endDate || t.date)) * 100)), `${fmtBR(t.date)} a ${fmtBR(t.endDate || t.date)}`, 'pl' + t.id, planStatus(t) === 'late' ? 'rd' : '')}</span></li>`;
function planned(): string {
  const all = data.planned.filter(visible).sort((a, b) => (a.endDate || a.date).localeCompare(b.endDate || b.date));
  const by = { all, pending: all.filter(t => planStatus(t) === 'pending'), late: all.filter(t => planStatus(t) === 'late'), done: all.filter(t => t.done) };
  const h = todayISO(), sat = addDays(weekStart(h), 6), list = by[ui.plannedFilter];
  const groups: [string, PlannedTaskItem[]][] = [
    ['Vencidos', list.filter(t => planStatus(t) === 'late')],
    ['Vencem nesta semana', list.filter(t => planStatus(t) === 'pending' && (t.endDate || t.date) <= sat)],
    ['Mais adiante', list.filter(t => planStatus(t) === 'pending' && (t.endDate || t.date) > sat)],
    ['Finalizados', list.filter(t => t.done).reverse()]];
  return `${head('Prazos', `Do mais urgente ao mais distante. ${scope()}.`, `<button type="button" class="btn red" id="novo" data-a="new-plan">${icon('plus', 18)}<span>Novo prazo</span></button>`)}
  <div class="tabs" role="group" aria-label="Situação">${([['all', 'Todos'], ['pending', 'Pendentes'], ['late', 'Vencidos'], ['done', 'Finalizados']] as const).map(([k, l]) => `<button type="button" id="pf-${k}" data-a="pf" data-v="${k}" aria-pressed="${ui.plannedFilter === k}">${l} <span>${by[k].length}</span></button>`).join('')}</div>
  ${list.length ? groups.filter(g => g[1].length).map(([n, ts]) => `<section class="pg"><h2>${n}</h2><ul class="tasks">${ts.map(planRow).join('')}</ul></section>`).join('') : empty('Nenhum prazo aqui', ui.plannedFilter === 'all' ? 'Cadastre entregas que levam mais de um dia, como apostilas e turmas.' : 'Troque a situação acima para ver outros prazos.')}`;
}

/* ================= Painel ================= */
export function periodRange(): [string, string, string] {
  if (ui.period === 'week') { const a = weekStart(ui.periodRef), b = addDays(a, 6); return [a, b, `${fmtDM(a)} a ${fmtDM(b)}`]; }
  const d = dateOf(ui.periodRef), y = d.getFullYear(), m = d.getMonth();
  return [isoOf(new Date(y, m, 1)), isoOf(new Date(y, m + 1, 0)), fmtMonth(y, m)];
}
const inPeriod = (a: string, b: string) => allTasks().filter(({ iso, t }) => iso >= a && iso <= b && visible(t));
type Agg = [string, { n: number; d: number; m: number }][];
function agg(l: { t: TaskItem }[], key: (t: TaskItem) => string): Agg {
  const m = new Map<string, { n: number; d: number; m: number }>();
  for (const { t } of l) { const k = key(t), e = m.get(k) || { n: 0, d: 0, m: 0 }; e.n++; if (t.done) e.d++; e.m += durationMin(t); m.set(k, e); }
  return [...m].sort((x, y) => y[1].m - x[1].m || y[1].n - x[1].n);
}
/** Os mesmos números dos gráficos, linha a linha. */
export function popTable(): string {
  const [a, b] = periodRange(), l = inPeriod(a, b), mins = l.reduce((s, x) => s + durationMin(x.t), 0);
  const table = (first: string, rows: Agg, name: (k: string) => string) => `<h3>${first}</h3><div class="scroll"><table><thead><tr><th>${first}</th><th class="r">Tarefas</th><th class="r">Concluídas</th><th class="r">Tempo</th><th class="r">Parte</th></tr></thead><tbody>${rows.map(([k, e]) => `<tr><td>${name(k)}</td><td class="r">${e.n}</td><td class="r">${e.d}</td><td class="r">${fmtDur(e.m)}</td><td class="r">${Math.round(mins ? e.m / mins * 100 : e.n / l.length * 100)}%</td></tr>`).join('')}</tbody></table></div>`;
  return l.length ? table('Categoria', agg(l, t => t.cat), k => `<span class="cat">${icon(k, 18)}${esc(catOf(k).label)}</span>`) + table('Carteira', agg(l, t => t.carteira), k => esc(k || 'Sem carteira')) + (isTeamView() ? table('Pessoa', agg(l, t => t.ownerId), k => esc(userName(k))) : '') : empty('Sem tarefas neste período', 'Escolha outro período.');
}
function dashboard(): string {
  const [a, b, label] = periodRange(), h = todayISO(), week = ui.period === 'week', inP = inPeriod(a, b), v = viewed();
  const pa = week ? addDays(a, -7) : isoOf(new Date(dateOf(a).getFullYear(), dateOf(a).getMonth() - 1, 1)), prev = inPeriod(pa, addDays(a, -1));
  const sum = (l: typeof inP) => l.reduce((s, x) => s + durationMin(x.t), 0), mins = sum(inP), done = inP.filter(x => x.t.done).length, late = lateTasks().length;
  const due = inP.filter(x => x.iso <= h), dd = due.filter(x => x.t.done).length, c = pct(dd, due.length), pm = sum(prev);
  const days = Array.from({ length: daysBetween(a, b) + 1 }, (_, i) => addDays(a, i)), by = new Map<string, TaskItem[]>();
  inP.forEach(({ iso, t }) => by.set(iso, [...(by.get(iso) || []), t]));
  const lab = (d: string) => week ? DIAS[dateOf(d).getDay()] : String(+d.slice(8));
  const perDay = columns(days.map(d => { const ts = by.get(d) || [], n = ts.filter(t => t.done).length; return { label: lab(d), a: n, b: ts.length - n, now: d === h, act: `data-a="open-detail" data-v="${d}"`, aria: `${fmtLong(d)}: ${n} concluídas, ${ts.length - n} em aberto`, tip: `<b>${esc(fmtLong(d))}</b><small>${n} concluídas, ${ts.length - n} em aberto</small>` }; }), 'day', { every: week ? 1 : 3 });

  const cats = agg(inP, t => t.cat).filter(x => x[1].m), top = cats.length > 6 ? cats.slice(0, 5) : cats, rest = cats.slice(top.length);
  const slices: Slice[] = top.map(([k, e]) => ({ label: catOf(k).short, icon: icon(k, 16), v: e.m, text: fmtDur(e.m) }));
  if (rest.length) { const m = rest.reduce((s, x) => s + x[1].m, 0); slices.push({ label: `Outras ${rest.length}`, icon: icon('plus', 16), v: m, text: fmtDur(m) }); }

  // Oito semanas encerradas: a semana em curso, ainda incompleta, pareceria uma queda.
  const last = addDays(weekStart(h), -7), ref = weekStart(week ? a : b), end = ref < last ? ref : last, first = allTasks().filter(x => visible(x.t)).reduce((m, x) => x.iso < m ? x.iso : m, h);
  const weeks = Array.from({ length: 8 }, (_, i) => addDays(end, (i - 7) * 7)).filter(w => addDays(w, 6) >= first).map(w => { const l = inPeriod(w, addDays(w, 6)), n = l.filter(x => x.t.done).length; return { label: fmtDM(w), v: n, tip: `<b>Semana de ${fmtDM(w)}</b><small>${n} de ${l.length} concluídas</small>` }; });

  const people = v ? (v.role === 'leader' ? '' : `<section class="card c4"><h2>Meta operacional por dia</h2>${columns(days.filter(d => dateOf(d).getDay() % 6).map(d => { const m = horaOp(v.id, d, durationMin).total; return { label: lab(d), a: r1(m / 60), b: 0, now: d === h, act: `data-a="open-detail" data-v="${d}"`, aria: `${fmtLong(d)}: ${fmtDur(m)}`, tip: `<b>${esc(fmtLong(d))}</b><small>${fmtDur(m)} de 2h</small>` }; }), 'meta', { unit: 'h', goal: 2, goalLabel: 'meta', every: week ? 1 : 4 })}</section>`)
    : `<section class="card c4"><h2>Carga por pessoa</h2>${ranks(agg(inP, t => t.ownerId).sort((x, y) => y[1].n - x[1].n).map(([k, e]) => ({ label: firstName(userName(k)), html: data.users[k] ? avatar(data.users[k], 'xs') : '', a: e.d, b: e.n - e.d, text: `${e.d}/${e.n}`, act: `data-a="dash-person" data-v="${esc(k)}"`, tip: `<b>${esc(userName(k))}</b><small>${e.d} concluídas, ${e.n - e.d} em aberto, ${fmtDur(e.m)}</small>` })), 'pp')}</section>`;
  const car = agg(inP, t => t.carteira).filter(x => x[0]).slice(0, 6);
  const delta = (n: number, txt: string) => !prev.length ? 'Sem período anterior' : n ? `<em>${n > 0 ? '+' : '-'}${txt}</em> que ${week ? 'na semana' : 'no mês'} anterior` : `Igual ${week ? 'à semana' : 'ao mês'} anterior`;
  const kpi = (pic: string, big: string, l: string, sub: string) => `<div class="stat">${pic}<span><b>${big}</b><small>${l}</small><small class="dl2">${sub}</small></span></div>`;
  return `${head('Painel', `${scope()}. ${label}.`, `<span class="seg"><span class="tabs sm" role="group" aria-label="Período"><button type="button" id="p-week" data-a="period" data-v="week" aria-pressed="${week}">Semana</button><button type="button" id="p-month" data-a="period" data-v="month" aria-pressed="${!week}">Mês</button></span>${ibtn('per-1', 'left', 'Período anterior')}<button type="button" class="btn sm" data-a="per0">Atual</button>${ibtn('per1', 'right', 'Próximo período')}</span>`)}
  <div class="stats k4 move">${kpi(ring(c, 'k-c', `${c}%`, icon('check', 22)), `${c}%`, 'conclusão até hoje', `${dd} de ${due.length} até hoje`)}
  ${kpi(`<span class="disc">${icon('day', 26)}</span>`, `${done}<i> de ${inP.length}</i>`, 'tarefas realizadas', delta(inP.length - prev.length, plural(Math.abs(inP.length - prev.length), 'planejada')))}
  ${kpi(`<span class="disc">${icon('hora-operacional', 26)}</span>`, fmtDur(mins), 'tempo planejado', delta(mins - pm, fmtDur(Math.abs(mins - pm))))}
  <button type="button" id="k-late" data-a="pop-late" aria-haspopup="dialog" class="stat ${late ? 'hot' : ''}"><span class="disc">${icon(late ? 'late' : 'check', 26)}</span><span><b>${late || 'Em dia'}</b><small>${late ? (late === 1 ? 'tarefa atrasada' : 'tarefas atrasadas') : 'nenhuma atrasada'}</small><small class="dl2">${late ? 'Abrir para resolver' : 'De qualquer data'}</small></span></button></div>
  ${inP.length ? `<div class="dash move">
    <section class="card c7"><div class="sh"><h2>Tarefas por dia</h2><span class="lgd"><i class="a"></i>Concluídas<i class="b"></i>Em aberto</span></div>${perDay}</section>
    <section class="card c5"><div class="sh"><h2>Tempo por categoria</h2><button type="button" class="lk" id="tabela" data-a="pop-table" aria-haspopup="dialog">Ver em tabela</button></div>${slices.length ? donut(slices, fmtDur(mins), week ? 'na semana' : 'no mês') : empty('Sem horários', 'As tarefas deste período não têm início e fim.')}</section>
    <section class="card c4"><h2>Concluídas por semana</h2><p class="mut">Semanas já encerradas</p>${weeks.length ? trend(weeks) : empty('Ainda sem histórico', 'O gráfico começa quando a primeira semana terminar.')}</section>
    ${people}
    <section class="card c4 ${people ? '' : 'c8'}"><h2>Tempo por carteira</h2>${car.length ? ranks(car.map(([k, e]) => ({ label: k, a: e.m, text: fmtDur(e.m), tip: `<b>${esc(k)}</b><small>${plural(e.n, 'tarefa')}, ${e.d} concluídas</small>` })), 'cc') : empty('Sem carteiras', 'Nenhuma tarefa deste período tem carteira.')}</section>
  </div>` : empty('Sem tarefas neste período', 'Escolha outro período ou limpe os filtros.')}`;
}
const r1 = (n: number) => Math.round(n * 10) / 10;

/* ================= Equipe ================= */
function team(): string {
  const h = todayISO(), all = allTasks();
  const line = (u: UserProfile) => {
    const c = { done: 0, late: 0, pending: 0 };
    all.forEach(({ iso, t }) => { if (t.ownerId === u.id) c[taskStatus(t, iso)]++; });
    const ho = horaOp(u.id, h, durationMin).total, mine = u.id === ui.userId;
    return { late: c.late, html: `<li class="person"><button type="button" class="pn" data-a="person" data-v="${esc(u.id)}" title="Abrir agenda">${avatar(u, 'lg')}<span><b>${esc(u.name)}${mine ? ' <em>Você</em>' : ''}</b><small>${esc(u.cargo || (u.role === 'leader' ? 'Líder' : 'Membro'))}${u.email ? ` · ${esc(u.email)}` : ''}</small>${u.carteiras.length ? `<small>${esc(u.carteiras.join(', '))}</small>` : ''}</span></button>
      <div class="ph">${u.role === 'leader' ? '' : `<small>Meta hoje: <b>${fmtDur(ho)} de 2h</b></small>${bar(ho / HORA_OPERACIONAL_MIN * 100, `${fmtDur(ho)} de 2h`, 'tm' + u.id, 'rd')}`}</div>
      <dl><div><dt>Realizadas</dt><dd>${c.done}</dd></div><div><dt>Pendentes</dt><dd>${c.pending}</dd></div><div class="${c.late ? 'late' : ''}"><dt>Atrasadas</dt><dd>${c.late}</dd></div></dl>
      <span class="ra">${mine ? '' : ibtn('edit-user', 'edit', `Editar ${u.name}`, `data-v="${esc(u.id)}"`) + ibtn('del-user', 'trash', `Remover ${u.name}`, `data-v="${esc(u.id)}"`)}</span></li>` };
  };
  const sec = (n: string, us: UserProfile[]) => us.length ? `<section class="pg"><h2>${n} <span class="mut">${us.length}</span></h2><ul class="people">${us.map(line).sort((a, b) => b.late - a.late).map(x => x.html).join('')}</ul></section>` : '';
  return `${head('Equipe', `${plural(users().length, 'pessoa')}. Quem tem mais atrasos aparece primeiro.`, `<button type="button" class="btn" data-a="carteiras">${icon('tag', 18)}Carteiras</button><button type="button" class="btn red" id="novo" data-a="new-user">${icon('plus', 18)}<span>Adicionar pessoa</span></button>`, false)}
  ${sec('Membros', users().filter(u => u.role !== 'leader'))}${sec('Líderes', users().filter(u => u.role === 'leader'))}`;
}

/* ================= Ajustes ================= */
function settings(): string {
  const it = (a: string, ic: string, t: string, d: string) => `<li><button type="button" data-a="${a}" id="s-${a}">${icon(ic, 22)}<span><b>${t}</b><small>${d}</small></span>${icon('right', 16)}</button></li>`;
  const dark = document.documentElement.dataset.theme === 'dark', L = isLeader();
  return `${head('Ajustes', 'Planilhas, senha, aparência e saída.', '', false)}<div class="sets">
  <section><h2>Dados</h2><ul>${it('import', 'import', 'Importar cronograma', 'Planilha Excel ou CSV, com conferência antes de gravar')}${L ? it('export', 'export', 'Exportar cronogramas', 'Planilha .xlsx da equipe ou de uma pessoa') : ''}</ul></section>
  <section><h2>Acesso e aparência</h2><ul>${it('password', 'key', 'Alterar senha', 'Pede a senha atual')}${it('theme', 'theme', dark ? 'Usar modo claro' : 'Usar modo escuro', 'Vale só para este navegador')}${it('logout', 'exit', 'Sair', 'Encerra o acesso neste navegador')}</ul></section></div>`;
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

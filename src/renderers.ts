import {
  data, ui, usersList, currentUser, viewedUser, isLeader, viewingAll,
  userById, carteirasOf, tasksOfDate, canEditCurrentView
} from './state';
import { ALL_MEMBERS, HORA_OPERACIONAL_MIN, PRIO, holidayNameOf } from './constants';
import {
  $, $$, esc, firstNameOf, fmtDateLong, fmtDateTimeShort, fmtDuration,
  fmtDurationShort, catOf, taskStatus, avatarHTML, durationMin, isoOf,
  mondayOf, todayISO
} from './utils';
import { TaskItem, PlannedTaskItem, UserProfile } from './types';

const WEEKDAY_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

const ICON_EDIT = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`;
const ICON_TRASH = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`;

function fmtDateBR(iso: string): string {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return (y && m && d) ? `${d.padStart(2, '0')}/${m.padStart(2, '0')}/${y}` : iso;
}

function fmtKpiNum(n: number): string {
  if (n > 0 && n < 10) return String(n).padStart(2, '0');
  return String(n);
}

export function calcHoraOp(ownerId: string, dateIso: string) {
  const owner = userById(ownerId);
  const carteiras = carteirasOf(owner);
  const dayTasks = (data.daily[dateIso] || []).filter(t =>
    t.ownerId === ownerId && (t.cat === 'hora-operacional' || t.cat === 'acompanhamento')
  );
  let hoMins = 0, acMins = 0;
  dayTasks.forEach(t => {
    const mins = durationMin(t);
    if (t.cat === 'hora-operacional') hoMins += mins;
    else if (t.cat === 'acompanhamento') acMins += mins;
  });
  const totalMins = hoMins + acMins;
  const targetMins = HORA_OPERACIONAL_MIN;
  return { owner, carteiras, totalMins, targetMins, allOk: totalMins >= targetMins, none: totalMins === 0, hoMins, acMins };
}

export function horaOpCardHTML(userId: string): string {
  const info = calcHoraOp(userId, ui.date);
  const { totalMins, targetMins, allOk, none } = info;
  const pct = Math.min(100, Math.round((totalMins / targetMins) * 100));

  let cls = 'warn', statusLabel = '', tooltip = '';
  if (allOk) {
    cls = 'ok';
    statusLabel = 'Completa';
    tooltip = `Meta de 2h atingida (${fmtDurationShort(totalMins)})`;
  } else if (none) {
    cls = 'bad';
    statusLabel = 'Faltam 2h';
    tooltip = 'Sem Hora Operacional/Acompanhamento hoje';
  } else {
    const falta = targetMins - totalMins;
    statusLabel = `Faltam ${fmtDurationShort(falta)}`;
    tooltip = `${fmtDurationShort(totalMins)} de 2h`;
  }

  return `<div class="member-hora-op ${cls}" title="${esc(tooltip)}">
    <span class="lbl">HO hoje</span>
    <span class="prog"><i style="width:${pct}%"></i></span>
    <span class="vl">${fmtDurationShort(totalMins)}/2h</span>
    <span class="ho-st">${statusLabel}</span>
  </div>`;
}

function sortByTime(arr: TaskItem[]): TaskItem[] {
  return arr.slice().sort((a, b) => (a.start || '99:99').localeCompare(b.start || '99:99'));
}

/* ==========================================================================
   PAGE 2: VISÃO GERAL (SAME TASKS AS OLD DIÁRIO + 7-DAY ON-SCREEN STRIP)
   ========================================================================== */
export function renderDaily() {
  const date = ui.date;
  const viewId = ui.viewUserId;
  const tasks = sortByTime(tasksOfDate(date, viewId));
  const canEdit = canEditCurrentView();
  const other = !!viewedUser() && viewedUser()?.id !== ui.currentUserId;
  const allView = viewingAll();
  const viewed = viewedUser();
  const todayIso = todayISO();

  const [y, m, d] = date.split('-').map(Number);
  const selectedDt = new Date(y, m - 1, d);
  const monthNameUpper = selectedDt.toLocaleDateString('pt-BR', { month: 'long' }).toUpperCase();

  const monthTitleEl = $('#dailyMonthTitle');
  if (monthTitleEl) monthTitleEl.textContent = monthNameUpper;

  const dailySubtitle = $('#dailySubtitle');
  if (dailySubtitle) {
    const dateLong = fmtDateLong(date);
    const capitalizedDate = dateLong.charAt(0).toUpperCase() + dateLong.slice(1);
    if (allView) dailySubtitle.textContent = `${capitalizedDate} · Cronograma de toda a equipe`;
    else if (other && viewed) dailySubtitle.textContent = `${capitalizedDate} · Agenda de ${viewed.name}`;
    else dailySubtitle.textContent = `${capitalizedDate} · Suas atividades do dia`;
  }

  // On-screen 7-day horizontal date strip (PDF Page 2)
  const stripEl = $('#weekStripDays');
  if (stripEl) {
    const mon = mondayOf(date);
    const daysHTML: string[] = [];
    for (let i = 0; i < 7; i++) {
      const dt = new Date(mon);
      dt.setDate(mon.getDate() + i);
      const iso = isoOf(dt);
      const dayTasks = tasksOfDate(iso, viewId);
      const isSelected = iso === date;
      const isToday = iso === todayIso;
      const isOtherMonth = dt.getMonth() !== selectedDt.getMonth();
      const dd = String(dt.getDate()).padStart(2, '0');
      const wd = WEEKDAY_SHORT[dt.getDay()];

      daysHTML.push(`<button type="button" class="strip-day-card ${isSelected ? 'is-selected' : ''} ${isToday ? 'is-today' : ''} ${isOtherMonth ? 'is-other-month' : ''}" data-strip-date="${iso}" title="${esc(fmtDateLong(iso))} (${dayTasks.length} atividade(s))">
        <span class="strip-day-wd">${wd}</span>
        <span class="strip-day-num">${dd}</span>
        ${dayTasks.length ? `<span class="strip-day-dot" aria-hidden="true"></span>` : ''}
      </button>`);
    }
    stripEl.innerHTML = daysHTML.join('');
  }

  // Readonly / context banner
  const banner = $('#dailyReadonly');
  const bannerText = $('#dailyReadonlyText');
  const bannerHint = $('#dailyReadonlyHint');
  if (banner) {
    if (allView) {
      banner.hidden = false;
      if (bannerText) bannerText.innerHTML = 'Visualizando o cronograma consolidado de <b>todos os membros</b>.';
      if (bannerHint) bannerHint.textContent = 'Use o filtro acima para selecionar um colaborador';
    } else if (other && !canEdit && viewed) {
      banner.hidden = false;
      if (bannerText) bannerText.innerHTML = `Visualizando a agenda de <b>${esc(viewed.name)}</b> em modo somente leitura.`;
      if (bannerHint) bannerHint.textContent = 'Somente leitura';
    } else {
      banner.hidden = true;
    }
  }

  // + Tarefa button visibility
  const addBtn = $('#btnAddDailyTask');
  if (addBtn) addBtn.hidden = !canEdit;

  // Inline Meta de Horas Operacionais Bar (PDF Page 2)
  const total = tasks.length;
  const done = tasks.filter(t => t.done).length;
  const mins = tasks.reduce((a, t) => a + durationMin(t), 0);
  const pctDone = total ? Math.round((done / total) * 100) : 0;

  const hoBarEl = $('#dailyHoraOpBar');
  if (hoBarEl) {
    const bannerOwner = allView ? null : (viewed || currentUser());
    if (bannerOwner && bannerOwner.role !== 'leader') {
      const info = calcHoraOp(bannerOwner.id, date);
      const hoPct = Math.min(100, Math.round((info.totalMins / info.targetMins) * 100));
      let cls = 'warn', statusTxt = '';
      if (info.allOk) {
        cls = 'ok';
        statusTxt = 'Meta atingida';
      } else if (info.none) {
        cls = 'bad';
        statusTxt = `Faltam ${fmtDurationShort(info.targetMins)}`;
      } else {
        statusTxt = `Faltam ${fmtDurationShort(Math.max(0, info.targetMins - info.totalMins))}`;
      }
      hoBarEl.className = `meta-ho-bar ${cls}`;
      hoBarEl.title = `Hora Operacional: ${fmtDurationShort(info.hoMins)} · Acompanhamento: ${fmtDurationShort(info.acMins)} (Meta diária: 2h)`;
      hoBarEl.innerHTML = `
        <span class="meta-ho-label">Meta de horas operacionais</span>
        <span class="meta-ho-track"><span class="meta-ho-fill" style="width:${hoPct}%"></span></span>
        <span class="meta-ho-stats">
          <span>${fmtDurationShort(info.totalMins)} / ${fmtDurationShort(info.targetMins)}</span>
          <span class="meta-ho-status">${statusTxt}</span>
        </span>
      `;
    } else {
      hoBarEl.className = 'meta-ho-bar neutral';
      hoBarEl.title = 'Progresso das atividades do dia';
      hoBarEl.innerHTML = `
        <span class="meta-ho-label">Progresso do dia</span>
        <span class="meta-ho-track"><span class="meta-ho-fill" style="width:${pctDone}%"></span></span>
        <span class="meta-ho-stats">
          <span>${done}/${total} concluídas (${pctDone}%)</span>
          ${mins ? `<span class="meta-ho-status">${fmtDuration(mins)}</span>` : ''}
        </span>
      `;
    }
  }

  // Holiday indicator
  const holidayName = holidayNameOf(date);
  const holidaySlot = $('#dailyHolidayBanner');
  if (holidaySlot) {
    holidaySlot.innerHTML = holidayName
      ? `<div class="holiday-banner-inline">Feriado nacional: ${esc(holidayName)}</div>`
      : '';
  }

  // Daily Tasks List
  const list = $('#dailyList');
  if (!list) return;

  if (!total) {
    let msg = 'Clique em <b>+ Tarefa</b> para registrar uma nova atividade para este dia.';
    if (allView) msg = 'Nenhuma atividade registrada pela equipe para esta data.';
    else if (other && viewed) msg = `Nenhuma atividade registrada para <b>${esc(viewed.name)}</b> nesta data.`;
    list.innerHTML = `<div class="empty"><span class="empty-title">Dia livre</span>${msg}</div>`;
  } else {
    list.innerHTML = tasks.map(t => {
      const cat = catOf(t.cat);
      const prio = PRIO[t.prio] || PRIO.media;
      const status = taskStatus(t, date);
      const lateCls = status === 'late' ? 'late' : '';
      const roCls = canEdit ? '' : 'readonly';
      const timeRange = t.end ? `${esc(t.start || '--:--')} – ${esc(t.end)}` : (t.start ? esc(t.start) : '--:--');
      const owner = userById(t.ownerId);

      return `<li class="task ${t.done ? 'done' : ''} ${lateCls} ${roCls}" data-id="${t.id}" data-date="${date}" style="--c:${cat.color}">
        <button type="button" class="check" data-act="toggle" title="${t.done ? 'Marcar como pendente' : 'Concluir tarefa'}">${t.done ? '✓' : ''}</button>
        <div class="t-time">${timeRange}</div>
        <div class="t-main">
          <div class="t-title">${esc(t.title)}</div>
          <div class="t-meta">
            ${allView ? `<span class="meta-owner">${avatarHTML(owner)}${esc(owner.name)}</span>` : ''}
            <span class="meta-cat"><span class="meta-dot" style="--c:${cat.color}"></span>${esc(cat.label)}</span>
            ${t.carteira ? `<span class="meta-carteira">${esc(t.carteira)}</span>` : ''}
            ${t.prio === 'alta' ? `<span class="meta-prio-alta">${esc(prio.label)}</span>` : ''}
            ${status === 'late' ? `<span class="meta-late">Atrasada</span>` : ''}
            ${t.notes ? `<span class="note">${esc(t.notes)}</span>` : ''}
          </div>
        </div>
        ${canEdit ? `<div class="t-actions">
          <button type="button" data-act="edit" title="Editar">${ICON_EDIT}</button>
          <button type="button" data-act="del" title="Excluir">${ICON_TRASH}</button>
        </div>` : `<div></div>`}
      </li>`;
    }).join('');
  }

  renderCalendar();
}

export function renderCalendar() {
  const { year, month } = ui.calMonth;
  const first = new Date(year, month, 1);
  const dow1 = first.getDay();
  const startDate = new Date(year, month, dow1 === 0 ? 2 : (dow1 === 1 ? 1 : 1 - (dow1 - 1)));
  const lastDayOfMonth = new Date(year, month + 1, 0);

  const cells: { date: Date; other: boolean }[] = [];
  const cur = new Date(startDate);
  let safety = 0;
  while (safety++ < 100) {
    if (cur.getDay() !== 0) cells.push({ date: new Date(cur), other: cur.getMonth() !== month });
    if (cur >= lastDayOfMonth && cur.getDay() === 6) break;
    cur.setDate(cur.getDate() + 1);
  }
  while (cells.length % 6 !== 0) {
    cur.setDate(cur.getDate() + 1);
    if (cur.getDay() !== 0) cells.push({ date: new Date(cur), other: true });
  }

  const todayIso = todayISO();
  const viewId = ui.viewUserId;
  let monthTotal = 0;

  const calTitle = $('#calTitle');
  if (calTitle) calTitle.textContent = first.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

  const calGrid = $('#calGrid');
  if (calGrid) {
    calGrid.innerHTML = cells.map(c => {
      const iso = isoOf(c.date);
      const tasks = tasksOfDate(iso, viewId);
      const count = tasks.length;
      const doneCount = tasks.filter(t => t.done).length;
      const allDone = count > 0 && doneCount === count;
      const hasLate = tasks.some(t => taskStatus(t, iso) === 'late');
      const isToday = iso === todayIso;
      const isSelected = iso === ui.date;
      const holidayName = holidayNameOf(iso);

      if (!c.other) monthTotal += count;
      const dotColors: string[] = [];
      const seen = new Set<string>();
      for (const t of tasks) {
        const cor = catOf(t.cat).color;
        if (!seen.has(cor)) { seen.add(cor); dotColors.push(cor); }
        if (dotColors.length >= 4) break;
      }

      const title = holidayName ? `Feriado: ${holidayName}` : `${count} atividade(s)`;
      return `<button type="button" class="cal-cell ${c.other ? 'other' : ''} ${isToday ? 'today' : ''} ${isSelected ? 'selected' : ''} ${count ? 'has-tasks' : ''} ${allDone ? 'all-done' : ''} ${hasLate ? 'has-late' : ''} ${holidayName ? 'holiday' : ''}" data-date="${iso}" title="${esc(title)}">
        <span class="cal-num">${c.date.getDate()}</span>
        ${count ? `<span class="cal-badge">${count}</span>` : ''}
        ${dotColors.length ? `<span class="cal-dots">${dotColors.map(cor => `<i style="background:${cor}"></i>`).join('')}</span>` : ''}
      </button>`;
    }).join('');
  }

  const calMonthTotal = $('#calMonthTotal');
  if (calMonthTotal) calMonthTotal.textContent = `${monthTotal} tarefa${monthTotal === 1 ? '' : 's'} no mês`;
}

/* ==========================================================================
   PAGE 3: VISÃO MENSAL (7-COLUMN ROUNDED CARDS WITH "DD Dia" IN HEADER)
   ========================================================================== */
export function renderMonth() {
  const { year, month } = ui.calMonth;
  const first = new Date(year, month, 1);
  const dow1 = first.getDay();
  const startDate = new Date(year, month, dow1 === 0 ? -5 : (dow1 === 1 ? 1 : 1 - (dow1 - 1)));
  const lastDayOfMonth = new Date(year, month + 1, 0);

  const cells: { date: Date; other: boolean }[] = [];
  const cur = new Date(startDate);
  let safety = 0;
  while (safety++ < 100) {
    cells.push({ date: new Date(cur), other: cur.getMonth() !== month });
    if (cur >= lastDayOfMonth && cur.getDay() === 0) break;
    cur.setDate(cur.getDate() + 1);
  }
  while (cells.length % 7 !== 0) {
    cur.setDate(cur.getDate() + 1);
    cells.push({ date: new Date(cur), other: true });
  }

  const todayIso = todayISO();
  const viewId = ui.viewUserId;
  const canEdit = canEditCurrentView();
  const allView = viewingAll();

  const moLabel = $('#moLabel');
  if (moLabel) {
    const mName = first.toLocaleDateString('pt-BR', { month: 'long' }).toUpperCase();
    moLabel.textContent = `${mName} ${year}`;
  }

  const banner = $('#monthReadonly');
  const bannerText = $('#monthReadonlyText');
  const bannerHint = $('#monthReadonlyHint');
  if (banner) {
    if (allView) {
      banner.hidden = false;
      if (bannerText) bannerText.innerHTML = 'Visão mensal de <b>todos os membros</b> — passe o mouse sobre um nome para ver detalhes ou clique no dia.';
      if (bannerHint) bannerHint.textContent = '';
    } else {
      banner.hidden = true;
    }
  }

  const MAX_TASKS_INDIVIDUAL = 4;
  const grid = $('#monthGrid');
  if (!grid) return;

  grid.innerHTML = cells.map(c => {
    const iso = isoOf(c.date);
    const tasks = sortByTime(tasksOfDate(iso, viewId));
    const isToday = iso === todayIso;
    const isSelected = iso === ui.date;
    const holidayName = holidayNameOf(iso);
    const isSunday = c.date.getDay() === 0;
    const showAdd = !holidayName && !c.other && canEdit;
    const dd = String(c.date.getDate()).padStart(2, '0');
    const wd = WEEKDAY_SHORT[c.date.getDay()];

    let tasksHTML = '';
    if (allView) {
      const byOwner: Record<string, TaskItem[]> = {};
      tasks.forEach(t => {
        if (!byOwner[t.ownerId]) byOwner[t.ownerId] = [];
        byOwner[t.ownerId].push(t);
      });
      const ownerIds = Object.keys(byOwner).sort((a, b) => byOwner[b].length - byOwner[a].length);
      tasksHTML = ownerIds.map(oid => {
        const owner = userById(oid);
        const cnt = byOwner[oid].length;
        return `<button type="button" class="month-member-block" data-mo-member="${oid}" data-mo-member-date="${iso}" style="--mc:${owner.color}">
          ${avatarHTML(owner)}
          <span class="mb-name">${esc(firstNameOf(owner.name))}</span>
          <span class="mb-count">${cnt}</span>
        </button>`;
      }).join('');
    } else {
      const visibleTasks = tasks.slice(0, MAX_TASKS_INDIVIDUAL);
      const extraCount = Math.max(0, tasks.length - MAX_TASKS_INDIVIDUAL);
      tasksHTML = visibleTasks.map(t => {
        const cat = catOf(t.cat);
        const status = taskStatus(t, iso);
        const doneCls = t.done ? 'done' : '';
        const lateCls = status === 'late' ? 'late' : '';
        return `<div class="month-task-compact ${doneCls} ${lateCls}" data-goto-daily="${iso}" style="--c:${cat.color}" title="${esc(t.title)}">
          <span class="mt-dot" style="--c:${cat.color}"></span>
          <span class="mt-text">${esc(t.title || cat.label)}</span>
        </div>`;
      }).join('') + (extraCount ? `<div class="month-more">+${extraCount} mais</div>` : '');
    }

    return `<div class="month-day ${c.other ? 'other' : ''} ${isToday ? 'today' : ''} ${isSelected ? 'selected' : ''} ${holidayName ? 'holiday' : ''} ${isSunday ? 'sunday' : ''}" data-mo-day="${iso}">
      <div class="month-day-head">
        <span class="month-day-title">${dd} ${wd}</span>
        <span class="month-day-head-right">
          ${tasks.length ? `<span class="month-day-count">${tasks.length}</span>` : ''}
          ${showAdd ? `<button type="button" class="month-day-add" data-mo-add="${iso}" title="Adicionar tarefa">+</button>` : ''}
        </span>
      </div>
      ${holidayName ? `<div class="month-day-holiday">${esc(holidayName)}</div>` : ''}
      ${tasksHTML ? `<div class="month-day-tasks">${tasksHTML}</div>` : ''}
      ${holidayName && !tasks.length ? `<div class="month-day-locked">Feriado</div>` : ''}
    </div>`;
  }).join('');
}

/* ==========================================================================
   PAGE 4: TAREFAS PLANEJADAS (PDF PAGE 4)
   ========================================================================== */
export function renderPlanned() {
  const viewId = ui.viewUserId;
  const allView = viewingAll();
  const canEdit = canEditCurrentView();

  const addBtn = $('#btnAddPlannedTask');
  if (addBtn) addBtn.hidden = !canEdit;

  type PlannedEntry = { date: string; endDate: string; task: PlannedTaskItem; status: 'done' | 'late' | 'pending' };
  const entries: PlannedEntry[] = [];

  (Array.isArray(data.planned) ? data.planned : []).forEach(t => {
    if (viewId && viewId !== ALL_MEMBERS && t.ownerId !== viewId) return;
    if (ui.carteiraFilter && t.carteira !== ui.carteiraFilter) return;
    if (ui.categoriaFilter && t.cat !== ui.categoriaFilter) return;
    const startIso = t.date || '';
    const endIso = t.endDate || startIso;
    const checkIso = endIso || startIso || todayISO();
    entries.push({ date: startIso, endDate: endIso, task: t, status: taskStatus(t, checkIso) });
  });

  entries.sort((a, b) => {
    const dc = (a.date || '9999-99-99').localeCompare(b.date || '9999-99-99');
    if (dc !== 0) return dc;
    return (a.endDate || '9999-99-99').localeCompare(b.endDate || '9999-99-99');
  });

  const counts = {
    all: entries.length,
    pending: entries.filter(e => e.status === 'pending').length,
    done: entries.filter(e => e.status === 'done').length,
    late: entries.filter(e => e.status === 'late').length
  };

  const cAll = $('#pfCountAll'); if (cAll) cAll.textContent = String(counts.all);
  const cPen = $('#pfCountPending'); if (cPen) cPen.textContent = String(counts.pending);
  const cDon = $('#pfCountDone'); if (cDon) cDon.textContent = String(counts.done);
  const cLat = $('#pfCountLate'); if (cLat) cLat.textContent = String(counts.late);

  $$('[data-planned-filter]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.plannedFilter === ui.plannedFilter);
  });

  const filtered = ui.plannedFilter === 'all'
    ? entries
    : entries.filter(e => e.status === ui.plannedFilter);

  const list = $('#plannedList');
  if (!list) return;

  if (!filtered.length) {
    const labels: Record<string, string> = {
      all: 'Nenhuma tarefa planejada encontrada.',
      pending: 'Nenhuma tarefa pendente no momento.',
      done: 'Nenhuma tarefa finalizada encontrada.',
      late: 'Nenhuma tarefa atrasada.'
    };
    list.innerHTML = `<div class="empty"><span class="empty-title">${labels[ui.plannedFilter] || 'Sem tarefas'}</span>Use o botão <b>+ Nova tarefa</b> acima para cadastrar uma atividade.</div>`;
    return;
  }

  list.innerHTML = filtered.map(({ date, endDate, task: t, status }) => {
    const cat = catOf(t.cat);
    const prio = PRIO[t.prio] || PRIO.media;
    const owner = userById(t.ownerId);
    const dateRange = endDate && endDate !== date
      ? `${fmtDateBR(date)} → ${fmtDateBR(endDate)}`
      : fmtDateBR(date);
    const statusLabel = status === 'done' ? 'Finalizada' : status === 'late' ? 'Atrasada' : 'Pendente';

    return `<li class="planned-card ${t.done ? 'done' : ''} ${status === 'late' ? 'late' : ''}" data-id="${t.id}" data-date="${date}">
      <div class="planned-card-left">
        <button type="button" class="check" data-act="toggle" title="${t.done ? 'Reabrir tarefa' : 'Marcar como finalizada'}">${t.done ? '✓' : ''}</button>
        <div class="planned-card-body">
          <div class="pl-info-row">
            <span class="pl-title">${esc(t.title)}</span>
            <span class="status-badge ${status}">${statusLabel}</span>
          </div>
          <div class="pl-meta-line">
            <span class="pl-date-time">${dateRange}</span>
            <span class="meta-cat"><span class="meta-dot" style="--c:${cat.color}"></span>${esc(cat.label)}</span>
            ${t.carteira ? `<span class="meta-carteira">${esc(t.carteira)}</span>` : ''}
            <span class="meta-prio">${esc(prio.label)}</span>
            ${allView ? `<span class="meta-owner">${avatarHTML(owner)}${esc(owner.name)}</span>` : ''}
          </div>
          <div class="pl-desc ${t.notes ? '' : 'is-empty'}">${t.notes ? esc(t.notes) : 'Sem observações'}</div>
        </div>
      </div>
      ${canEdit ? `<div class="planned-card-actions">
        <button type="button" class="planned-act-btn del" data-act="del" title="Apagar tarefa">${ICON_TRASH}</button>
        <button type="button" class="planned-act-btn" data-act="edit" title="Editar tarefa">${ICON_EDIT}</button>
      </div>` : ''}
    </li>`;
  }).join('');
}

/* ==========================================================================
   PAGE 5: PAINEL (3 TOP KPI CARDS + WEEKLY CATEGORY TABLE + WEEKLY DONUT)
   ========================================================================== */
export function renderDashboard() {
  const targetId = ui.viewUserId || ui.currentUserId;
  const todayIso = todayISO();
  const allView = viewingAll();
  const viewed = viewedUser();
  const other = !!viewed && viewed.id !== ui.currentUserId;

  const dashTitle = $('#dashTitle');
  const dashSubtitle = $('#dashSubtitle');
  if (allView) {
    if (dashTitle) dashTitle.textContent = 'PAINEL DA EQUIPE';
    if (dashSubtitle) dashSubtitle.textContent = 'Indicadores consolidados e distribuição semanal de atividades.';
  } else if (other && viewed) {
    if (dashTitle) dashTitle.textContent = `PAINEL · ${viewed.name.toUpperCase()}`;
    if (dashSubtitle) dashSubtitle.textContent = 'Indicadores de desempenho e distribuição semanal.';
  } else {
    if (dashTitle) dashTitle.textContent = 'PAINEL';
    if (dashSubtitle) dashSubtitle.textContent = 'Sua visão de produtividade e tempo investido na semana.';
  }

  let total = 0, done = 0, late = 0;

  // Current week Mon–Sun ISO set
  const monday = mondayOf(todayIso);
  const weekIsoSet = new Set<string>();
  const weekDates: Date[] = [];
  for (let i = 0; i < 7; i++) {
    const dt = new Date(monday);
    dt.setDate(monday.getDate() + i);
    weekDates.push(dt);
    weekIsoSet.add(isoOf(dt));
  }
  const weekRangeLabel = `${fmtDateBR(isoOf(weekDates[0])).slice(0, 5)} – ${fmtDateBR(isoOf(weekDates[6])).slice(0, 5)}`;

  let weekTotal = 0, weekDone = 0, weekTotalMins = 0;
  const weekCatStats: Record<string, { count: number; done: number; mins: number }> = {};

  Object.entries(data.daily).forEach(([iso, arr]) => {
    arr.forEach(t => {
      if (targetId !== ALL_MEMBERS && t.ownerId !== targetId) return;
      if (ui.carteiraFilter && t.carteira !== ui.carteiraFilter) return;
      if (ui.categoriaFilter && t.cat !== ui.categoriaFilter) return;

      total++;
      if (t.done) done++;
      else if (iso < todayIso) late++;

      if (weekIsoSet.has(iso)) {
        const m = durationMin(t);
        weekTotal++;
        if (t.done) weekDone++;
        weekTotalMins += m;
        if (!weekCatStats[t.cat]) weekCatStats[t.cat] = { count: 0, done: 0, mins: 0 };
        weekCatStats[t.cat].count++;
        if (t.done) weekCatStats[t.cat].done++;
        weekCatStats[t.cat].mins += m;
      }
    });
  });

  const weekPct = weekTotal ? Math.round((weekDone / weekTotal) * 100) : 0;

  // Build Category Table (week)
  const catEntries = Object.entries(weekCatStats).sort((a, b) => b[1].count - a[1].count || b[1].mins - a[1].mins);
  const maxCatCount = Math.max(1, ...catEntries.map(([, v]) => v.count));

  const tableHTML = catEntries.length
    ? `<div class="cat-table-wrap"><table class="cat-table">
        <thead>
          <tr>
            <th>Categoria</th>
            <th class="num-col">Tarefas</th>
            <th class="num-col">Concluídas</th>
            <th class="num-col">Tempo</th>
            <th class="num-col">Participação</th>
          </tr>
        </thead>
        <tbody>
          ${catEntries.map(([catKey, st]) => {
            const cat = catOf(catKey);
            const sharePct = Math.round((st.count / maxCatCount) * 100);
            return `<tr>
              <td><span class="cat-cell"><span class="meta-dot" style="--c:${cat.color}"></span>${esc(cat.label)}</span></td>
              <td class="num-col">${st.count}</td>
              <td class="num-col">${st.done}/${st.count}</td>
              <td class="num-col">${fmtDuration(st.mins)}</td>
              <td class="num-col"><span class="cat-mini-bar"><i style="width:${sharePct}%;background:${cat.color}"></i></span></td>
            </tr>`;
          }).join('')}
        </tbody>
      </table></div>`
    : `<div class="empty" style="padding:36px 16px;"><span class="empty-title">Sem atividades nesta semana</span>Quando tarefas forem planejadas para esta semana, a tabela por categoria aparecerá aqui.</div>`;

  // Build Donut Chart (weekly time spent per category, falling back to count if durations are 0)
  const useMins = weekTotalMins > 0;
  const donutItems = catEntries
    .map(([catKey, st]) => ({
      cat: catOf(catKey),
      val: useMins ? st.mins : st.count,
      mins: st.mins,
      count: st.count
    }))
    .filter(x => x.val > 0)
    .sort((a, b) => b.val - a.val);

  const donutSum = donutItems.reduce((a, b) => a + b.val, 0);
  let donutHTML = '';
  if (!donutItems.length || donutSum === 0) {
    donutHTML = `<div class="donut-panel-body">
      <div class="donut" style="background:var(--border);">
        <div class="center"><b>0h</b><span>Semana</span></div>
      </div>
      <div style="font-size:12.5px;color:var(--muted);text-align:center;">Nenhum tempo registrado nesta semana.</div>
    </div>`;
  } else {
    let acc = 0;
    const stops = donutItems.map(item => {
      const startDeg = (acc / donutSum) * 360;
      acc += item.val;
      const endDeg = (acc / donutSum) * 360;
      return `${item.cat.color} ${startDeg.toFixed(1)}deg ${endDeg.toFixed(1)}deg`;
    });
    const centerBig = useMins ? fmtDuration(weekTotalMins) : String(weekTotal);
    const centerSub = useMins ? 'Total semana' : 'Tarefas';

    donutHTML = `<div class="donut-panel-body">
      <div class="donut" style="background:conic-gradient(${stops.join(', ')});">
        <div class="center"><b>${centerBig}</b><span>${centerSub}</span></div>
      </div>
      <div class="donut-legend">
        ${donutItems.map(item => {
          const pct = Math.round((item.val / donutSum) * 100);
          const rightVal = useMins ? `${fmtDurationShort(item.mins)} (${pct}%)` : `${item.count} (${pct}%)`;
          return `<div class="legend-row">
            <span class="dot" style="background:${item.cat.color}"></span>
            <span class="nm">${esc(item.cat.label)}</span>
            <span class="vl">${rightVal}</span>
          </div>`;
        }).join('')}
      </div>
    </div>`;
  }

  const dashContent = $('#dashContent');
  if (!dashContent) return;

  dashContent.innerHTML = `
    <div class="kpi-grid-3">
      <div class="kpi-card kpi-portal">
        <div class="kpi-label">Tarefas Realizadas</div>
        <div class="kpi-value">${fmtKpiNum(done)}</div>
        <div class="kpi-sub">de ${total} tarefa${total === 1 ? '' : 's'} no cronograma</div>
      </div>
      <div class="kpi-card ${late > 0 ? 'kpi-danger' : ''}">
        <div class="kpi-label">Tarefas Atrasadas</div>
        <div class="kpi-value">${fmtKpiNum(late)}</div>
        <div class="kpi-sub">não concluídas de dias anteriores</div>
      </div>
      <div class="kpi-card kpi-emerald">
        <div class="kpi-label">Conclusão (semana)</div>
        <div class="kpi-value">${weekPct}%</div>
        <div class="kpi-sub">${weekDone} de ${weekTotal} na semana (${weekRangeLabel})</div>
      </div>
    </div>

    <div class="dash-bottom-grid">
      <div class="dash-card">
        <div class="dash-card-head">
          <h3>Tabela de Tarefa por Categoria (semana)</h3>
          <span class="dash-card-period">${weekRangeLabel}</span>
        </div>
        ${tableHTML}
      </div>
      <div class="dash-card">
        <div class="dash-card-head">
          <h3>Tempo gasto em cada tarefa (semana)</h3>
          <span class="dash-card-period">${useMins ? fmtDuration(weekTotalMins) : `${weekTotal} itens`}</span>
        </div>
        ${donutHTML}
      </div>
    </div>
  `;
}

/* ==========================================================================
   PAGE 6: EQUIPE (LEADER ONLY — 2 TOP CARDS + LÍDERES 2-COL + MEMBROS 2-COL)
   ========================================================================== */
export function renderTeam() {
  const byUser: Record<string, { total: number; done: number; pending: number; late: number; user: UserProfile }> = {};
  usersList().forEach(u => { byUser[u.id] = { total: 0, done: 0, pending: 0, late: 0, user: u }; });

  let totalLate = 0;
  const catVolume: Record<string, { count: number; mins: number }> = {};

  Object.entries(data.daily).forEach(([iso, arr]) => {
    arr.forEach(t => {
      const bucket = byUser[t.ownerId];
      const st = taskStatus(t, iso);
      if (st === 'late') totalLate++;
      if (!catVolume[t.cat]) catVolume[t.cat] = { count: 0, mins: 0 };
      catVolume[t.cat].count++;
      catVolume[t.cat].mins += durationMin(t);

      if (bucket) {
        bucket.total++;
        if (st === 'done') bucket.done++;
        else if (st === 'late') bucket.late++;
        else bucket.pending++;
      }
    });
  });

  const topCategories = Object.entries(catVolume)
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 3);

  const leaders = usersList().filter(u => u.role === 'leader').sort((a, b) => a.name.localeCompare(b.name));
  const members = usersList().filter(u => u.role !== 'leader').sort((a, b) => a.name.localeCompare(b.name));

  const renderPersonCard = (u: UserProfile) => {
    const b = byUser[u.id] || { total: 0, done: 0, pending: 0, late: 0 };
    const isMe = u.id === ui.currentUserId;
    const carteiras = carteirasOf(u);

    return `<div class="member-card ${isMe ? 'is-me' : ''}" data-user-filter="${u.id}">
      ${!isMe ? `<div class="member-actions-bar">
        <button type="button" class="member-edit" data-act="edit-member" data-user-id="${u.id}" title="Editar colaborador">${ICON_EDIT}</button>
        <button type="button" class="member-delete" data-act="delete-member" data-user-id="${u.id}" title="Remover colaborador">${ICON_TRASH}</button>
      </div>` : ''}
      <div class="member-top">
        ${avatarHTML(u)}
        <div class="info">
          <div class="nm">${esc(u.name)}${isMe ? `<span class="member-me-tag">Você</span>` : ''}</div>
          ${u.cargo ? `<div class="cargo">${esc(u.cargo)}</div>` : ''}
          ${u.email ? `<div class="email">${esc(u.email)}</div>` : ''}
        </div>
      </div>
      ${carteiras.length ? `<div class="member-carteiras">${carteiras.map(c => `<span>${esc(c)}</span>`).join(' · ')}</div>` : ''}
      ${u.role === 'leader' ? '' : horaOpCardHTML(u.id)}
      <div class="member-stats">
        <div class="col g"><div class="v">${b.done}</div><div class="k">Realizadas</div></div>
        <div class="col y"><div class="v">${b.pending}</div><div class="k">Pendentes</div></div>
        <div class="col r"><div class="v">${b.late}</div><div class="k">Atrasadas</div></div>
      </div>
    </div>`;
  };

  const wrap = $('#teamOverviewWrap');
  if (!wrap) return;

  wrap.innerHTML = `
    <div class="team-top-grid">
      <div class="kpi-card ${totalLate > 0 ? 'kpi-danger' : 'kpi-emerald'}">
        <div class="kpi-label">Qtd. De Tarefas Atrasadas</div>
        <div class="kpi-value">${fmtKpiNum(totalLate)}</div>
        <div class="kpi-sub">em toda a equipe (${usersList().length} colaboradores)</div>
      </div>

      <div class="kpi-card">
        <div class="kpi-label">Principais tarefas da Equipe</div>
        <div class="team-top-tasks-list">
          ${topCategories.length ? topCategories.map(([catKey, info]) => {
            const cat = catOf(catKey);
            return `<div class="team-top-task-row">
              <span class="team-top-task-name"><span class="meta-dot" style="--c:${cat.color};width:10px;height:10px;"></span>${esc(cat.label)}</span>
              <span class="team-top-task-count">${info.count} tarefa${info.count === 1 ? '' : 's'}${info.mins ? ` · ${fmtDuration(info.mins)}` : ''}</span>
            </div>`;
          }).join('') : `<div style="font-size:13.5px;color:var(--muted);padding:8px 0;">Nenhuma atividade cadastrada pela equipe ainda.</div>`}
        </div>
      </div>
    </div>

    <div class="team-group-section">
      <h3 class="team-group-title">Líderes <span class="team-group-count">(${leaders.length})</span></h3>
      <div class="team-cards-grid-2">
        ${leaders.length ? leaders.map(renderPersonCard).join('') : `<div class="empty">Nenhum líder cadastrado.</div>`}
      </div>
    </div>

    <div class="team-group-section">
      <h3 class="team-group-title">Membros <span class="team-group-count">(${members.length})</span></h3>
      <div class="team-cards-grid-2">
        ${members.length ? members.map(renderPersonCard).join('') : `<div class="empty">Nenhum membro cadastrado.</div>`}
      </div>
    </div>
  `;
}

/* ==========================================================================
   TOP BAR CONTEXT & ALERTS POPOVER
   ========================================================================== */
export function refreshTopbarCarteiras() {
  const el = $('#topbarCarteiras');
  if (!el) return;
  if (viewingAll()) {
    el.innerHTML = `<span class="topbar-context-tag">Visualizando: <b>Todos os membros</b></span>`;
    return;
  }
  const viewed = viewedUser() || currentUser();
  if (!viewed) { el.innerHTML = ''; return; }
  const me = currentUser();
  if (viewed.id !== me?.id) {
    el.innerHTML = `<span class="topbar-context-tag">Agenda de: <b>${esc(viewed.name)}</b></span>`;
    return;
  }
  const carteiras = carteirasOf(viewed);
  if (!carteiras.length) { el.innerHTML = ''; return; }
  el.innerHTML = `<span class="topbar-context-tag">Carteiras: <b>${esc(carteiras.join(' · '))}</b></span>`;
}

export function renderAlerts() {
  const u = currentUser();
  const badgeEl = $('#alertBadge');
  const listEl = $('#alertList');
  if (!u || !badgeEl || !listEl) return;

  const myNotifs = (data.notifications || [])
    .filter(n => n.userId === u.id)
    .slice()
    .sort((a, b) => (b.at || '').localeCompare(a.at || ''));

  const unreadNotifs = myNotifs.filter(n => !n.seen).length;

  // Count overdue tasks for current user (or team if leader)
  const todayIso = todayISO();
  let lateCount = 0;
  Object.entries(data.daily).forEach(([iso, arr]) => {
    if (iso >= todayIso) return;
    arr.forEach(t => {
      if (t.done) return;
      if (isLeader() || t.ownerId === u.id) lateCount++;
    });
  });

  const totalAlerts = unreadNotifs + (lateCount > 0 ? 1 : 0);
  if (totalAlerts > 0) {
    badgeEl.hidden = false;
    badgeEl.textContent = String(totalAlerts > 9 ? '9+' : totalAlerts);
  } else {
    badgeEl.hidden = true;
  }

  const items: string[] = [];

  if (lateCount > 0) {
    items.push(`<div class="alert-item alert-danger">
      <div class="al-title">${lateCount} tarefa${lateCount === 1 ? '' : 's'} atrasada${lateCount === 1 ? '' : 's'}</div>
      <div class="al-meta">${isLeader() ? 'Na equipe' : 'No seu cronograma'} · Verifique em Visão Geral ou Visão Mensal</div>
    </div>`);
  }

  if (u.role !== 'leader') {
    const ho = calcHoraOp(u.id, todayIso);
    if (!ho.allOk) {
      const falta = Math.max(0, ho.targetMins - ho.totalMins);
      items.push(`<div class="alert-item">
        <div class="al-title">Meta de Hora Operacional hoje</div>
        <div class="al-meta">Registrado ${fmtDurationShort(ho.totalMins)} de 2h · Faltam ${fmtDurationShort(falta)}</div>
      </div>`);
    }
  }

  myNotifs.slice(0, 12).forEach(n => {
    const by = userById(n.byUserId);
    const verb = n.action === 'created' ? 'adicionou' : 'atualizou';
    items.push(`<div class="alert-item ${n.seen ? '' : 'unread'}">
      <div class="al-title">${esc(by.name)} ${verb}: ${esc(n.taskTitle)}</div>
      <div class="al-meta">Data: ${fmtDateBR(n.taskDate)}${n.at ? ` · ${fmtDateTimeShort(n.at)}` : ''}</div>
    </div>`);
  });

  listEl.innerHTML = items.length
    ? items.join('')
    : `<div class="alert-empty">Nenhum alerta pendente no momento.</div>`;
}

import { CATEGORIES } from './constants';
import { $, $$, avatar, byTime, durationMin, esc, fmtDM, fmtDur, hashPassword, normalizeName, resizeImageFile, timeToMin } from './utils';
import { icon } from './icons';
import { fail, modal, toast } from './ui';
import { addPlanned, addTask, addUser, commit, data, findCarteira, findPlanned, findTask, goTo, isLeader, me, nameTaken, setCarteira, ui, updatePlanned, updateTask, users, viewed, visible } from './store';
import type { Prio, TaskItem, UserProfile } from './types';

const val = (d: HTMLElement, s: string) => ($<HTMLInputElement>(s, d)?.value || '').trim();
const opts = (o: [string, string][], sel: string) => o.map(([v, l]) => `<option value="${esc(v)}" ${v === sel ? 'selected' : ''}>${esc(l)}</option>`).join('');

/* ---------- Tarefa e prazo no mesmo formulário ---------- */
export function taskForm(o: { id?: string; plan?: boolean; date?: string; owner?: string; draft?: Partial<TaskItem>; onDone?: () => void }) {
  const f = o.id ? (o.plan ? findPlanned(o.id) : findTask(o.id)?.t) : null;
  if (o.id && !f) return toast('Esta tarefa já foi alterada ou excluída por outra pessoa.');
  const iso = o.id && !o.plan ? findTask(o.id)!.iso : o.date || ui.date, p = f as any;
  const w = f || o.draft; // edição ou rascunho vindo do campo rápido
  const owner = w?.ownerId || o.owner || viewed()?.id || ui.userId!;
  const cars = data.users[owner]?.carteiras || [];
  // Sem palpite escondido: carteira só vem preenchida quando a pessoa atende uma única.
  const car = w?.carteira ? w.carteira : f ? '' : ui.carteira || (cars.length === 1 ? cars[0] : '');
  const list = [...new Set([...data.carteiras, ...(car ? [car] : [])])];
  const others = list.filter(c => !cars.includes(c));
  let plan = !!o.plan;
  modal({
    title: o.id ? (plan ? 'Editar prazo' : 'Editar tarefa') : 'Nova tarefa', ok: o.id ? 'Salvar alterações' : 'Adicionar',
    body: `${o.id ? '' : `<div class="tabs" role="group" aria-label="Tipo"><button type="button" data-t="0" aria-pressed="${!plan}">Tarefa do dia</button><button type="button" data-t="1" aria-pressed="${plan}">Prazo de vários dias</button></div>`}
    <label class="f"><span>O que precisa ser feito</span><input id="t-title" maxlength="120" value="${esc(w?.title)}"></label>
    ${isLeader() ? `<label class="f"><span>Responsável</span><select id="t-owner">${opts(users().map(u => [u.id, u.name]), owner)}</select></label>` : ''}
    <div class="g3" data-day ${plan ? 'hidden' : ''}><label class="f"><span>Data</span><input type="date" id="t-date" value="${iso}"></label><label class="f"><span>Início</span><input type="time" id="t-start" value="${esc(w?.start)}"></label><label class="f"><span>Fim</span><input type="time" id="t-end" value="${esc(w?.end)}"></label></div><p class="mut" id="t-hint" data-day ${plan ? 'hidden' : ''}></p>
    <div class="g2" data-plan ${plan ? '' : 'hidden'}><label class="f"><span>Começa em</span><input type="date" id="t-from" value="${p?.date || iso}"></label><label class="f"><span>Prazo final</span><input type="date" id="t-to" value="${p?.endDate || p?.date || iso}"></label></div>
    <div class="g3"><label class="f"><span>Categoria</span><select id="t-cat">${f ? '' : '<option value="">Escolha</option>'}${opts(Object.entries(CATEGORIES).map(([k, c]) => [k, c.label]), w?.cat || ui.cat)}</select></label>
    <label class="f"><span>Carteira</span><select id="t-car"><option value="">Sem carteira</option>${cars.length ? `<optgroup label="Do responsável">${opts(cars.map(c => [c, c]), car)}</optgroup><optgroup label="Outras">${opts(others.map(c => [c, c]), car)}</optgroup>` : opts(list.map(c => [c, c]), car)}</select></label>
    <label class="f"><span>Prioridade</span><select id="t-prio">${opts([['alta', 'Alta'], ['media', 'Média'], ['baixa', 'Baixa']], w?.prio || 'media')}</select></label></div>
    <label class="f"><span>Observações (opcional)</span><textarea id="t-notes" rows="2" maxlength="220">${esc(f?.notes || '')}</textarea></label>`,
    onOpen: d => {
      $$('[data-t]', d).forEach(b => b.addEventListener('click', () => {
        plan = b.dataset.t === '1';
        $$('[data-t]', d).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
        $$('[data-day]', d).forEach(x => { x.hidden = plan; });
        $$('[data-plan]', d).forEach(x => { x.hidden = !plan; });
      }));
      const hint = () => {
        const s = val(d, '#t-start'), e = val(d, '#t-end'), who = val(d, '#t-owner') || owner, day = val(d, '#t-date');
        const a = timeToMin(s), b = timeToMin(e), dur = durationMin({ start: s, end: e });
        const clash = dur ? (data.daily[day] || []).filter(t => t.id !== o.id && t.ownerId === who && durationMin(t) && timeToMin(t.start)! < b! && timeToMin(t.end)! > a!).sort(byTime)[0] : null;
        $('#t-hint', d)!.textContent = clash ? `Coincide com "${clash.title}", das ${clash.start} às ${clash.end}.` : dur ? `Duração: ${fmtDur(dur)}.` : 'Com início e fim, a tarefa entra na soma de horas e na meta operacional.';
      };
      ['#t-start', '#t-end', '#t-date', '#t-owner'].forEach(s => $(s, d)?.addEventListener('change', hint));
      hint();
      $('#t-title', d)?.focus();
    },
    onOk: d => {
      const title = val(d, '#t-title'), start = val(d, '#t-start'), end = val(d, '#t-end'), cat = val(d, '#t-cat');
      if (!title) return fail(d, 'Escreva o que precisa ser feito.', '#t-title');
      if (!cat) return fail(d, 'Escolha a categoria. Ela alimenta o painel e a meta operacional.', '#t-cat');
      const base = { title, cat, ownerId: val(d, '#t-owner') || owner, carteira: val(d, '#t-car'), prio: val(d, '#t-prio') as Prio, notes: val(d, '#t-notes') };
      if (plan) {
        const date = val(d, '#t-from'), endDate = val(d, '#t-to') || date;
        if (!date) return fail(d, 'Informe quando começa.', '#t-from');
        if (endDate < date) return fail(d, 'O prazo final precisa ser igual ou posterior ao início.', '#t-to');
        if (o.id) updatePlanned(o.id, { ...base, date, endDate }); else addPlanned({ ...base, start: '', end: '', date, endDate });
        toast(o.id ? 'Prazo atualizado.' : 'Prazo criado.');
      } else {
        const day = val(d, '#t-date');
        let extra = '';
        if (!day) return fail(d, 'Informe a data.', '#t-date');
        if (end && !start) return fail(d, 'Informe também a hora de início.', '#t-start');
        if (start && end && end <= start) return fail(d, 'O fim precisa ser depois do início.', '#t-end');
        if (o.id) updateTask(o.id, { ...base, start, end }, day); else { const t = addTask(day, { ...base, start, end }); if (!visible(t)) extra = ' Ela não aparece com o filtro atual.'; }
        toast(o.id ? 'Tarefa atualizada.' : `Tarefa adicionada${day === ui.date ? '' : ` em ${fmtDM(day)}`}.${extra}`);
        if (o.id && day !== iso && ui.tab === 'daily' && iso === ui.date) goTo(day);
      }
      if (o.draft) ui.quick = '';
      commit();
      o.onDone?.();
    }
  });
}

/* ---------- Pessoas ---------- */
/** Duas listas: clicar à esquerda inclui, clicar à direita retira. Só grava ao salvar o perfil. */
function picker(d: HTMLElement, sel: Set<string>) {
  const find = $<HTMLInputElement>('#cart-find', d)!, off = $('#cart-off', d)!, on = $('#cart-on', d)!;
  const free = () => { const q = normalizeName(find.value); return data.carteiras.filter(c => !sel.has(c) && normalizeName(c).includes(q)); };
  const li = (c: string, add: boolean) => `<li><button type="button" data-n="${esc(c)}" aria-label="${add ? 'Incluir' : 'Retirar'} ${esc(c)}"><span>${esc(c)}</span>${icon(add ? 'plus' : 'x', 16)}</button></li>`;
  const draw = () => {
    const f = free(), mine = [...sel].sort((a, b) => a.localeCompare(b, 'pt-BR'));
    off.innerHTML = f.map(c => li(c, true)).join('') || `<li class="mut">${find.value.trim() ? `Nenhuma carteira com esse nome. ${isLeader() ? 'Cadastre em Equipe, Carteiras.' : 'Peça o cadastro a um líder.'}` : 'Todas já foram incluídas.'}</li>`;
    on.innerHTML = mine.map(c => li(c, false)).join('') || '<li class="mut">Nenhuma ainda. Clique em uma carteira ao lado para incluir.</li>';
    $('#cart-n', d)!.textContent = mine.length ? String(mine.length) : '';
  };
  const flip = (c: string) => { sel.has(c) ? sel.delete(c) : sel.add(c); draw(); };
  $('#carts', d)!.addEventListener('click', e => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-n]');
    if (!b) return;
    const list = b.closest('ul')!, i = $$('[data-n]', list).indexOf(b);
    flip(b.dataset.n!);
    const rest = $$('[data-n]', list);
    (rest[Math.min(i, rest.length - 1)] || find).focus({ preventScroll: true });
  });
  find.addEventListener('input', draw);
  // Enter inclui o primeiro resultado da busca em vez de salvar o formulário.
  find.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); const c = find.value.trim() && free()[0]; if (c) { find.value = ''; flip(c); } } });
  draw();
}

export function userForm(id?: string) {
  const u = id ? data.users[id] : null, self = id === ui.userId, admin = !self;
  const sel = new Set(u?.carteiras || []);
  let photo = u?.photo || '';
  modal({
    title: self ? 'Meu perfil' : u ? `Editar ${u.name}` : 'Adicionar pessoa', ok: u ? 'Salvar alterações' : 'Adicionar pessoa', wide: true,
    body: `${u ? `<div class="photo"><span id="ph"></span><button type="button" class="btn sm" id="ph-pick">Escolher foto</button><button type="button" class="lk" id="ph-del">Remover foto</button><input type="file" id="ph-file" accept="image/*" hidden></div>` : ''}
    <div class="g2"><label class="f"><span>Nome e sobrenome</span><input id="u-name" maxlength="40" value="${esc(u?.name)}"></label><label class="f"><span>Cargo (opcional)</span><input id="u-cargo" maxlength="40" value="${esc(u?.cargo)}"></label></div>
    <label class="f"><span>E-mail (opcional)</span><input type="email" id="u-email" maxlength="80" value="${esc(u?.email)}"></label>
    ${admin ? `<fieldset class="roles"><legend>Tipo de acesso</legend><label><input type="radio" name="role" value="member" ${u?.role !== 'leader' ? 'checked' : ''}><span><b>Membro</b><small>Vê e edita só a própria agenda</small></span></label><label><input type="radio" name="role" value="leader" ${u?.role === 'leader' ? 'checked' : ''}><span><b>Líder</b><small>Vê e edita a agenda de toda a equipe</small></span></label></fieldset>` : ''}
    <div class="duo" id="carts"><section><h3>Disponíveis</h3><label class="find">${icon('search', 18)}<input id="cart-find" autocomplete="off" aria-label="Buscar carteira" placeholder="Buscar carteira"></label><ul id="cart-off"></ul></section><section><h3>${self ? 'Minhas carteiras' : 'Carteiras da pessoa'} <span id="cart-n"></span></h3><ul id="cart-on"></ul></section></div>
    ${u && admin ? `<label class="f"><span>Nova senha (deixe em branco para manter a atual)</span><input type="password" id="u-pwd" autocomplete="new-password"></label>` : ''}${u ? '' : '<p class="mut">A pessoa cria a própria senha no primeiro acesso.</p>'}`,
    onOpen: d => {
      picker(d, sel);
      const draw = () => { const p = $('#ph', d); if (p && u) p.innerHTML = avatar({ ...u, photo }, 'xl'); };
      draw();
      $('#ph-pick', d)?.addEventListener('click', () => $('#ph-file', d)!.click());
      $('#ph-del', d)?.addEventListener('click', () => { photo = ''; draw(); });
      $('#ph-file', d)?.addEventListener('change', async e => {
        const file = (e.target as HTMLInputElement).files?.[0];
        if (file) try { photo = await resizeImageFile(file); draw(); } catch (x) { fail(d, (x as Error).message); }
      });
    },
    onOk: d => {
      const name = val(d, '#u-name').replace(/\s+/g, ' '), email = val(d, '#u-email'), pwd = $<HTMLInputElement>('#u-pwd', d)?.value || '';
      const cur = u && data.users[u.id];
      if (u && !cur) return fail(d, 'Esta pessoa foi removida por outro líder.');
      if (name.split(' ').length < 2) return fail(d, 'Informe nome e sobrenome. É com eles que a pessoa entra no sistema.', '#u-name');
      if (nameTaken(name, id)) return fail(d, 'Já existe uma pessoa com este nome. Diferencie pelo sobrenome.', '#u-name');
      if (email && !/^\S+@\S+\.\S+$/.test(email)) return fail(d, 'Confira o e-mail: falta uma parte do endereço.', '#u-email');
      if (pwd && pwd.length < 4) return fail(d, 'A nova senha precisa de pelo menos 4 caracteres.', '#u-pwd');
      const role = (admin ? $<HTMLInputElement>('[name=role]:checked', d)!.value : cur!.role) as UserProfile['role'];
      const p = { name, email, role, cargo: val(d, '#u-cargo'), carteiras: [...sel] };
      if (u) data.users[u.id] = { ...data.users[u.id], ...p, photo, ...(pwd ? { passwordHash: hashPassword(pwd) } : {}), updatedAt: Date.now() };
      else addUser(p);
      commit();
      toast(self ? 'Perfil atualizado.' : u ? `Dados de ${name} atualizados.` : `${name} já pode entrar no sistema.`);
    }
  });
}

export function passwordForm() {
  modal({
    title: 'Alterar senha', ok: 'Alterar senha',
    body: `<label class="f"><span>Senha atual</span><input type="password" id="p-old" autocomplete="current-password"></label><label class="f"><span>Nova senha (mínimo de 4 caracteres)</span><input type="password" id="p-new" autocomplete="new-password"></label><label class="f"><span>Repita a nova senha</span><input type="password" id="p-new2" autocomplete="new-password"></label>`,
    onOk: d => {
      const g = (s: string) => $<HTMLInputElement>(s, d)!.value, u = me()!;
      if (hashPassword(g('#p-old')) !== u.passwordHash) return fail(d, 'A senha atual não confere.', '#p-old');
      if (g('#p-new').length < 4) return fail(d, 'A nova senha precisa de pelo menos 4 caracteres.', '#p-new');
      if (g('#p-new') !== g('#p-new2')) return fail(d, 'As duas senhas estão diferentes.', '#p-new2');
      data.users[u.id] = { ...u, passwordHash: hashPassword(g('#p-new')), updatedAt: Date.now() };
      commit();
      toast('Senha alterada.');
    }
  });
}

export function carteirasForm() {
  const use = (c: string) => Object.values(data.daily).flat().concat(data.planned as TaskItem[]).filter(t => t.carteira === c).length;
  modal({
    title: 'Carteiras', body: `<p class="mut">A lista vale para toda a equipe. Excluir não apaga as tarefas já registradas.</p><div class="addrow"><input id="cart-new" maxlength="60" aria-label="Nova carteira" placeholder="Nome da nova carteira"><button type="button" class="btn" id="cart-add">Adicionar</button></div><ul class="clist" id="cl"></ul>`,
    onOpen: d => {
      const draw = () => { $('#cl', d)!.innerHTML = data.carteiras.map(c => { const n = use(c); return `<li><span><b>${esc(c)}</b><small>${n ? `${n} ${n === 1 ? 'tarefa' : 'tarefas'}` : 'Sem uso'}</small></span><button type="button" class="ib" data-del="${esc(c)}" aria-label="Excluir ${esc(c)}" title="Excluir">${icon('trash', 18)}</button></li>`; }).join(''); };
      const add = () => {
        const i = $<HTMLInputElement>('#cart-new', d)!, v = i.value.trim().replace(/\s+/g, ' ');
        if (!v) return i.focus();
        const dup = findCarteira(v);
        if (dup) return toast(`"${dup}" já está na lista.`);
        setCarteira(v, true); commit(); i.value = ''; i.focus(); draw(); toast(`"${v}" adicionada.`);
      };
      $('#cart-add', d)!.addEventListener('click', add);
      $('#cart-new', d)!.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
      $('#cl', d)!.addEventListener('click', e => {
        const c = (e.target as HTMLElement).closest<HTMLElement>('[data-del]')?.dataset.del;
        if (!c) return;
        setCarteira(c, false); commit(); draw();
        toast(`"${c}" excluída.`, () => { setCarteira(c, true); commit(); draw(); });
      });
      draw();
    }
  });
}

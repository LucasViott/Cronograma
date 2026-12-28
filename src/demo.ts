import { emptyData } from './merge';
import { addDays, dateOf, hashPassword, todayISO } from './utils';
import type { AppData, Prio, UserProfile } from './types';

/** Pessoas, tarefas e resultados inventados. Nada aqui descreve a equipe real. */
export function demoData(): AppData {
  const d = emptyData(), hoje = todayISO(), agora = Date.now();
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
  const P: [string, string, UserProfile['role'], string, string[]][] = [
    ['helena-prado', 'Helena Prado', 'leader', 'Coordenadora de treinamento', []],
    ['bruno-lima', 'Bruno Lima', 'member', 'Analista de treinamento', ['GM', 'GM Fleet']],
    ['carla-menezes', 'Carla Menezes', 'member', 'Analista de qualidade', ['Safra', 'C6 Bank']],
    ['diego-ramos', 'Diego Ramos', 'member', 'Instrutor', ['BMW', 'Honda']],
    ['elisa-torres', 'Elisa Torres', 'member', 'Analista de qualidade', ['Creditas', 'Recovery']],
    ['fabio-nunes', 'Fábio Nunes', 'member', 'Analista de conteúdo', ['Banco Pan', 'Finamax']]
  ];
  for (const [id, name, role, cargo, carteiras] of P)
    d.users[id] = { id, name, role, cargo, carteiras, color: '#202328', email: '', photo: '', passwordHash: hashPassword('1234'), lastActivityAt: '', updatedAt: agora };

  const M: [string, string, string, string][] = [
    ['Hora operacional no atendimento', 'hora-operacional', '08:30', '10:00'],
    ['Escuta de ligações com retorno individual', 'acompanhamento', '10:00', '11:00'],
    ['Reunião de alinhamento com a supervisão', 'reuniao', '11:00', '11:30'],
    ['Integração de novos colaboradores', 'capacitacao-inicial', '13:30', '15:30'],
    ['Reciclagem de registro correto', 'aperfeicoamento', '14:00', '15:00'],
    ['Revisar apostila de negociação', 'criacao-conteudo', '15:30', '16:30'],
    ['Atualizar planilha de presença', 'tempo-administrativo', '16:30', '17:00'],
    ['Preparar campanha de escuta ativa', 'campanha-acao', '16:00', '17:00']
  ];
  let n = 0;
  for (let k = -56; k <= 11; k++) {
    const iso = addDays(hoje, k), wd = dateOf(iso).getDay();
    // Hoje sempre tem agenda, para que o teste funcione também no fim de semana.
    if ((wd === 0 || wd === 6) && k !== 0) continue;
    P.forEach(([id, , role, , cs], i) => {
      M.forEach(([title, cat, start, end], j) => {
        if (role === 'leader' ? ![2, 6].includes(j) : k === 0 ? (j + i) % 2 && j > 1 : rnd() > .42 + .12 * Math.sin(k / 9)) return;
        if (role === 'leader' && k !== 0 && rnd() > .5) return;
        if (k === 0 && j === 1 && i % 2) return;
        const done = k < -4 ? true : k < 0 ? rnd() > .1 : k === 0 && j < 1 + (i % 2);
        (d.daily[iso] ||= []).push({
          id: `demo-${n++}`, ownerId: id, title, cat, start, end, carteira: cs.length ? pick(cs) : '',
          prio: (j === 2 ? 'alta' : 'media') as Prio, notes: j === 3 ? 'Turma com 12 pessoas. Confirmar sala.' : '', done, updatedAt: agora
        });
      });
    });
  }
  // Fora do expediente a agenda fictícia ficaria sem tarefa atual; estas duas mantêm a tela Dia avaliável.
  const hr = new Date().getHours();
  if (hr >= 6 && hr < 22) for (const [i, [id, , role, , cs]] of P.entries()) {
    const at = (x: number) => String(x).padStart(2, '0') + ':00', mine = (d.daily[hoje] ||= []);
    if (role === 'leader' || i === 5) continue;
    const open = (a: number) => mine.some(t => t.ownerId === id && !t.done && t.start <= at(a) && t.end > at(a));
    [hr, hr + 1].forEach((x, k) => { if (!open(x)) mine.push({ id: `demo-${n++}`, ownerId: id, title: ['Monitoria de atendimentos', 'Devolutiva para a supervisão'][k], cat: ['acompanhamento', 'reuniao'][k], start: at(x), end: at(x + 1), carteira: pick(cs), prio: 'media', notes: '', done: false, updatedAt: agora }); });
  }
  const pl = (o: string, title: string, cat: string, carteira: string, a: number, b: number, prio: Prio, done = false, notes = '') =>
    d.planned.push({ id: `plan-${n++}`, ownerId: o, title, cat, carteira, date: addDays(hoje, a), endDate: addDays(hoje, b), start: '', end: '', prio, notes, done, updatedAt: agora });
  pl('bruno-lima', 'Roteiro da turma de janeiro', 'capacitacao-inicial', 'GM', -3, 2, 'alta', false, 'Incluir simulação de acordo.');
  pl('bruno-lima', 'Relatório de presença do mês', 'tempo-administrativo', 'GM Fleet', -6, -1, 'media');
  pl('carla-menezes', 'Calibração da ficha de monitoria', 'acompanhamento', 'Safra', 0, 4, 'alta');
  pl('diego-ramos', 'Trilha de reciclagem', 'aperfeicoamento', 'Honda', 2, 12, 'media');
  pl('elisa-torres', 'Vídeo sobre abertura de contato', 'criacao-conteudo', 'Creditas', -10, -4, 'media', true);
  pl('fabio-nunes', 'Apostila de objeções', 'criacao-conteudo', 'Banco Pan', -1, 6, 'baixa');
  pl('helena-prado', 'Calendário de turmas do trimestre', 'tempo-administrativo', '', 0, 9, 'alta');
  d.notifications.push(
    { id: 'demo-n1', userId: 'bruno-lima', action: 'created', taskTitle: 'Reunião de alinhamento com a supervisão', taskDate: hoje, byUserId: 'helena-prado', at: new Date(agora - 5400000).toISOString(), seen: false },
    { id: 'demo-n2', userId: 'bruno-lima', action: 'updated', taskTitle: 'Roteiro da turma de janeiro', taskDate: addDays(hoje, -3), byUserId: 'helena-prado', at: new Date(agora - 90000000).toISOString(), seen: true });
  return d;
}

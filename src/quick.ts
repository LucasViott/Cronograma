import { addDays, dateOf, makeISO, normalizeName, pad } from './utils';
import type { Prio, UserProfile } from './types';

export interface Quick {
  title: string; date: string; start: string; end: string;
  cat: string; carteira: string; prio: Prio; ownerId: string;
}

const DIAS = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'];
const CATS: [RegExp, string][] = [
  [/\b(hora operacional|ho|operacao)\b/, 'hora-operacional'],
  [/\b(reuniao|alinhamento|call)\b/, 'reuniao'],
  [/\b(acompanha\w*|monitoria\w*|escuta)\b/, 'acompanhamento'],
  [/\b(aperfeicoa\w*|reciclagem|feedback)\b/, 'aperfeicoamento'],
  [/\b(capacita\w*|integracao|treinamento|turma)\b/, 'capacitacao-inicial'],
  [/\b(conteudo|apostila|slides?|material|video)\b/, 'criacao-conteudo'],
  [/\b(campanha|acao)\b/, 'campanha-acao']
];

/** Mesma quantidade de caracteres da entrada, para que os índices batam com o texto original. */
const flat = (s: string) => [...s].map(c => { const n = c.normalize('NFD')[0].toLowerCase(); return n.length === c.length ? n : c; }).join('');

/** Entende frases como "Reunião GM amanhã das 14h às 15h30 !alta". */
export function parseQuick(text: string, ctx: { date: string; today: string; ownerId: string; carteiras: string[]; users: UserProfile[]; carteira?: string; cat?: string }): Quick {
  let s = text.normalize('NFC');
  const q: Quick = { title: '', date: ctx.date, start: '', end: '', cat: ctx.cat || 'tempo-administrativo', carteira: '', prio: 'media', ownerId: ctx.ownerId };
  const take = (re: RegExp, use: (m: RegExpExecArray) => boolean | void) => {
    const m = re.exec(flat(s));
    if (m && use(m) !== false) s = s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length);
    return !!m;
  };
  const hm = (h?: string, m?: string) => h !== undefined && +h < 24 && +(m || 0) < 60 ? `${pad(+h)}:${pad(+(m || 0))}` : '';

  const alvo = ctx.users.slice().sort((a, b) => b.name.length - a.name.length);
  take(/@([\p{L}]+)/u, m => {
    const u = alvo.find(x => normalizeName(x.name).startsWith(m[1]));
    if (!u) return false;
    q.ownerId = u.id;
  });
  take(/(?:^|\s)!(alta|media|baixa)\b/, m => { q.prio = m[1] as Prio; }) || take(/\burgente\b/, () => { q.prio = 'alta'; return false; });

  const T = String.raw`(\d{1,2})(?:[:h](\d{2})|h)`;
  take(new RegExp(String.raw`\b(?:das\s+)?${T}\s*(?:-|–|as|a|ate)\s*${T}(?!\w)`), m => {
    const a = hm(m[1], m[2]), b = hm(m[3], m[4]);
    if (!a || !b || b <= a) return false;
    q.start = a; q.end = b;
  }) || take(/\bdas\s+(\d{1,2})\s+as\s+(\d{1,2})(?![\d/:h])/, m => {
    const a = hm(m[1]), b = hm(m[2]);
    if (!a || !b || b <= a) return false;
    q.start = a; q.end = b;
  }) || take(new RegExp(String.raw`\b(?:as\s+)?${T}(?!\w)`), m => {
    const a = hm(m[1], m[2]);
    if (!a) return false;
    q.start = a;
  });

  take(/\bdepois de amanha\b/, () => { q.date = addDays(ctx.today, 2); })
    || take(/\bamanha\b/, () => { q.date = addDays(ctx.today, 1); })
    || take(/\bhoje\b/, () => { q.date = ctx.today; })
    || take(/\b(?:dia\s+)?(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?\b/, m => {
      const y = +(m[3] || ctx.today.slice(0, 4));
      let iso = makeISO(y, +m[2], +m[1]);
      if (iso && !m[3] && iso < addDays(ctx.today, -60)) iso = makeISO(y + 1, +m[2], +m[1]);
      if (!iso) return false;
      q.date = iso;
    })
    // "segunda turma" não é data: exige "na", "próxima", "-feira" ou fim da frase.
    || take(new RegExp(String.raw`\b(?:(?:na|no|proxim[ao])\s+(${DIAS.join('|')})(?:-feira)?|(${DIAS.join('|')})(?:-feira|\s*$))(?!\w)`), m => {
      const alvoDia = DIAS.indexOf(m[1] || m[2]);
      q.date = addDays(ctx.today, ((alvoDia - dateOf(ctx.today).getDay() + 7) % 7) || 7);
    });

  s = s.replace(/\s+/g, ' ').replace(/\s+([,.;])/g, '$1').trim().replace(/[\s,;-]+$/, '');
  const f = flat(s);
  q.carteira = ctx.carteiras.slice().sort((a, b) => b.length - a.length)
    .find(c => new RegExp(`(^|[^\\p{L}\\d])${flat(c).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^\\p{L}\\d])`, 'u').test(f)) || ctx.carteira || '';
  q.cat = CATS.find(([re]) => re.test(f))?.[1] || q.cat;
  q.title = s.charAt(0).toUpperCase() + s.slice(1);
  return q;
}

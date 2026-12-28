import { $, $$ } from './utils';

/** Quem pede menos movimento no sistema operacional recebe a tela pronta, sem animação. */
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || !('animate' in Element.prototype);
const OUT = 'cubic-bezier(.2,.8,.2,1)';

/* Ponto do último toque: é de lá que o popup salta. */
let at = { x: innerWidth / 2, y: innerHeight / 2 };
addEventListener('pointerdown', e => { at = { x: e.clientX, y: e.clientY }; }, true);
addEventListener('keydown', () => { const r = document.activeElement?.getBoundingClientRect(); if (r?.width) at = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, true);

export function popIn(d: HTMLElement) {
  if (calm()) return;
  const r = d.getBoundingClientRect();
  d.style.transformOrigin = `${at.x - r.left}px ${at.y - r.top}px`;
  d.animate([{ transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(1.025)', opacity: 1, offset: .6 }, { transform: 'scale(.995)', offset: .82 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'ease-out' });
}
/** Fecha com a volta do movimento e só então remove. */
export function shut(d: HTMLDialogElement) {
  if (calm() || !d.open) return d.close();
  if (d.classList.contains('off')) return;
  d.classList.add('off');
  d.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(.85)', opacity: 0 }], { duration: 150, easing: 'ease-in', fill: 'forwards' }).onfinish = () => d.close();
}
/** Animação de saída de um item antes de os dados mudarem. */
export function leave(el: HTMLElement | null, then: () => void) {
  if (calm() || !el) return then();
  el.classList.add('going');
  el.animate([{ transform: 'none', opacity: 1 }, { transform: 'none', opacity: 1, offset: .45 }, { transform: 'translateX(28px)', opacity: 0 }], { duration: 340, easing: 'ease-in', fill: 'forwards' });
  setTimeout(then, 340); // relógio próprio: a linha pode sair da tela no meio da animação
}

/* ---------- Continuidade entre um desenho e outro ---------- */
type Gauge = 'width' | 'height' | 'strokeDasharray';
export interface Snap { rect: Map<string, DOMRect>; gauge: Map<string, string>; pill: DOMRect | null; pop: boolean; cols: string }
const gaugeOf = (e: HTMLElement) => e.style[e.dataset.p as Gauge];
export const snap = (root: ParentNode): Snap => ({
  rect: new Map($$('[data-k]', root).map(e => [e.dataset.k!, e.getBoundingClientRect()])),
  gauge: new Map($$('[data-g]', root).map(e => [e.dataset.g!, gaugeOf(e)])),
  pill: $('.pill', root)?.getBoundingClientRect() || null, pop: !!$('.pop', root),
  cols: $('.shell', root) ? getComputedStyle($('.shell', root)!).gridTemplateColumns : ''
});

export type Mode = 'same' | 'enter' | 'slide';
export function play(root: HTMLElement, a: Snap, mode: Mode, dir = 1) {
  if (calm()) return;
  $$('[data-g]', root).forEach(e => {
    const p = e.dataset.p as Gauge, to = gaugeOf(e), old = mode === 'enter' ? undefined : a.gauge.get(e.dataset.g!), from = old ?? (p === 'strokeDasharray' ? '0 100' : '0%');
    if (from !== to) e.animate([{ [p]: from }, { [p]: to }], { duration: old ? 450 : 800, easing: OUT });
  });
  const pill = $('.pill', root);
  if (pill && a.pill) {
    const r = pill.getBoundingClientRect(), dx = a.pill.left - r.left, dy = a.pill.top - r.top;
    if (dx || dy) pill.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.3,1.35,.5,1)' });
  }
  const shell = $('.shell', root), cols = shell && getComputedStyle(shell).gridTemplateColumns;
  if (shell && a.cols && cols !== a.cols && mode === 'same' && cols!.includes(' ')) shell.animate([{ gridTemplateColumns: a.cols }, { gridTemplateColumns: cols! }], { duration: 280, easing: OUT });
  const pop = $('.pop', root);
  if (pop && !a.pop) pop.animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1.03)', opacity: 1, offset: .65 }, { transform: 'none' }], { duration: 320, easing: 'ease-out' });

  if (mode === 'enter') {
    // O cabeçalho só esmaece: título e filtros ficam no mesmo lugar entre as telas.
    $$('main > *', root).forEach((e, i) => e.animate(e.matches('.head') ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: 'translateY(18px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, delay: Math.min(i, 6) * 55, easing: OUT, fill: 'backwards' }));
    return;
  }
  if (mode === 'slide') {
    $$('.move', root).forEach(e => e.animate([{ transform: `translateX(${dir * 36}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 340, easing: OUT }));
    return;
  }
  const items = $$('[data-k]', root);
  if (items.length > 120) return;
  items.forEach(e => {
    const o = a.rect.get(e.dataset.k!), r = e.getBoundingClientRect();
    if (!o) e.animate([{ transform: 'scale(.94)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: OUT });
    else if (Math.abs(o.top - r.top) > 1 || Math.abs(o.left - r.left) > 1) e.animate([{ transform: `translate(${o.left - r.left}px,${o.top - r.top}px)` }, { transform: 'none' }], { duration: 340, easing: OUT });
  });
}

/** Entrada: a cor da marca cresce do ponto do clique, o relógio se desenha e a agenda aparece. */
export function welcome(html: string, ready: () => void) {
  if (calm()) return ready();
  const w = document.createElement('div');
  w.className = 'hello'; w.setAttribute('role', 'status'); w.innerHTML = html;
  document.body.append(w);
  const c = `at ${at.x}px ${at.y}px`, R = Math.hypot(innerWidth, innerHeight);
  w.animate([{ clipPath: `circle(0px ${c})` }, { clipPath: `circle(${R}px ${c})` }], { duration: 480, easing: 'cubic-bezier(.5,0,.2,1)' });
  setTimeout(() => {
    w.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 100% 0)' }], { duration: 460, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' }).onfinish = () => w.remove();
    ready();
  }, 1350);
}

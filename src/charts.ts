import { esc } from './utils';

/** Gráficos em HTML e SVG. Vermelho = realizado, cinza = em aberto, grafite = comparação simples. */
export const hint = (html: string) => `data-tip data-h="${esc(html)}"`;
const r1 = (n: number) => Math.round(n * 10) / 10;

export const bar = (pct: number, label: string, key = '', cls = '') => `<span class="bar ${cls}" role="img" aria-label="${esc(label)}"><i ${key ? `data-g="${esc(key)}" data-p="width"` : ''} style="width:${Math.min(100, Math.round(pct))}%"></i></span>`;

export const ring = (pct: number, key: string, label: string, inner: string, s = 64) =>
  `<span class="ring" style="width:${s}px;height:${s}px" role="img" aria-label="${esc(label)}"><svg viewBox="0 0 40 40" aria-hidden="true"><circle class="rb" cx="20" cy="20" r="15.9155"/>${pct > 0 ? `<circle class="rv" cx="20" cy="20" r="15.9155" data-g="${esc(key)}" data-p="strokeDasharray" style="stroke-dasharray:${Math.min(100, r1(pct))} 100"/>` : ''}</svg><b aria-hidden="true">${inner}</b></span>`;

function scale(max: number): { top: number; ticks: number[] } {
  const step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000].find(s => s * 4 >= max) || Math.ceil(max / 4);
  const n = Math.max(1, Math.ceil(max / step));
  return { top: step * n, ticks: Array.from({ length: n + 1 }, (_, i) => i * step) };
}
const axis = (ticks: number[], top: number, unit = '') => ticks.map(t => `<span class="gl" style="bottom:${t / top * 100}%"><em>${t}${unit}</em></span>`).join('');

export interface Col { label: string; a: number; b: number; tip: string; act: string; aria: string; now?: boolean }
export function columns(items: Col[], key: string, o: { unit?: string; goal?: number; goalLabel?: string; every?: number } = {}): string {
  const { top, ticks } = scale(Math.max(1, o.goal || 0, ...items.map(i => i.a + i.b)));
  return `<div class="plot"><div class="area">${axis(ticks, top, o.unit)}${o.goal ? `<span class="goal" style="bottom:${o.goal / top * 100}%"><em>${o.goalLabel}</em></span>` : ''}
  <div class="cs" style="--n:${items.length}">${items.map((i, x) => `<button type="button" class="col" ${i.act} ${hint(i.tip)} aria-label="${esc(i.aria)}"><i class="b" data-g="${key}-b${x}" data-p="height" style="height:${i.b / top * 100}%"></i><i class="a" data-g="${key}-a${x}" data-p="height" style="height:${i.a / top * 100}%"></i></button>`).join('')}</div></div>
  <div class="xs" style="--n:${items.length}">${items.map((i, x) => `<span class="${i.now ? 'now' : ''}">${x % (o.every || 1) ? '' : esc(i.label)}</span>`).join('')}</div></div>`;
}

export function trend(items: { label: string; v: number; tip: string }[]): string {
  const { top, ticks } = scale(Math.max(1, ...items.map(i => i.v))), n = items.length;
  const x = (i: number) => (i + .5) / n * 100, y = (v: number) => 100 - v / top * 100, pts = items.map((p, i) => `${r1(x(i))},${r1(y(p.v))}`).join(' ');
  return `<div class="plot"><div class="area">${axis(ticks, top)}<div class="tl"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon points="${r1(x(0))},100 ${pts} ${r1(x(n - 1))},100"/><polyline points="${pts}" vector-effect="non-scaling-stroke"/></svg></div>
  <div class="cs" style="--n:${n}">${items.map((p, i) => `<span class="pt" tabindex="0" role="img" ${hint(p.tip)} aria-label="${esc(p.label)}: ${p.v}"><i style="bottom:${p.v / top * 100}%">${i === n - 1 ? `<b>${p.v}</b>` : ''}</i></span>`).join('')}</div></div>
  <div class="xs" style="--n:${n}">${items.map((p, i) => `<span>${n > 6 && (n - 1 - i) % 2 ? '' : esc(p.label)}</span>`).join('')}</div></div>`;
}

export interface Slice { label: string; icon: string; v: number; text: string }
/** Até 6 fatias: a maior em vermelho, as demais em tons de grafite. O nome vem da legenda, nunca só da cor. */
export function donut(items: Slice[], total: string, sub: string): string {
  const sum = items.reduce((a, i) => a + i.v, 0) || 1, gap = items.length > 1 ? .9 : 0;
  let off = 0;
  const seg = items.map((s, i) => {
    const p = s.v / sum * 100, h = `<circle class="sg s${i}" data-seg="${i}" cx="21" cy="21" r="15.9155" data-g="dn${i}" data-p="strokeDasharray" style="stroke-dasharray:${r1(Math.max(.4, p - gap))} 100" stroke-dashoffset="${-r1(off)}"/>`;
    off += p; return h;
  }).join('');
  return `<div class="dn2" data-total="${esc(total)}" data-sub="${esc(sub)}"><div class="dw"><svg viewBox="0 0 42 42" aria-hidden="true">${seg}</svg><p><b>${esc(total)}</b><small>${esc(sub)}</small></p></div>
  <ul>${items.map((s, i) => `<li data-seg="${i}" data-t="${esc(s.text)}" data-l="${esc(s.label)}" tabindex="0"><i class="s${i}">${s.icon}</i><span>${esc(s.label)}</span><b>${Math.round(s.v / sum * 100)}%</b></li>`).join('')}</ul></div>`;
}

export const ranks = (items: { label: string; html?: string; a: number; b?: number; text: string; tip: string; act?: string }[], key: string) => {
  const max = Math.max(1, ...items.map(i => i.a + (i.b || 0)));
  return `<ul class="ranks">${items.map((i, x) => { const t = i.act ? 'button type="button"' : 'div'; return `<li><${t} class="rk" ${i.act || ''} ${hint(i.tip)}><span class="rl">${i.html || ''}<span>${esc(i.label)}</span><b>${esc(i.text)}</b></span><span class="rb2"><i class="a" data-g="${key}a${x}" data-p="width" style="width:${i.a / max * 100}%"></i>${i.b ? `<i class="b" data-g="${key}b${x}" data-p="width" style="width:${i.b / max * 100}%"></i>` : ''}</span></${i.act ? 'button' : 'div'}></li>`; }).join('')}</ul>`;
};

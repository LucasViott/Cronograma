import { $, $$, esc } from './utils';
import { icon } from './icons';
import { popIn, shut } from './motion';

/** Janela única baseada em <dialog>: foco preso, Esc fecha e o foco volta para onde estava. */
export function modal(o: { title: string; body: string; ok?: string; danger?: boolean; extra?: string; wide?: boolean; foot?: string; id?: string; plan?: boolean; onOpen?: (d: HTMLDialogElement) => void; onOk?: (d: HTMLDialogElement) => boolean | void | Promise<boolean | void>; onClose?: () => void }) {
  const d = document.createElement('dialog'), back = document.activeElement?.id;
  d.className = o.wide ? 'wide' : '';
  d.setAttribute('aria-labelledby', 'dlg-t');
  if (o.id) d.dataset.id = o.id;
  if (o.plan) d.dataset.plan = '';
  d.innerHTML = `<form novalidate><header><h2 id="dlg-t">${esc(o.title)}</h2><button type="button" class="ib" data-close aria-label="Fechar">${icon('x')}</button></header><div class="db">${o.body}</div><p class="err" role="alert" hidden></p><footer>${o.foot ?? `${o.extra || ''}<span class="sp"></span><button type="button" class="btn" data-close>${o.onOk ? 'Cancelar' : 'Fechar'}</button>${o.onOk ? `<button class="btn ${o.danger ? 'dark' : 'red'}" data-ok>${esc(o.ok || 'Salvar')}</button>` : ''}`}</footer></form>`;
  document.body.append(d);
  let down: EventTarget | null = null;
  d.addEventListener('pointerdown', e => { down = e.target; });
  d.addEventListener('click', e => {
    // Clique fora só fecha janelas de leitura: num formulário, apagaria o que foi digitado.
    if ((e.target as HTMLElement).closest('[data-close]') || (!o.onOk && e.target === d && down === d)) shut(d);
  });
  d.addEventListener('cancel', e => { e.preventDefault(); shut(d); });
  d.addEventListener('close', () => { const t = $('#toast', d); if (t) ($$('dialog[open]').pop() || document.body).append(t); d.remove(); o.onClose?.(); if (back) document.getElementById(back)?.focus(); });
  let busy = false;
  d.querySelector('form')!.addEventListener('submit', async e => {
    e.preventDefault();
    if (!o.onOk || busy) return;
    busy = true;
    $('.err', d)!.hidden = true;
    try { if (await o.onOk(d) !== false) shut(d); } finally { busy = false; }
  });
  d.showModal();
  popIn(d);
  o.onOpen?.(d);
  return d;
}
export function fail(d: HTMLElement, msg: string, field?: string): false {
  const e = $('.err', d)!;
  e.textContent = msg; e.hidden = false;
  $$('[aria-invalid]', d).forEach(x => x.removeAttribute('aria-invalid'));
  if (field) { const f = $(field, d); f?.setAttribute('aria-invalid', 'true'); f?.focus(); }
  return false;
}
export const confirmar = (title: string, body: string, ok: string) => new Promise<boolean>(r => {
  let yes = false;
  modal({ title, body: `<p>${body}</p>`, ok, danger: true, onOk: () => { yes = true; }, onClose: () => r(yes) });
});

let hide = 0;
export function toast(msg: string, undo?: () => void) {
  const t = $('#toast')!;
  clearTimeout(hide);
  t.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button type="button">Desfazer</button>' : ''}`;
  // Janelas abertas ficam na camada superior; o aviso precisa entrar nela para ser visto.
  ($$<HTMLDialogElement>('dialog[open]').pop() || document.body).append(t);
  t.hidden = false;
  const off = () => { t.hidden = true; document.body.append(t); };
  t.querySelector('button')?.addEventListener('click', () => { off(); undo!(); });
  hide = window.setTimeout(off, undo ? 8000 : 4000);
}

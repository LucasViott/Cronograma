import claro from './marca/QT_horizontal_cor-fundo-claro.svg?raw';
import escuro from './marca/QT_horizontal_cor-fundo-escuro.svg?raw';
import reduzido from './marca/QT_reduzido_cor.svg?raw';

/** Ícones de traço único e cantos arredondados, como pede o manual (p. 17). */
const P: Record<string, string> = {
  day: '<rect x="4" y="5" width="16" height="16" rx="3"/><path d="M8 3v4M16 3v4M4 11h16M9 16l2 2 4-4"/>',
  month: '<rect x="4" y="5" width="16" height="16" rx="3"/><path d="M8 3v4M16 3v4M4 10h16M9 10v11M15 10v11M4 15.500h16"/>',
  week: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M9 5v14M15 5v14"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.500-4.500"/>',
  planned: '<path d="M6 21V4M6 5h11l-2.5 4L17 13H6"/>',
  dashboard: '<path d="M5 20v-7M12 20V4M19 20v-11"/>',
  team: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.5 2.7-5.5 6-5.500s6 2 6 5.500M16 4.800a3.5 3.5 0 0 1 0 6.400M18 15c2 .8 3 2.6 3 5"/>',
  settings: '<path d="M4 7h9M18 7h2M4 17h2M11 17h9"/><circle cx="15.5" cy="7" r="2.5"/><circle cx="8.5" cy="17" r="2.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', check: '<path d="M5 12.500l4.5 4.500L19 7.5"/>',
  left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>', down: '<path d="M5 9l7 7 7-7"/>',
  bell: '<path d="M6 17V11a6 6 0 0 1 12 0v6l1.5 1.500h-15zM10 21h4"/>',
  edit: '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>', trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  next: '<path d="M4 12h13M12 6l6 6-6 6M21 5v14"/>', today: '<path d="M12 4v12M6 11l6 6 6-6M5 21h14"/>',
  late: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5.500M12 16v.1"/>', high: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  cloud: '<path d="M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 9.5 4.3 4.3 0 0 1 17.5 18z"/>', off: '<path d="M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 9.5 4.3 4.3 0 0 1 17.5 18zM4 4l16 16"/>',
  import: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>', export: '<path d="M12 15V4M7 9l5-5 5 5M5 20h14"/>',
  tag: '<path d="M4 4h7l9 9-7 7-9-9z"/><path d="M8.5 8.500v.1"/>', key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 7l3 3"/>',
  filter: '<path d="M4 6h16M7 12h10M10 18h4"/>', table: '<rect x="4" y="5" width="16" height="14" rx="3"/><path d="M4 10h16M10 10v9"/>', note: '<path d="M5 5h14v9l-5 5H5zM14 19v-5h5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M5 21c0-4 3-6.5 7-6.500s7 2.5 7 6.5"/>', theme: '<path d="M20 14A8.5 8.5 0 0 1 10 4a8.5 8.5 0 1 0 10 10z"/>',
  exit: '<path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/>', side: '<rect x="3.5" y="5" width="17" height="14" rx="3"/><path d="M9.5 5v14"/>',
  'capacitacao-inicial': '<path d="M3 9l9-4 9 4-9 4zM7 11v5c3 2.5 7 2.5 10 0v-5"/>',
  aperfeicoamento: '<path d="M4 17l5-5 4 3 7-8M15 7h5v5"/>',
  acompanhamento: '<path d="M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v5H5.500A1.5 1.5 0 0 1 4 17.500zM20 14h-3v5h1.500a1.5 1.5 0 0 0 1.5-1.500z"/>',
  'hora-operacional': '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>',
  'criacao-conteudo': '<path d="M6 3h8l4 4v14H6zM9 12h6M9 16h6"/>',
  reuniao: '<path d="M4 5h16v11h-9l-5 4v-4H4z"/>',
  'tempo-administrativo': '<path d="M5 4h14v17H5zM9 9h6M9 13h6M9 17h3"/>',
  'campanha-acao': '<path d="M4 10v4h3l10 5V5L7 10zM20 10v4"/>'
};
export const icon = (n: string, s = 20) =>
  `<svg class="i" viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;

/** Ícone do Cronoplano na cor da marca: o "C" de relógio continua, e os ponteiros viram um visto de tarefa feita. */
export const crono = (s: number) => `<svg class="crono" viewBox="0 0 64 64" width="${s}" height="${s}" aria-hidden="true"><rect width="64" height="64" rx="17" fill="#D2272F"/><g fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round"><path class="c1" pathLength="1" d="M45.4 21.700A17 17 0 1 0 45.4 42.300" stroke-width="6.5"/><path class="c2" pathLength="1" d="M25.500 31.500L31.500 37.500L43 26" stroke-width="5"/></g></svg>`;

const label = 'role="img" aria-label="Bulgarelli Qualidade &amp; Treinamento"';
export const logo = () => `<span class="logo on-light" ${label}>${claro}</span><span class="logo on-dark" ${label}>${escuro}</span>`;
export const logoEscuro = `<span class="logo" ${label}>${escuro}</span>`;
export const logoMini = `<span class="logo-mini" ${label}>${reduzido}</span>`;
/** Balão ampliado, elemento de apoio do manual (p. 17), só a silhueta. */
export const balao = '<svg class="balao" viewBox="0 10 265 213" aria-hidden="true"><path fill="#D2272F" d="M30 10H235C251.570 10 265 23.430 265 40V156C265 172.570 251.570 186 235 186H110L20.5 223L44.5 186H30C13.430 186 0 172.570 0 156V40C0 23.430 13.430 10 30 10Z"/></svg>';

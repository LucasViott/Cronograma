import { useMemo, useState } from "react";

type IconProps = { className?: string };

function Icon({
  name,
  className = "size-5",
}: IconProps & {
  name:
    | "alert"
    | "bell"
    | "calendar"
    | "check"
    | "chevron-left"
    | "chevron-right"
    | "clock"
    | "home"
    | "menu"
    | "more"
    | "moon"
    | "plus"
    | "search"
    | "settings"
    | "sun"
    | "target"
    | "tasks"
    | "users"
    | "x";
}) {
  const paths = {
    alert: (
      <>
        <path d="M10.3 3.7 2.4 18a2 2 0 0 0 1.8 3h15.6a2 2 0 0 0 1.8-3L13.7 3.7a2 2 0 0 0-3.4 0Z" />
        <path d="M12 9v4M12 17h.01" />
      </>
    ),
    bell: (
      <>
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
        <path d="M10 21h4" />
      </>
    ),
    calendar: (
      <>
        <path d="M6 3v3M18 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v14H4V6a1 1 0 0 1 1-1Z" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    "chevron-left": <path d="m15 18-6-6 6-6" />,
    "chevron-right": <path d="m9 18 6-6-6-6" />,
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    home: (
      <>
        <path d="m3 11 9-8 9 8" />
        <path d="M5 10v10h14V10M9 20v-6h6v6" />
      </>
    ),
    menu: <path d="M4 7h16M4 12h16M4 17h16" />,
    more: (
      <>
        <circle cx="5" cy="12" r="1" fill="currentColor" stroke="none" />
        <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" />
        <circle cx="19" cy="12" r="1" fill="currentColor" stroke="none" />
      </>
    ),
    moon: <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5 8.5 8.5 0 1 0 20.5 14.2Z" />,
    plus: <path d="M12 5v14M5 12h14" />,
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-4-4" />
      </>
    ),
    settings: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-2.83 2.83-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 .6 1.7 1.7 0 0 0-.4 1.1V21H9.6v-.09A1.7 1.7 0 0 0 8.5 19.4a1.7 1.7 0 0 0-1.88.34l-.06.06-2.83-2.83.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-.6-1 1.7 1.7 0 0 0-1.1-.4H3V9.6h.09A1.7 1.7 0 0 0 4.6 8.5a1.7 1.7 0 0 0-.34-1.88l-.06-.06 2.83-2.83.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-.6 1.7 1.7 0 0 0 .4-1.1V3h4v.09A1.7 1.7 0 0 0 15.5 4.6a1.7 1.7 0 0 0 1.88-.34l.06-.06 2.83 2.83-.06.06A1.7 1.7 0 0 0 19.4 9c.16.38.37.72.68 1 .3.25.68.4 1.07.4H21v4h-.09A1.7 1.7 0 0 0 19.4 15Z" />
      </>
    ),
    sun: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </>
    ),
    target: (
      <>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="5" />
        <circle cx="12" cy="12" r="1" fill="currentColor" />
      </>
    ),
    tasks: (
      <>
        <path d="M9 6h11M9 12h11M9 18h11" />
        <path d="m3.5 6 1 1 2-2M3.5 12l1 1 2-2M3.5 18l1 1 2-2" />
      </>
    ),
    users: (
      <>
        <circle cx="9" cy="8" r="3" />
        <path d="M3 20v-1a6 6 0 0 1 12 0v1M16 5.5a3 3 0 0 1 0 5.8M17 14a5 5 0 0 1 4 5v1" />
      </>
    ),
    x: <path d="m6 6 12 12M18 6 6 18" />,
  };

  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

const week = [
  { day: "Seg", date: 14, count: 2 },
  { day: "Ter", date: 15, count: 3 },
  { day: "Qua", date: 16, count: 4 },
  { day: "Qui", date: 17, count: 1 },
  { day: "Sex", date: 18, count: 2 },
  { day: "Sáb", date: 19, count: 0 },
  { day: "Dom", date: 20, count: 1 },
];

const initialTasks = [
  {
    id: 1,
    time: "09:00",
    duration: "45 min",
    title: "Reunião de alinhamento",
    description: "Revisão das prioridades da semana",
    type: "Reunião",
    color: "blue",
    done: true,
  },
  {
    id: 2,
    time: "10:30",
    duration: "1h 30min",
    title: "Pesquisa e referências",
    description: "Benchmark e análise de concorrentes",
    type: "Pesquisa",
    color: "orange",
    done: false,
    deadline: "Atrasada há 30 min",
    deadlineStatus: "overdue",
  },
  {
    id: 3,
    time: "14:00",
    duration: "2h",
    title: "Design da página inicial",
    description: "Criar wireframes e explorar direções visuais",
    type: "Design",
    color: "purple",
    done: false,
    deadline: "Vence em 45 min",
    deadlineStatus: "due-soon",
  },
  {
    id: 4,
    time: "16:30",
    duration: "30 min",
    title: "Revisão com o time",
    description: "Apresentar progresso e coletar feedbacks",
    type: "Reunião",
    color: "green",
    done: false,
  },
];

const monthNames = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

export default function App() {
  const [selectedDate, setSelectedDate] = useState(16);
  const [tasks, setTasks] = useState(initialTasks);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [filter, setFilter] = useState("Todas");
  const [calendarMonth, setCalendarMonth] = useState({ month: 10, year: 2024 });
  const [selectedCalendarDay, setSelectedCalendarDay] = useState(16);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
    const savedTheme = window.localStorage.getItem("planeja-theme");
    return savedTheme
      ? savedTheme === "dark"
      : window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  const shownTasks = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLocaleLowerCase("pt-BR");
    return tasks.filter((task) => {
      const matchesFilter = filter === "Todas" || task.type === filter;
      const matchesQuery =
        !normalizedQuery ||
        `${task.title} ${task.description} ${task.type}`
          .toLocaleLowerCase("pt-BR")
          .includes(normalizedQuery);
      return matchesFilter && matchesQuery;
    });
  }, [filter, searchQuery, tasks]);

  const completeCount = tasks.filter((task) => task.done).length;
  const deadlineAlerts = tasks.filter((task) => !task.done && task.deadlineStatus);
  const monthPadding = (new Date(calendarMonth.year, calendarMonth.month, 1).getDay() + 6) % 7;
  const monthDays = new Date(calendarMonth.year, calendarMonth.month + 1, 0).getDate();

  const moveCalendarMonth = (direction: number) => {
    const next = new Date(calendarMonth.year, calendarMonth.month + direction, 1);
    setCalendarMonth({ month: next.getMonth(), year: next.getFullYear() });
    setSelectedCalendarDay(1);
  };

  const toggleTheme = () => {
    setDarkMode((current) => {
      const next = !current;
      window.localStorage.setItem("planeja-theme", next ? "dark" : "light");
      return next;
    });
  };

  return (
    <div
      className={`min-h-screen bg-[#f7f8fa] text-[#1d2433] transition-colors duration-300 ${
        darkMode ? "dark-theme" : ""
      }`}
    >
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col border-r border-[#e7e9ee] bg-white px-4 py-7 transition-transform lg:translate-x-0 ${mobileMenu ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="mb-10 flex items-center gap-3 px-3">
          <div className="grid size-9 place-items-center rounded-xl bg-[#5b5ce2] text-white shadow-[0_6px_16px_rgba(91,92,226,.25)]">
            <Icon name="check" className="size-5" />
          </div>
          <span className="text-[19px] font-extrabold tracking-[-.03em]">Planeja</span>
        </div>

        <nav className="space-y-1.5">
          {[
            ["home", "Visão geral"],
            ["calendar", "Cronograma"],
            ["tasks", "Minhas tarefas"],
            ["target", "Metas"],
            ["users", "Equipe"],
          ].map(([icon, label]) => (
            <button
              key={label}
              className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold transition ${label === "Cronograma" ? "bg-[#f0f0ff] text-[#5557d9]" : "text-[#73798a] hover:bg-[#f7f7fa] hover:text-[#343947]"}`}
            >
              <Icon name={icon as Parameters<typeof Icon>[0]["name"]} className="size-[19px]" />
              {label}
            </button>
          ))}
        </nav>

        <div className="mt-auto">
          <div className="mb-5 rounded-2xl bg-[#f4f3ff] p-4">
            <div className="mb-3 grid size-9 place-items-center rounded-xl bg-white text-[#5b5ce2]">
              <Icon name="target" className="size-[19px]" />
            </div>
            <p className="text-sm font-bold">Mantenha o ritmo!</p>
            <p className="mt-1 text-xs leading-relaxed text-[#7b8091]">
              Você concluiu 72% das tarefas desta semana.
            </p>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white">
              <div className="h-full w-[72%] rounded-full bg-[#6667e8]" />
            </div>
          </div>
          <button
            onClick={toggleTheme}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold text-[#73798a] hover:bg-[#f7f7fa]"
          >
            <Icon name={darkMode ? "sun" : "moon"} className="size-[19px]" />
            {darkMode ? "Tema claro" : "Tema escuro"}
          </button>
          <button className="flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold text-[#73798a] hover:bg-[#f7f7fa]">
            <Icon name="settings" className="size-[19px]" /> Configurações
          </button>
        </div>
      </aside>

      {mobileMenu && (
        <button
          aria-label="Fechar menu"
          onClick={() => setMobileMenu(false)}
          className="fixed inset-0 z-30 bg-black/20 backdrop-blur-[2px] lg:hidden"
        />
      )}

      <main className="lg:ml-[248px]">
        <header className="relative flex h-[76px] items-center justify-between border-b border-[#e8eaf0] bg-white px-5 sm:px-8 lg:px-10">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenu(true)}
              className="rounded-lg p-2 text-[#555b6b] hover:bg-[#f5f6f8] lg:hidden"
              aria-label="Abrir menu"
            >
              <Icon name="menu" />
            </button>
            <div>
              <h1 className="text-lg font-extrabold tracking-[-.02em]">Meu cronograma</h1>
              <p className="hidden text-xs text-[#8b909e] sm:block">
                Organize seu tempo e avance nos seus objetivos.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={toggleTheme}
              className="hidden size-10 place-items-center rounded-xl border border-[#e6e8ed] bg-white text-[#6f7583] transition hover:border-[#cfd2da] hover:text-[#343947] sm:grid"
              aria-label={darkMode ? "Ativar tema claro" : "Ativar tema escuro"}
              title={darkMode ? "Tema claro" : "Tema escuro"}
            >
              <Icon name={darkMode ? "sun" : "moon"} className="size-[18px]" />
            </button>
            <div
              className={`${searchOpen ? "absolute inset-x-4 top-[14px] z-20 sm:static sm:w-[260px]" : "w-10"} transition-all`}
            >
              {searchOpen ? (
                <div className="flex h-11 items-center rounded-xl border border-[#cfd2e8] bg-white px-3 shadow-[0_5px_18px_rgba(42,48,70,.08)]">
                  <Icon name="search" className="mr-2.5 size-[18px] shrink-0 text-[#777d8c]" />
                  <input
                    autoFocus
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Buscar tarefas..."
                    className="min-w-0 flex-1 bg-transparent text-sm font-medium text-[#343947] outline-none placeholder:text-[#a5a9b4]"
                  />
                  <button
                    onClick={() => {
                      setSearchOpen(false);
                      setSearchQuery("");
                    }}
                    className="ml-2 grid size-6 place-items-center rounded-md text-[#999daa] hover:bg-[#f1f2f5] hover:text-[#4c5260]"
                    aria-label="Fechar busca"
                  >
                    <Icon name="x" className="size-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setSearchOpen(true)}
                  className="grid size-10 place-items-center rounded-xl border border-[#e6e8ed] bg-white text-[#6f7583] transition hover:border-[#cfd2da] hover:text-[#343947]"
                  aria-label="Buscar tarefas"
                >
                  <Icon name="search" className="size-[18px]" />
                </button>
              )}
            </div>
            <div className="relative">
              <button
                onClick={() => setAlertsOpen((current) => !current)}
                className={`relative grid size-10 place-items-center rounded-xl border bg-white transition ${
                  alertsOpen
                    ? "border-[#f0bcae] text-[#d35d42]"
                    : "border-[#e6e8ed] text-[#6f7583] hover:border-[#cfd2da] hover:text-[#343947]"
                }`}
                aria-label={`${deadlineAlerts.length} alertas de prazo`}
                aria-expanded={alertsOpen}
              >
                <Icon name="bell" className="size-[18px]" />
                {deadlineAlerts.length > 0 && (
                  <span className="absolute -right-1 -top-1 grid size-[17px] place-items-center rounded-full border-2 border-white bg-[#e8664a] text-[8px] font-extrabold text-white">
                    {deadlineAlerts.length}
                  </span>
                )}
              </button>
              {alertsOpen && (
                <div className="absolute right-0 top-12 z-30 w-[min(310px,calc(100vw-32px))] rounded-2xl border border-[#e4e6eb] bg-white p-3 shadow-[0_16px_45px_rgba(29,36,51,.16)]">
                  <div className="flex items-center justify-between px-2 pb-3 pt-1">
                    <div>
                      <p className="text-sm font-extrabold">Alertas de prazo</p>
                      <p className="mt-0.5 text-[10px] text-[#969aa6]">
                        {deadlineAlerts.length} tarefas precisam de atenção
                      </p>
                    </div>
                    <span className="grid size-8 place-items-center rounded-lg bg-[#fff1ed] text-[#dc6348]">
                      <Icon name="alert" className="size-4" />
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {deadlineAlerts.map((task) => (
                      <button
                        key={task.id}
                        onClick={() => {
                          setSearchQuery(task.title);
                          setSearchOpen(true);
                          setFilter("Todas");
                          setAlertsOpen(false);
                        }}
                        className="flex w-full items-start gap-3 rounded-xl p-2.5 text-left transition hover:bg-[#f7f8fa]"
                      >
                        <span
                          className={`mt-1.5 size-2 shrink-0 rounded-full ${
                            task.deadlineStatus === "overdue" ? "bg-[#e65f46]" : "bg-[#e9a23b]"
                          }`}
                        />
                        <span className="min-w-0">
                          <span className="block truncate text-xs font-bold text-[#414754]">
                            {task.title}
                          </span>
                          <span
                            className={`mt-1 block text-[10px] font-semibold ${
                              task.deadlineStatus === "overdue"
                                ? "text-[#d65c43]"
                                : "text-[#c8882d]"
                            }`}
                          >
                            {task.deadline}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <button className="flex items-center gap-2.5 rounded-xl bg-[#5b5ce2] px-3.5 py-2.5 text-sm font-bold text-white shadow-[0_7px_18px_rgba(91,92,226,.2)] transition hover:bg-[#4d4ed1] sm:px-4">
              <Icon name="plus" className="size-[18px]" />
              <span className="hidden sm:inline">Nova tarefa</span>
              <span className="sm:hidden">Nova</span>
            </button>
            <button
              className="ml-1 grid size-10 place-items-center rounded-full bg-[#f1d3bc] text-xs font-extrabold text-[#71422b]"
              aria-label="Perfil de Marina"
            >
              MA
            </button>
          </div>
        </header>

        <div className="mx-auto max-w-[1420px] p-5 sm:p-8 lg:p-10">
          <section className="mb-7 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <p className="mb-1.5 text-sm font-semibold text-[#5b5ce2]">Novembro de 2024</p>
              <h2 className="text-[28px] font-extrabold tracking-[-.04em] sm:text-[32px]">
                Boa tarde, Marina!
              </h2>
              <p className="mt-1 text-sm text-[#7f8594]">
                Você tem 4 atividades planejadas para hoje.
              </p>
            </div>
            <div className="flex items-center self-start rounded-xl border border-[#e3e5eb] bg-white p-1 shadow-sm sm:self-auto">
              <button
                className="grid size-8 place-items-center rounded-lg text-[#7c8290] hover:bg-[#f5f6f8]"
                aria-label="Semana anterior"
              >
                <Icon name="chevron-left" className="size-4" />
              </button>
              <button
                onClick={() => setSelectedDate(16)}
                className="px-4 text-xs font-bold text-[#454b5a]"
              >
                Hoje
              </button>
              <button
                className="grid size-8 place-items-center rounded-lg text-[#7c8290] hover:bg-[#f5f6f8]"
                aria-label="Próxima semana"
              >
                <Icon name="chevron-right" className="size-4" />
              </button>
            </div>
          </section>

          <section className="mb-7 overflow-x-auto rounded-2xl border border-[#e5e7ec] bg-white p-2 shadow-[0_6px_24px_rgba(27,36,55,.035)]">
            <div className="grid min-w-[660px] grid-cols-7 gap-1.5">
              {week.map((item) => {
                const selected = selectedDate === item.date;
                return (
                  <button
                    key={item.date}
                    onClick={() => setSelectedDate(item.date)}
                    className={`group flex min-h-[88px] flex-col items-center justify-center rounded-xl transition ${selected ? "bg-[#5b5ce2] text-white shadow-[0_6px_16px_rgba(91,92,226,.2)]" : "hover:bg-[#f6f6fa]"}`}
                  >
                    <span
                      className={`mb-1.5 text-[11px] font-bold uppercase tracking-[.08em] ${selected ? "text-white/70" : "text-[#9b9fad]"}`}
                    >
                      {item.day}
                    </span>
                    <span className="text-lg font-extrabold">{item.date}</span>
                    <span
                      className={`mt-1.5 rounded-full px-2 py-0.5 text-[9px] font-bold ${
                        selected
                          ? "bg-white/15 text-white"
                          : item.count > 0
                            ? "bg-[#f1f1ff] text-[#6566d9]"
                            : "text-[#b1b4bd]"
                      }`}
                    >
                      {item.count} {item.count === 1 ? "tarefa" : "tarefas"}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <div className="grid gap-7 xl:grid-cols-[minmax(0,1fr)_320px]">
            <section className="rounded-2xl border border-[#e5e7ec] bg-white p-5 shadow-[0_6px_24px_rgba(27,36,55,.035)] sm:p-6">
              <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h3 className="text-lg font-extrabold tracking-[-.025em]">
                    {selectedDate === 16 ? "Hoje, 16 de novembro" : `${selectedDate} de novembro`}
                  </h3>
                  <p className="mt-1 text-xs text-[#969aa7]">
                    {completeCount} de {tasks.length} atividades concluídas
                  </p>
                </div>
                <div className="flex gap-1 rounded-lg bg-[#f5f6f8] p-1">
                  {["Todas", "Reunião", "Design"].map((item) => (
                    <button
                      key={item}
                      onClick={() => setFilter(item)}
                      className={`rounded-md px-3 py-1.5 text-[11px] font-bold transition ${filter === item ? "bg-white text-[#444a58] shadow-sm" : "text-[#969aa7]"}`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                {shownTasks.map((task) => (
                  <article
                    key={task.id}
                    className={`task-card group flex gap-3 rounded-xl border border-[#eaebef] p-3 transition hover:border-[#d9dbe3] hover:shadow-[0_5px_18px_rgba(30,38,54,.05)] sm:gap-5 sm:p-4 ${task.done ? "bg-[#fafbfc]" : "bg-white"}`}
                  >
                    <button
                      onClick={() =>
                        setTasks((current) =>
                          current.map((item) =>
                            item.id === task.id ? { ...item, done: !item.done } : item,
                          ),
                        )
                      }
                      aria-label={task.done ? "Marcar como pendente" : "Marcar como concluída"}
                      className={`mt-1 grid size-5 shrink-0 place-items-center rounded-md border transition ${task.done ? "border-[#5b5ce2] bg-[#5b5ce2] text-white" : "border-[#cfd2da] text-transparent hover:border-[#5b5ce2]"}`}
                    >
                      <Icon name="check" className="size-3.5" />
                    </button>
                    <div className="w-[54px] shrink-0 sm:w-[68px]">
                      <p className="text-sm font-extrabold text-[#464c5b]">{task.time}</p>
                      <p className="mt-1 text-[10px] text-[#a0a4af]">{task.duration}</p>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4
                            className={`text-sm font-bold ${task.done ? "text-[#8b909d] line-through" : "text-[#292f3d]"}`}
                          >
                            {task.title}
                          </h4>
                          <p className="mt-1 hidden truncate text-xs text-[#9296a3] sm:block">
                            {task.description}
                          </p>
                        </div>
                        <button
                          className="rounded-lg p-1 text-[#a0a4af] opacity-0 transition hover:bg-[#f3f4f6] group-hover:opacity-100"
                          aria-label="Mais opções"
                        >
                          <Icon name="more" className="size-5" />
                        </button>
                      </div>
                      <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        <span
                          className={`tag-${task.color} inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold`}
                        >
                          {task.type}
                        </span>
                        {!task.done && task.deadline && (
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                              task.deadlineStatus === "overdue"
                                ? "bg-[#fff0ed] text-[#d75c42]"
                                : "bg-[#fff6e6] text-[#bd7c22]"
                            }`}
                          >
                            <Icon name="alert" className="size-3" />
                            {task.deadline}
                          </span>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
                {shownTasks.length === 0 && (
                  <p className="py-12 text-center text-sm text-[#9296a3]">
                    {searchQuery
                      ? `Nenhuma tarefa encontrada para “${searchQuery}”.`
                      : "Nenhuma atividade neste filtro."}
                  </p>
                )}
              </div>
            </section>

            <aside className="space-y-5">
              <section className="rounded-2xl bg-[#20243a] p-6 text-white shadow-[0_12px_30px_rgba(28,33,53,.14)]">
                <div className="mb-6 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-white/55">Progresso semanal</p>
                    <p className="mt-1 text-[27px] font-extrabold tracking-[-.04em]">72%</p>
                  </div>
                  <div
                    className="relative grid size-14 place-items-center rounded-full"
                    style={{ background: "conic-gradient(#8586ff 0 72%, #35394f 72% 100%)" }}
                  >
                    <div className="grid size-10 place-items-center rounded-full bg-[#20243a]">
                      <Icon name="target" className="size-5 text-[#999aff]" />
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 border-t border-white/10 pt-5">
                  <div>
                    <p className="text-xl font-extrabold">18</p>
                    <p className="mt-1 text-[10px] font-medium text-white/45">Concluídas</p>
                  </div>
                  <div>
                    <p className="text-xl font-extrabold">7</p>
                    <p className="mt-1 text-[10px] font-medium text-white/45">Pendentes</p>
                  </div>
                </div>
              </section>

              <section className="rounded-2xl border border-[#e5e7ec] bg-white p-5 shadow-[0_6px_24px_rgba(27,36,55,.035)]">
                <div className="mb-5 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-extrabold">Calendário mensal</h3>
                    <p className="mt-1 text-[10px] font-medium text-[#9b9faa]">
                      Visão geral das atividades
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => moveCalendarMonth(-1)}
                      className="grid size-7 place-items-center rounded-lg text-[#8e93a1] transition hover:bg-[#f4f4f8] hover:text-[#4d5260]"
                      aria-label="Mês anterior"
                    >
                      <Icon name="chevron-left" className="size-4" />
                    </button>
                    <button
                      onClick={() => moveCalendarMonth(1)}
                      className="grid size-7 place-items-center rounded-lg text-[#8e93a1] transition hover:bg-[#f4f4f8] hover:text-[#4d5260]"
                      aria-label="Próximo mês"
                    >
                      <Icon name="chevron-right" className="size-4" />
                    </button>
                  </div>
                </div>

                <div className="mb-4 flex items-center justify-between">
                  <p className="text-[13px] font-extrabold text-[#3c4250]">
                    {monthNames[calendarMonth.month]}{" "}
                    <span className="font-semibold text-[#9a9eaa]">{calendarMonth.year}</span>
                  </p>
                  {(calendarMonth.month !== 10 || calendarMonth.year !== 2024) && (
                    <button
                      onClick={() => {
                        setCalendarMonth({ month: 10, year: 2024 });
                        setSelectedCalendarDay(16);
                      }}
                      className="text-[10px] font-bold text-[#5b5ce2] hover:underline"
                    >
                      Hoje
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-7 gap-y-1">
                  {["S", "T", "Q", "Q", "S", "S", "D"].map((day, index) => (
                    <div
                      key={`${day}-${index}`}
                      className="mb-1.5 grid h-6 place-items-center text-[9px] font-extrabold text-[#b0b3bd]"
                    >
                      {day}
                    </div>
                  ))}
                  {Array.from({ length: monthPadding }).map((_, index) => (
                    <div key={`empty-${index}`} className="h-9" />
                  ))}
                  {Array.from({ length: monthDays }, (_, index) => index + 1).map((day) => {
                    const isSelected = selectedCalendarDay === day;
                    const hasActivity =
                      calendarMonth.month === 10 &&
                      calendarMonth.year === 2024 &&
                      [16, 17, 18, 21].includes(day);

                    return (
                      <button
                        key={day}
                        onClick={() => {
                          setSelectedCalendarDay(day);
                          if (calendarMonth.month === 10 && calendarMonth.year === 2024) {
                            setSelectedDate(day);
                          }
                        }}
                        className={`relative mx-auto grid size-9 place-items-center rounded-xl text-[11px] font-bold transition ${
                          isSelected
                            ? "bg-[#5b5ce2] text-white shadow-[0_4px_10px_rgba(91,92,226,.22)]"
                            : "text-[#666c7a] hover:bg-[#f2f2fb] hover:text-[#5557d9]"
                        }`}
                        aria-label={`${day} de ${monthNames[calendarMonth.month]}`}
                      >
                        {day}
                        {hasActivity && (
                          <span
                            className={`absolute bottom-1 size-1 rounded-full ${
                              isSelected ? "bg-white" : "bg-[#6a6be8]"
                            }`}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>
            </aside>
          </div>
        </div>
      </main>
    </div>
  );
}

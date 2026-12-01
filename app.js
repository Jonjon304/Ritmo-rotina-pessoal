'use strict';

const ICONS = {
  layout:
    '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18M9 9v12"/>',
  gift:
    '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13"/><path d="M12 8H7.5A2.5 2.5 0 1 1 10 5.5L12 8Zm0 0h4.5A2.5 2.5 0 1 0 14 5.5L12 8Z"/>',
  settings:
    '<path d="m9 3-1 3-3 1v3l-2 2 2 2v3l3 1 1 3h6l1-3 3-1v-3l2-2-2-2V7l-3-1-1-3Z"/><circle cx="12" cy="12" r="3"/>',
  moon:
    '<path d="M20.5 13A9 9 0 0 1 11 3.5 9 9 0 1 0 20.5 13Z"/>',
  sun:
    '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  sunset:
    '<path d="M3 17h18M5 21h14M6 13a6 6 0 0 1 12 0M12 2v3M3 7l2 2m14 0 2-2"/>',
  plus:
    '<path d="M12 5v14M5 12h14"/>',
  check:
    '<path d="m5 12 4 4L19 6"/>',
  clock:
    '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  repeat:
    '<path d="M17 2l4 4-4 4M3 11V8a2 2 0 0 1 2-2h16M7 22l-4-4 4-4m14-1v3a2 2 0 0 1-2 2H3"/>',
  edit:
    '<path d="m15 5 4 4M4 20l5-1L21 7a2.8 2.8 0 0 0-4-4L5 15Z"/>',
  coin:
    '<circle cx="12" cy="12" r="9"/><path d="m13 6-5 7h4l-1 5 5-7h-4Z"/>',
  download:
    '<path d="M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5"/>',
  upload:
    '<path d="M12 16V3m-4 4 4-4 4 4M4 16v5h16v-5"/>',
  flame:
    '<path d="M12 3c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-6 1-9.5Z"/>',
  folder:
    '<path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2.5h8.5A1.5 1.5 0 0 1 21 9v9.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5Z"/>',
  music:
    '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  code:
    '<path d="m8 7-5 5 5 5m8-10 5 5-5 5M14 4l-4 16"/>',
  user:
    '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  book:
    '<path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H20v15H5.5A1.5 1.5 0 0 0 4 19.5Zm0 15A1.5 1.5 0 0 0 5.5 21H20"/>',
  back:
    '<path d="M15 5 8 12l7 7"/>',
  up:
    '<path d="m6 15 6-6 6 6"/>',
  down:
    '<path d="m6 9 6 6 6-6"/>',
  link:
    '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  calendar:
    '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4m8-4v4"/>',
  trash:
    '<path d="M4 7h16M10 11v6m4-6v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  swap:
    '<path d="M7 4 3 8l4 4M3 8h14m0 12 4-4-4-4m4 4H7"/>',
  skip:
    '<path d="m5 5 9 7-9 7Z"/><path d="M19 5v14"/>',
  note:
    '<path d="M5 3h10l4 4v14H5Z"/><path d="M14 3v5h5M9 13h6m-6 4h4"/>'
};

const icon = (name) => `
  <svg viewBox="0 0 24 24" aria-hidden="true">
    ${ICONS[name] || ICONS.gift}
  </svg>
`;

const $ = (selector) => document.querySelector(selector);

const esc = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (character) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      })[character]
  );

// Armazenamento e regras fixas de pontuação.
const STORAGE_KEY = 'ritmo-v1';
const XP_PER_TASK = 20;
const XP_PER_REWARD = 1000;

const DAY_NAMES = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado'
];

const SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

const PERIODS = {
  manha: ['Manhã', 'sun', 'sun'],
  tarde: ['Tarde', 'sunset', 'afternoon'],
  noite: ['Noite', 'moon', 'night']
};

// Tipos de repetição: 'once' aparece só na data escolhida,
// 'weekly' no mesmo dia da semana e 'daily' em todos os dias.
const REPEATS = {
  once: 'Não repetir (só nesta data)',
  weekly: 'Toda semana',
  daily: 'Todos os dias'
};

const today = () => new Date();

const dateKey = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate()
  ).padStart(2, '0')}`;

const uid = () =>
  crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

// Converte "AAAA-MM-DD" em data ao meio-dia (evita problemas de fuso).
const parseKey = (key) => new Date(key + 'T12:00:00');

function addDays(date, amount) {
  const copy = new Date(date);
  copy.setHours(12, 0, 0, 0);
  copy.setDate(copy.getDate() + amount);
  return copy;
}

// Segunda-feira da semana da data informada.
function weekStart(date) {
  const copy = new Date(date);
  copy.setHours(12, 0, 0, 0);
  copy.setDate(copy.getDate() - ((copy.getDay() + 6) % 7));
  return copy;
}

// Funções de limpeza usadas ao ler dados salvos ou importados:
// tudo que vier em formato inesperado vira um valor padrão seguro.
const cleanText = (value, max) =>
  typeof value === 'string' ? value.slice(0, max) : '';
const cleanChoice = (value, options, fallback) =>
  typeof value === 'string' && Object.hasOwn(options, value) ? value : fallback;
const cleanKey = (value) => (validDateKey(value) ? value : '');
const cleanId = (value) =>
  typeof value === 'string' && value.length > 0 && value.length <= 100
    ? value
    : uid();
const cleanInt = (value, min, max, fallback) =>
  Number.isInteger(value) && value >= min && value <= max ? value : fallback;

// Gera ids sem repetição ao limpar uma lista (troca ids repetidos por novos).
function idFactory() {
  const used = new Set();
  return (value) => {
    let id = cleanId(value);
    while (used.has(id)) id = uid();
    used.add(id);
    return id;
  };
}

// Ex.: 45 → "45 min", 90 → "1h30", 120 → "2h".
const formatDuration = (minutes) =>
  minutes >= 60
    ? `${Math.floor(minutes / 60)}h${minutes % 60 ? String(minutes % 60).padStart(2, '0') : ''}`
    : `${minutes} min`;

// Novas instalações começam sem tarefas ou recompensas de exemplo.
// O tema inicial acompanha a preferência do sistema.
const createInitialState = () => ({
  version: 1,
  routineRevision: 1,
  theme: window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light',
  tasks: [],
  rewards: [],
  completions: [],
  redemptions: [],
  projects: [],
  studio: defaultStudio()
});

// Verifica datas de calendário sem depender da interpretação de Date.parse.
function validDateKey(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(0);
  date.setFullYear(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

// Dados antigos continuam legíveis; novos backups exigem datas reais.
function isValidData(data, { strictDates = false } = {}) {
  if (
    !data ||
    data.version !== 1 ||
    !['light', 'dark'].includes(data.theme) ||
    !['tasks', 'rewards', 'completions', 'redemptions'].every(
      (key) => Array.isArray(data[key]) && data[key].length <= 100000
    ) ||
    // Projetos e estúdio são opcionais (backups antigos não têm).
    // O conteúdo deles é limpo campo a campo em migrateState.
    (data.projects !== undefined &&
      !(Array.isArray(data.projects) && data.projects.length <= 1000)) ||
    (data.studio !== undefined &&
      !(data.studio && typeof data.studio === 'object' && !Array.isArray(data.studio)))
  ) {
    return false;
  }

  const str = (value, max) =>
    typeof value === 'string' && value.length > 0 && value.length <= max;

  const ids = (items) =>
    items.every((item) => item && typeof item === 'object') &&
    new Set(items.map((item) => item.id)).size === items.length;

  return (
    ids(data.tasks) &&
    ids(data.rewards) &&
    data.tasks.every(
      (task) =>
        str(task.id, 100) &&
        str(task.name, 120) &&
        task.name.trim() &&
        Object.hasOwn(PERIODS, task.period) &&
        typeof task.daily === 'boolean' &&
        Number.isInteger(task.day) &&
        task.day >= 0 &&
        task.day <= 6 &&
        typeof task.time === 'string' &&
        (task.time === '' ||
          /^([01]\d|2[0-3]):[0-5]\d$/.test(task.time)) &&
        (task.repeat === undefined || Object.hasOwn(REPEATS, task.repeat)) &&
        (task.repeat !== 'once' || validDateKey(task.date)) &&
        (task.start === undefined || validDateKey(task.start))
    ) &&
    data.rewards.every(
      (reward) =>
        str(reward.id, 100) &&
        str(reward.name, 120) &&
        reward.name.trim() &&
        typeof reward.description === 'string' &&
        reward.description.length <= 300
    ) &&
    data.completions.every(
      (completion) =>
        completion && typeof completion === 'object' &&
        str(completion.taskId, 100) &&
        typeof completion.date === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(completion.date) &&
        (!strictDates || validDateKey(completion.date))
    ) &&
    new Set(
      data.completions.map(
        (completion) => completion.taskId + '|' + completion.date
      )
    ).size === data.completions.length &&
    data.redemptions.every(
      (redemption) =>
        redemption && typeof redemption === 'object' &&
        str(redemption.name, 120) &&
        typeof redemption.date === 'string' &&
        Number.isFinite(Date.parse(redemption.date))
    ) &&
    data.completions.length * XP_PER_TASK >= data.redemptions.length * XP_PER_REWARD
  );
}

// Converte tarefas antigas (sem o campo "repeat").
// Antes, toda tarefa não diária se repetia semanalmente sem o usuário pedir.
// Agora ela vira uma tarefa de data única: a data da última conclusão ou,
// se nunca foi concluída, a próxima ocorrência (a partir de ontem).
function migrateTask(task, completions) {
  if (Object.hasOwn(REPEATS, task.repeat)) {
    return { ...task, daily: task.repeat === 'daily' };
  }

  if (task.daily) {
    return { ...task, repeat: 'daily' };
  }

  const doneDates = completions
    .filter((completion) => completion.taskId === task.id)
    .map((completion) => completion.date)
    .sort();

  let date = doneDates[doneDates.length - 1];

  if (!date) {
    const next = today();
    next.setHours(12, 0, 0, 0);
    next.setDate(next.getDate() - 1);

    while (next.getDay() !== task.day) {
      next.setDate(next.getDate() + 1);
    }

    date = dateKey(next);
  }

  return { ...task, repeat: 'once', date };
}

function migrateState(data) {
  return {
    ...data,
    routineRevision: 2,
    tasks: data.tasks.map((task) => migrateTask(task, data.completions)),
    projects: sanitizeProjects(data.projects),
    studio: sanitizeStudio(data.studio)
  };
}

// Índice das conclusões ("id|data"), montado uma vez e reaproveitado.
// Sem ele, cada consulta percorria a lista inteira (lento com anos de histórico).
// É refeito quando a lista é trocada (filter) ou muda de tamanho (push).
let completionIndex = { source: null, length: -1, keys: new Set() };

function completionKeys() {
  if (
    completionIndex.source !== state.completions ||
    completionIndex.length !== state.completions.length
  ) {
    completionIndex = {
      source: state.completions,
      length: state.completions.length,
      keys: new Set(state.completions.map((c) => c.taskId + '|' + c.date))
    };
  }
  return completionIndex.keys;
}

// Conclusões de qualquer origem (tarefa, aula do estúdio ou item de projeto).
function hasCompletion(taskId, key) {
  return completionKeys().has(taskId + '|' + key);
}

function removeCompletion(taskId, key) {
  state.completions = state.completions.filter(
    (completion) => !(completion.taskId === taskId && completion.date === key)
  );
}

// Carrega os dados do navegador.
let state;
let storageError = false;

try {
  const stored = localStorage.getItem(STORAGE_KEY);

  if (stored) {
    state = JSON.parse(stored);

    if (!isValidData(state)) {
      throw Error('Dados inválidos');
    }
  } else {
    state = createInitialState();
  }
} catch {
  state = createInitialState();
  storageError = true;
}

// Atualiza o formato das tarefas sem apagar nada do que já foi salvo.
state = migrateState(state);

let page = 'rotina';
let selectedDate = today();
let editing = null;
let confirmAction = null;
let toastTimer;

function persist() {
  // Não sobrescreve dados que não puderam ser lidos; a importação pode recuperá-los.
  if (storageError) {
    toast('Dados locais indisponíveis. Importe um backup antes de salvar alterações.');
    return false;
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    toast(
      'Não foi possível salvar. Exporte seus dados para preservar as alterações.'
    );
    return false;
  }
}

function balance() {
  return state.completions.length * XP_PER_TASK - state.redemptions.length * XP_PER_REWARD;
}

// Dias seguidos com pelo menos uma tarefa concluída.
// Se hoje ainda não teve conclusão, a sequência conta a partir de ontem.
function streak() {
  const days = new Set(state.completions.map((completion) => completion.date));
  const cursor = today();
  cursor.setHours(12, 0, 0, 0);

  if (!days.has(dateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }

  let count = 0;

  while (days.has(dateKey(cursor))) {
    count++;
    cursor.setDate(cursor.getDate() - 1);
  }

  return count;
}

function occursOn(task, date) {
  const key = dateKey(date);

  if (task.repeat === 'once') {
    return task.date === key;
  }

  // Tarefas repetidas não aparecem em dias anteriores à sua criação.
  if (task.start && key < task.start) {
    return false;
  }

  return task.repeat === 'daily' || task.day === date.getDay();
}

function tasksFor(date) {
  return state.tasks.filter((task) => occursOn(task, date));
}

function done(task, date = selectedDate) {
  return hasCompletion(task.id, dateKey(date));
}

function toast(message) {
  $('#toast').textContent = message;
  $('#toast').classList.add('show');

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    $('#toast').classList.remove('show');
  }, 3800);
}

// Tema claro e escuro.
function applyTheme() {
  document.body.classList.toggle('dark', state.theme === 'dark');

  $('.theme-toggle').innerHTML =
    icon(state.theme === 'dark' ? 'sun' : 'moon') +
    (state.theme === 'dark' ? 'Tema claro' : 'Tema escuro');

  $('.theme-toggle').setAttribute(
    'aria-label',
    state.theme === 'dark'
      ? 'Ativar tema claro'
      : 'Ativar tema escuro'
  );
}

function setTheme(theme) {
  state.theme = theme;
  persist();
  applyTheme();
  render();
}

function heading(eyebrow, title, description, button = '') {
  return `
    <div class="heading">
      <div>
        <h1>${title}</h1>
        ${description ? `<p class="subtext">${description}</p>` : ''}
      </div>
      ${button}
    </div>
  `;
}

function newTaskButton() {
  return `
    <button class="button primary" data-action="new-task">
      ${icon('plus')}Nova tarefa
    </button>
  `;
}

function visibleDates() {
  const start = today();
  start.setHours(12, 0, 0, 0);
  start.setDate(start.getDate() - 1);

  return Array.from({ length: 9 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return date;
  });
}

function canComplete(date) {
  const dates = visibleDates();
  const key = dateKey(date);
  return key === dateKey(dates[0]) || key === dateKey(dates[1]);
}

function fmtDate(date, options) {
  return new Intl.DateTimeFormat('pt-BR', options).format(date);
}

// Ex.: "05 dez".
function shortDate(date) {
  return fmtDate(date, { day: '2-digit', month: 'short' }).replace('.', '').replace(' de ', ' ');
}

// Limite de itens de projeto na rotina; o restante fica a um toque, em Projetos.
const ROUTINE_PROJECT_LIMIT = 12;

// Itens do dia: tarefas, aula do estúdio e itens de projeto com data.
function dayItems(date) {
  const tasks = tasksFor(date);
  const studio = studioEntry(date);
  const projectItems = projectEntriesFor(date);

  const total = tasks.length + (studio ? 1 : 0) + projectItems.length;
  const completed =
    tasks.filter((task) => done(task, date)).length +
    (studio?.done ? 1 : 0) +
    projectItems.filter((entry) => entry.done).length;

  return { tasks, studio, projectItems, total, completed };
}

// Tela da rotina.
function routine() {
  const day = dayItems(selectedDate);
  const list = day.tasks;
  const completed = day.completed;
  const percentage = day.total
    ? Math.round((completed / day.total) * 100)
    : 0;

  const xp = balance();
  const days = streak();
  const week = visibleDates();
  const isToday = dateKey(selectedDate) === dateKey(today());
  const isYesterday = dateKey(selectedDate) === dateKey(week[0]);
  const yesterday = dayItems(week[0]);
  const pendingYesterday = yesterday.total - yesterday.completed;

  const dateLabel = fmtDate(selectedDate, {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  });

  return (
    heading(
      '',
      'Minha rotina',
      dateLabel.charAt(0).toUpperCase() +
        dateLabel.slice(1) +
        (isToday ? ' · Hoje' : ''),
      newTaskButton()
    ) +
    `
    <section class="day-summary" aria-label="Resumo do dia">
      <div class="summary-progress">
        <div>
          <strong>${completed} de ${day.total} ${day.total === 1 ? 'item concluído' : 'itens concluídos'}</strong>
          <span>${percentage}% do dia</span>
        </div>

        <div
          class="progress"
          role="progressbar"
          aria-label="Progresso do dia"
          aria-valuenow="${percentage}"
          aria-valuemin="0"
          aria-valuemax="100"
        >
          <span style="width:${percentage}%"></span>
        </div>
      </div>

      <div class="summary-balance summary-streak">
        ${icon('flame')}
        <div>
          <strong>${days} <small>${days === 1 ? 'dia' : 'dias'}</small></strong>
          <p class="subtext">Sequência</p>
        </div>
      </div>

      <div class="summary-balance">
        ${icon('coin')}
        <div>
          <strong>${xp.toLocaleString('pt-BR')} <small>XP</small></strong>
          <p class="subtext">Saldo disponível</p>
        </div>
      </div>
    </section>

    <section aria-label="Dias da semana">
      <div class="week-header">
        <span class="section-label">Sua rotina</span>

        <div class="week-nav">
          ${fmtDate(week[0], {
            day: '2-digit',
            month: 'short'
          }).replace('.', '')}
          –
          ${fmtDate(week[8], {
            day: '2-digit',
            month: 'short'
          }).replace('.', '')}

          <button class="text-button" data-action="today">
            Hoje
          </button>
        </div>
      </div>

      <div class="week">
        ${week
          .map(
            (date) => `
            <button
              class="day ${
                dateKey(date) === dateKey(selectedDate) ? 'selected' : ''
              } ${dateKey(date) === dateKey(today()) ? 'today' : ''}"
              data-date="${dateKey(date)}"
              aria-pressed="${dateKey(date) === dateKey(selectedDate)}"
              ${
                dateKey(date) === dateKey(today())
                  ? 'aria-current="date"'
                  : ''
              }
            >
              <span class="day-label">${dateKey(date) === dateKey(week[0]) ? 'Ontem' : dateKey(date) === dateKey(week[1]) ? 'Hoje' : SHORT[date.getDay()]}</span>
              <span class="day-number">
                ${String(date.getDate()).padStart(2, '0')}
              </span>
            </button>
          `
          )
          .join('')}
      </div>
    </section>

    ${
      isYesterday
        ? '<p class="date-notice">Último dia para concluir as tarefas de ontem.</p>'
        : !isToday
          ? '<p class="date-notice">Você pode planejar a rotina. A conclusão fica disponível no dia da tarefa e no dia seguinte.</p>'
          : pendingYesterday
            ? `<p class="date-notice">${pendingYesterday} ${pendingYesterday === 1 ? 'item de ontem ainda pode ser concluído' : 'itens de ontem ainda podem ser concluídos'} hoje.</p>`
            : ''
    }

    <div class="periods-grid">
      ${Object.entries(PERIODS)
        .map(([key, [name, iconName, className]]) => {
          const items = list
            .filter((task) => task.period === key)
            .sort((a, b) =>
              (a.time || '99:99').localeCompare(b.time || '99:99')
            );
          const studioHere = day.studio && day.studio.period === key;
          const rows =
            (studioHere ? studioRow(day.studio) : '') +
            items.map(taskRow).join('');
          const count = items.length + (studioHere ? 1 : 0);

          return `
            <section
              class="period"
              aria-label="Tarefas da ${name.toLowerCase()}"
            >
              <div class="period-heading">
                <div class="period-title">
                  <span class="${className}">${icon(iconName)}</span>
                  ${name}
                  <span class="period-count">${count}</span>
                </div>

                <button
                  class="icon-button"
                  data-action="new-task"
                  data-period="${key}"
                  aria-label="Adicionar tarefa: ${name}"
                >
                  ${icon('plus')}
                </button>
              </div>

              <div class="task-list">
                ${rows || '<div class="empty">Nenhuma tarefa.</div>'}
              </div>
            </section>
          `;
        })
        .join('')}
    </div>

    ${
      day.projectItems.length
        ? `
          <section class="routine-projects" aria-label="Itens de projetos">
            <div class="period-heading">
              <div class="period-title">
                <span class="project-color">${icon('folder')}</span>
                Projetos
                <span class="period-count">${day.projectItems.length}</span>
              </div>
            </div>
            <div class="task-list">
              ${day.projectItems.slice(0, ROUTINE_PROJECT_LIMIT).map(projectItemRow).join('')}
              ${
                day.projectItems.length > ROUTINE_PROJECT_LIMIT
                  ? `<button class="more-items" data-page="projetos">
                      Mais ${day.projectItems.length - ROUTINE_PROJECT_LIMIT} itens nos seus projetos →
                    </button>`
                  : ''
              }
            </div>
          </section>
        `
        : ''
    }

    <p class="routine-hint">
      20 XP por tarefa, aula ou item de projeto concluído · 1.000 XP por recompensa
    </p>
  `
  );
}

function taskRow(task) {
  const completed = done(task);
  const available = canComplete(selectedDate);

  return `
    <div class="task ${completed ? 'done' : ''}">
      <button
        class="check ${completed ? 'checked' : ''}"
        data-complete="${esc(task.id)}"
        aria-label="${completed ? 'Desfazer conclusão' : 'Concluir'}: ${esc(task.name)}"
        aria-pressed="${completed}"
        ${available ? '' : 'disabled'}
      >
        ${completed ? icon('check') : ''}
      </button>

      <div class="task-info">
        <p class="task-title">${esc(task.name)}</p>

        <div class="task-meta">
          <span>${icon('clock')}${task.time || 'Sem horário'}</span>
          ${
            task.repeat === 'daily'
              ? `<span>${icon('repeat')}Todos os dias</span>`
              : task.repeat === 'weekly'
                ? `<span>${icon('repeat')}Toda ${SHORT[task.day].toLowerCase()}</span>`
                : ''
          }
        </div>
      </div>

      <button
        class="icon-button edit-task"
        data-edit-task="${esc(task.id)}"
        aria-label="Editar ${esc(task.name)}"
      >
        ${icon('edit')}
      </button>
    </div>
  `;
}

// Tela das recompensas.
function rewards() {
  const xp = balance();

  return (
    heading(
      '',
      'Recompensas',
      'Cada recompensa custa 1.000 XP.',
      `
        <button class="button primary" data-action="new-reward">
          ${icon('plus')}Nova recompensa
        </button>
      `
    ) +
    `
    <div class="notice balance-notice">
      ${icon('coin')}
      <span>
        Saldo disponível: <strong>${xp.toLocaleString('pt-BR')} XP</strong>
      </span>
    </div>

    <div class="rewards-grid">
      ${
        state.rewards
          .map(
            (reward) => `
            <article class="reward-card">
              <button
                class="icon-button"
                data-edit-reward="${esc(reward.id)}"
                aria-label="Editar ${esc(reward.name)}"
              >
                ${icon('edit')}
              </button>

              <div class="gift-art">${icon('gift')}</div>

              <h3>${esc(reward.name)}</h3>

              ${
                reward.description
                  ? `<p class="reward-description">${esc(reward.description)}</p>`
                  : ''
              }

              <div class="reward-cost">1.000 XP</div>

              <button
                class="button ${xp >= XP_PER_REWARD ? 'primary' : 'secondary'}"
                data-redeem="${esc(reward.id)}"
                ${xp < XP_PER_REWARD ? 'disabled' : ''}
              >
                ${
                  xp >= XP_PER_REWARD
                    ? 'Resgatar'
                    : `Faltam ${(XP_PER_REWARD - xp).toLocaleString('pt-BR')} XP`
                }
              </button>
            </article>
          `
          )
          .join('') ||
        '<div class="panel empty">Adicione sua primeira recompensa.</div>'
      }
    </div>

    ${
      state.redemptions.length
        ? `
          <section class="history panel">
            <h2>Resgates</h2>

            ${state.redemptions
              .slice()
              .reverse()
              .map(
                (redemption) => `
                <div class="history-row">
                  <div>
                    ${esc(redemption.name)}
                    <p class="subtext">
                      ${fmtDate(new Date(redemption.date), {
                        dateStyle: 'short'
                      })}
                    </p>
                  </div>
                  <span>−1.000 XP</span>
                </div>
              `
              )
              .join('')}
          </section>
        `
        : ''
    }
  `
  );
}

let backupFeedback = '';
let backupError = false;

function backupStatus(message, error = false) {
  backupFeedback = message;
  backupError = error;

  const element = $('#backup-feedback');

  if (element) {
    element.textContent = message;
    element.classList.toggle('error', error);
  }

  toast(message);
}

// Tela das configurações.
function settings() {
  return (
    heading('', 'Configurações', 'Tema e backup da sua rotina.') +
    `
    <div class="settings-grid">
      <section class="panel">
        <h2>Aparência</h2>

        <div class="theme-choices">
          <button
            class="theme-choice ${state.theme === 'light' ? 'active' : ''}"
            data-theme="light"
            aria-pressed="${state.theme === 'light'}"
          >
            ${icon('sun')}Claro
          </button>

          <button
            class="theme-choice ${state.theme === 'dark' ? 'active' : ''}"
            data-theme="dark"
            aria-pressed="${state.theme === 'dark'}"
          >
            ${icon('moon')}Escuro
          </button>
        </div>
      </section>

      <section class="panel">
        <h2>Backup dos dados</h2>

        <p class="subtext">
          Tarefas, projetos, estúdio, XP e recompensas ficam salvos neste navegador.
        </p>

        <div class="backup-actions">
          <button class="button secondary" data-action="export">
            ${icon('download')}Exportar backup
          </button>

          <button class="button secondary" data-action="import">
            ${icon('upload')}Importar backup
          </button>
        </div>

        <p class="backup-help">
          Para trocar de dispositivo, exporte o arquivo JSON e importe
          no outro. A importação substitui os dados atuais após sua confirmação.
        </p>

        <p
          id="backup-feedback"
          class="backup-feedback ${backupError ? 'error' : ''}"
          role="status"
        >${esc(backupFeedback)}</p>
      </section>

      <p class="rules-note">
        Limpar os dados do navegador apaga sua rotina. Guarde um backup.
      </p>
    </div>
  `
  );
}

function render() {
  document.querySelectorAll('.nav').forEach((button) => {
    button.classList.toggle('active', button.dataset.page === page);
  });

  const pages = {
    rotina: routine,
    projetos: projectsPage,
    estudio: studioPage,
    recompensas: rewards,
    configuracoes: settings
  };

  $('#main').innerHTML = (pages[page] || routine)();
}

// Formulário genérico, usado pelos módulos de projetos e estúdio.
// config: { eyebrow, title, body, submitLabel, onSubmit(form, element),
//           onOpen(element), onDelete() }
// onSubmit devolve false para manter o formulário aberto (ex.: erro de validação).
function openForm(config) {
  editing = { form: config };
  $('#editor').classList.toggle('wide', Boolean(config.wide));

  $('#modal-eyebrow').textContent = config.eyebrow || '';
  $('#modal-title').textContent = config.title;
  $('#form-fields').innerHTML = config.body;
  $('#editor-submit').textContent = config.submitLabel || 'Salvar';

  $('.delete-button')?.remove();

  if (config.onDelete) {
    const button = document.createElement('button');

    button.type = 'button';
    button.className = 'delete-button';
    button.textContent = config.deleteLabel || 'Excluir';

    button.addEventListener('click', () => {
      $('#editor').close();
      config.onDelete();
    });

    $('.modal-actions').prepend(button);
  }

  // onOpen deve adicionar ouvintes só em elementos de #form-fields,
  // que são recriados a cada abertura (o <form> em si é permanente).
  config.onOpen?.($('#editor-form'));
  $('#editor').showModal();
  $('#form-fields').querySelector('input:not([type=checkbox]),select,textarea')?.focus();
}

// Salva e atualiza a tela, mostrando a mensagem só se o salvamento funcionou.
function commit(message) {
  const saved = persist();
  render();
  if (saved && message) toast(message);
  return saved;
}

// Formulário de criação e edição.
function openEditor(kind, id = null, period = 'manha') {
  const isTask = kind === 'task';

  const item = id
    ? (isTask ? state.tasks : state.rewards).find(
        (entry) => entry.id === id
      )
    : null;

  if (id && !item) return;

  editing = { kind, id };

  $('#editor').classList.remove('wide');
  $('#editor-submit').textContent = 'Salvar';

  $('#modal-eyebrow').textContent =
    isTask ? 'SUA ROTINA' : 'SUA MOTIVAÇÃO';

  $('#modal-title').textContent =
    `${id ? 'Editar' : 'Nova'} ${isTask ? 'tarefa' : 'recompensa'}`;

  $('#form-fields').innerHTML =
    `
      <label for="item-name">
        Nome ${isTask ? 'da tarefa' : 'da recompensa'}
      </label>

      <input
        name="name"
        id="item-name"
        required
        maxlength="120"
        value="${esc(item?.name || '')}"
        placeholder="${
          isTask
            ? 'Ex.: caminhar por 20 minutos'
            : 'Ex.: uma tarde de cinema'
        }"
      >
    ` +
    (isTask
      ? `
        <div class="field-grid">
          <div>
            <label for="item-period">Período</label>

            <select name="period" id="item-period">
              ${Object.entries(PERIODS)
                .map(
                  ([key, value]) => `
                  <option
                    value="${key}"
                    ${(item?.period || period) === key ? 'selected' : ''}
                  >
                    ${value[0]}
                  </option>
                `
                )
                .join('')}
            </select>
          </div>

          <div>
            <label for="item-time">
              Horário <span class="subtext">(opcional)</span>
            </label>

            <input
              name="time"
              id="item-time"
              type="time"
              value="${esc(item?.time || '')}"
            >
          </div>
        </div>

        <p class="form-note">
          Você escolhe o período. O horário não muda essa escolha.
        </p>

        <label for="item-repeat">Repetição</label>

        <select name="repeat" id="item-repeat">
          ${Object.entries(REPEATS)
            .map(
              ([key, label]) => `
              <option
                value="${key}"
                ${(item?.repeat || 'once') === key ? 'selected' : ''}
              >
                ${label}
              </option>
            `
            )
            .join('')}
        </select>

        <div id="date-field">
          <label for="item-date">Data</label>

          <input
            name="date"
            id="item-date"
            type="date"
            value="${esc(item?.date || dateKey(selectedDate))}"
          >
        </div>

        <div id="day-field">
          <label for="item-day">Dia da semana</label>

          <select name="day" id="item-day">
            ${[1, 2, 3, 4, 5, 6, 0]
              .map(
                (day) => `
                <option
                  value="${day}"
                  ${
                    day === (item?.day ?? selectedDate.getDay())
                      ? 'selected'
                      : ''
                  }
                >
                  ${DAY_NAMES[day]}
                </option>
              `
              )
              .join('')}
          </select>
        </div>

        <p class="form-note" id="repeat-note"></p>

        <div class="fixed-value">
          ${icon('coin')}20 XP por conclusão · valor fixo
        </div>
      `
      : `
        <label for="item-description">
          Descrição <span class="subtext">(opcional)</span>
        </label>

        <textarea
          id="item-description"
          name="description"
          maxlength="300"
          placeholder="Um incentivo do seu jeito…"
        >${esc(item?.description || '')}</textarea>

        <div class="fixed-value">
          ${icon('gift')}1.000 XP por resgate · valor fixo
        </div>
      `);

  const oldDelete = $('.delete-button');

  if (oldDelete) {
    oldDelete.remove();
  }

  if (id) {
    const button = document.createElement('button');

    button.type = 'button';
    button.className = 'delete-button';
    button.textContent = 'Excluir';

    button.addEventListener('click', () => {
      const target = { ...editing };

      $('#editor').close();

      askConfirm(
        'Excluir ' + (isTask ? 'tarefa' : 'recompensa') + '?',
        `“${item.name}” será removida${
          isTask
            ? ' de todos os dias. O XP já conquistado será mantido'
            : '. O histórico de resgates será mantido'
        }.`,
        () => {
          const collection = isTask ? 'tasks' : 'rewards';

          state[collection] = state[collection].filter(
            (entry) => entry.id !== target.id
          );

          const saved = persist();
          render();
          if (saved) toast('Item excluído.');
        }
      );
    });

    $('.modal-actions').prepend(button);
  }

  if (isTask) {
    const repeat = $('#item-repeat');

    const update = () => {
      const value = repeat.value;

      $('#date-field').hidden = value !== 'once';
      $('#item-date').required = value === 'once';
      $('#day-field').hidden = value !== 'weekly';

      $('#repeat-note').textContent =
        value === 'once'
          ? 'A tarefa aparece só na data escolhida.'
          : value === 'weekly'
            ? 'A tarefa se repete toda semana no dia escolhido.'
            : 'A tarefa aparece todos os dias.';
    };

    repeat.addEventListener('change', update);
    update();
  }

  $('#editor').showModal();
  $('#item-name').focus();
}

function askConfirm(title, description, action) {
  $('#confirm-title').textContent = title;
  $('#confirm-description').textContent = description;
  confirmAction = action;

  $('#confirmation').showModal();
}

// Salva a tarefa ou recompensa criada/editada.
$('#editor-form').addEventListener('submit', (event) => {
  event.preventDefault();

  const form = new FormData(event.target);

  if (editing?.form) {
    if (editing.form.onSubmit(form, event.target) !== false) {
      $('#editor').close();
    }
    return;
  }

  const name = form.get('name').trim();

  if (!name) {
    $('#item-name').setCustomValidity(
      'Informe um nome para continuar.'
    );
    $('#item-name').reportValidity();
    return;
  }

  const { kind, id } = editing;
  const list = state[kind === 'task' ? 'tasks' : 'rewards'];
  const index = id ? list.findIndex((entry) => entry.id === id) : -1;
  const previous = index >= 0 ? list[index] : null;

  let task = null;

  if (kind === 'task') {
    const repeat = Object.hasOwn(REPEATS, form.get('repeat'))
      ? form.get('repeat')
      : 'once';
    const date = form.get('date');

    if (repeat === 'once' && !validDateKey(date)) {
      $('#item-date').setCustomValidity('Escolha uma data válida.');
      $('#item-date').reportValidity();
      return;
    }

    task = {
      id: id || uid(),
      name,
      period: form.get('period'),
      time: form.get('time'),
      repeat,
      daily: repeat === 'daily',
      day: repeat === 'once'
        ? new Date(date + 'T12:00:00').getDay()
        : Number(form.get('day'))
    };

    if (repeat === 'once') {
      task.date = date;
    } else {
      // Guarda o início da repetição para ela não aparecer em dias passados.
      const startKey =
        previous?.start ||
        [dateKey(today()), dateKey(selectedDate)].sort()[0];

      if (!previous || previous.repeat === 'once' || previous.start) {
        task.start = startKey;
      }
    }
  }

  const item =
    kind === 'task'
      ? task
      : {
          id: id || uid(),
          name,
          description: form.get('description').trim()
        };

  if (index >= 0) {
    list[index] = item;
  } else {
    // Também cobre o caso de o item ter sido excluído em outra aba.
    list.push(item);
  }

  const saved = persist();
  $('#editor').close();
  render();

  if (saved) {
    toast(
      id
        ? 'Alterações salvas.'
        : kind === 'task'
          ? 'Nova tarefa adicionada.'
          : 'Sua recompensa foi criada.'
    );
  }
});

// Qualquer alteração limpa os avisos de validação do formulário inteiro.
// Assim, um aviso em um campo (ex.: prazo antes do início) some quando
// você corrige outro campo relacionado (ex.: o início).
$('#editor-form').addEventListener('input', (event) => {
  event.currentTarget
    .querySelectorAll('input,select,textarea')
    .forEach((field) => field.setCustomValidity(''));
});

document.querySelectorAll('.close-modal').forEach((button) => {
  button.addEventListener('click', () => {
    $('#editor').close();
  });
});

['#confirm-close', '#confirm-cancel'].forEach((selector) => {
  $(selector).addEventListener('click', () => {
    $('#confirmation').close();
    confirmAction = null;
  });
});

$('#confirm-yes').addEventListener('click', () => {
  const action = confirmAction;
  confirmAction = null;

  $('#confirmation').close();
  action?.();
});

$('#confirmation').addEventListener('cancel', () => {
  confirmAction = null;
});

$('.theme-toggle').addEventListener('click', () => {
  setTheme(state.theme === 'light' ? 'dark' : 'light');
});

// Ações dos botões da interface.
document.addEventListener('click', (event) => {
  const button = event.target.closest('button,a[data-page]');

  if (!button) return;

  if (button.dataset.page) {
    event.preventDefault();
    page = button.dataset.page;

    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  if (button.dataset.theme) {
    setTheme(button.dataset.theme);
  }

  if (button.dataset.date) {
    selectedDate = new Date(button.dataset.date + 'T12:00:00');
    render();
  }

  if (button.dataset.editTask) {
    openEditor('task', button.dataset.editTask);
  }

  if (button.dataset.editReward) {
    openEditor('reward', button.dataset.editReward);
  }

  if (button.dataset.complete) {
    const task = state.tasks.find(
      (entry) => entry.id === button.dataset.complete
    );

    if (task && done(task) && canComplete(selectedDate)) {
      // Desfaz um clique por engano, sem deixar o saldo negativo
      // quando o XP já foi usado em uma recompensa.
      if (balance() < XP_PER_TASK) {
        toast('Não dá para desfazer: esse XP já foi usado em uma recompensa.');
        return;
      }

      const key = dateKey(selectedDate);

      state.completions = state.completions.filter(
        (completion) =>
          !(completion.taskId === task.id && completion.date === key)
      );

      const saved = persist();
      render();
      if (saved) toast('Conclusão desfeita. −20 XP.');
    } else if (
      task &&
      !done(task) &&
      canComplete(selectedDate) &&
      tasksFor(selectedDate).includes(task)
    ) {
      state.completions.push({
        taskId: task.id,
        date: dateKey(selectedDate)
      });

      const saved = persist();
      render();
      if (saved) toast('+20 XP! Mais um passo na sua rotina.');
    }
  }

  if (button.dataset.redeem) {
    const reward = state.rewards.find(
      (entry) => entry.id === button.dataset.redeem
    );

    if (reward && balance() >= XP_PER_REWARD) {
      askConfirm(
        'Resgatar recompensa?',
        `Você vai usar 1.000 XP para resgatar “${reward.name}”.`,
        () => {
          if (balance() < XP_PER_REWARD) {
            return toast('Saldo insuficiente.');
          }

          state.redemptions.push({
            name: reward.name,
            date: new Date().toISOString()
          });

          const saved = persist();
          render();

          if (saved) toast('Recompensa resgatada. Aproveite sua conquista!');
        }
      );
    }
  }

  const action = button.dataset.action;

  if (action === 'new-task') {
    openEditor('task', null, button.dataset.period || 'manha');
  }

  if (action === 'new-reward') {
    openEditor('reward');
  }

  if (action === 'today') {
    selectedDate = today();
    render();
  }

  if (action === 'export') {
    exportBackup();
  }

  if (action === 'import') {
    $('#import-file').value = '';
    $('#import-file').click();
  }
});

// Exporta os dados para um arquivo JSON.
function exportBackup() {
  let url;

  try {
    const blob = new Blob(
      [JSON.stringify(state, null, 2)],
      { type: 'application/json;charset=utf-8' }
    );

    url = URL.createObjectURL(blob);

    const link = document.createElement('a');

    link.href = url;
    link.download = `ritmo-backup-${dateKey(today())}.json`;
    link.hidden = true;

    document.body.append(link);
    link.click();
    link.remove();

    backupStatus('Backup exportado. Guarde o arquivo JSON.');
  } catch {
    backupStatus(
      'Não foi possível exportar o backup. Tente novamente.',
      true
    );
  } finally {
    if (url) {
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    }
  }
}

// Seleciona os campos permitidos de um backup.
function cleanBackup(data) {
  return {
    version: 1,
    routineRevision: 1,
    theme: data.theme,

    tasks: data.tasks.map((task) => ({
      id: task.id,
      name: task.name,
      period: task.period,
      time: task.time,
      daily: task.daily,
      day: task.day,
      ...(task.repeat !== undefined && { repeat: task.repeat }),
      ...(task.date !== undefined && { date: task.date }),
      ...(task.start !== undefined && { start: task.start })
    })),

    rewards: data.rewards.map((reward) => ({
      id: reward.id,
      name: reward.name,
      description: reward.description
    })),

    completions: data.completions.map((completion) => ({
      taskId: completion.taskId,
      date: completion.date
    })),

    redemptions: data.redemptions.map((redemption) => ({
      name: redemption.name,
      date: redemption.date
    })),

    projects: sanitizeProjects(data.projects),
    studio: sanitizeStudio(data.studio)
  };
}

// Importa os dados após validação e confirmação.
$('#import-file').addEventListener('change', async (event) => {
  const file = event.target.files[0];

  event.target.value = '';

  if (!file) return;

  if (file.size > 10 * 1024 * 1024) {
    return backupStatus(
      'O backup deve ter no máximo 10 MB.',
      true
    );
  }

  try {
    const data = JSON.parse(
      (await file.text()).replace(/^\uFEFF/, '')
    );

    if (!isValidData(data, { strictDates: true })) {
      throw Error('invalid');
    }

    const clean = migrateState(cleanBackup(data));

    const xp =
      clean.completions.length * XP_PER_TASK -
      clean.redemptions.length * XP_PER_REWARD;

    askConfirm(
      'Importar backup?',
      `${file.name}\n${clean.tasks.length} tarefas · ${
        clean.rewards.length
      } recompensas · ${clean.projects.length} projetos · ${xp.toLocaleString(
        'pt-BR'
      )} XP\n\nEste backup substituirá os dados atuais. Exporte antes se quiser mantê-los.`,
      () => {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
        } catch {
          return backupStatus(
            'Não foi possível salvar o backup. Os dados atuais foram mantidos.',
            true
          );
        }

        state = clean;
        storageError = false;
        applyTheme();
        selectedDate = today();

        backupFeedback = 'Backup importado com sucesso.';
        backupError = false;

        render();
        backupStatus(backupFeedback);
      }
    );
  } catch {
    backupStatus(
      'Arquivo inválido. Use um backup JSON exportado pelo Ritmo.',
      true
    );
  }
});

// Inicialização da interface.
document.querySelectorAll('[data-icon]').forEach((element) => {
  element.innerHTML = icon(element.dataset.icon);
});

applyTheme();
render();

if (!storageError) {
  persist();
} else {
  toast(
    'Não foi possível ler seus dados locais. Importe um backup para recuperar sua rotina.'
  );
}

// Atualiza o dia quando a página permanece aberta após a meia-noite.
let lastDay = dateKey(today());

setInterval(() => {
  if (lastDay !== dateKey(today())) {
    // Só volta para "hoje" se o usuário estava olhando o dia que acabou.
    if (dateKey(selectedDate) === lastDay) {
      selectedDate = today();
    }

    lastDay = dateKey(today());
    render();
  }
}, 30000);

// Funciona offline e pode ser instalado como aplicativo (somente via HTTP/HTTPS).
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {
      // Sem service worker, o app continua funcionando online.
    });
  });
}

// Atualiza a interface quando outra aba altera os dados.
window.addEventListener('storage', (event) => {
  if (event.key === STORAGE_KEY && event.newValue) {
    try {
      const data = JSON.parse(event.newValue);

      if (isValidData(data)) {
        state = migrateState(data);
        storageError = false;
        applyTheme();
        render();
      }
    } catch {
      // Ignora alterações com conteúdo inválido.
    }
  }
});

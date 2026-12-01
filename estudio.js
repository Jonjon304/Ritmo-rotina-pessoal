'use strict';

// ===================================================================
// Estúdio: um instrumento por semana, em ciclo.
//
// Como o cronograma é calculado:
// - A semana vai de segunda a domingo. "start" guarda a segunda-feira
//   da primeira semana do ciclo.
// - O instrumento da semana é: ciclo[(semanas desde o início - semanas puladas) % tamanho].
//   Por isso, pular uma semana "pausa" o ciclo: na semana seguinte ele continua
//   de onde parou.
// - "overrides" guarda exceções por semana: 'skip' (pausa) ou o id de um
//   instrumento (troca só daquela semana).
// - A aula do dia é sempre a primeira aula ainda não concluída do instrumento.
// - Cada dia de prática concluído gera uma conclusão com taskId 'studio'
//   (20 XP) e um registro em "logs". Práticas extras geram só o registro.
// ===================================================================

// ---------- Instrumentos ----------
// Os instrumentos ficam no estado (studio.instruments) e podem ser criados,
// renomeados, recoloridos e removidos. Remover só arquiva (archived: true):
// o histórico, o plano de aulas e as partes das músicas continuam guardados.
//
// Os 6 instrumentos da V1 mantêm os ids antigos ('bateria', 'baixo'...),
// usados em order, inactive, overrides, lessons, logs e music.parts.
// Instrumentos novos recebem um id aleatório "i-xxxxxx" que nunca muda.

const MAX_INSTRUMENTS = 20; // ativos ao mesmo tempo
const MAX_INSTRUMENT_NAME = 30;
const STUDIO_ID = 'studio';

const DEFAULT_INSTRUMENTS = [
  { id: 'bateria', name: 'Bateria', color: '#c7703a' },
  { id: 'baixo', name: 'Baixo', color: '#5670ad' },
  { id: 'violao', name: 'Violão', color: '#a37a2c' },
  { id: 'guitarra', name: 'Guitarra', color: '#b24f66' },
  { id: 'teclado', name: 'Teclado', color: '#2f8a80' },
  { id: 'voz', name: 'Voz', color: '#8061b0' }
];

const LEGACY_INSTRUMENT_IDS = DEFAULT_INSTRUMENTS.map((entry) => entry.id);

// Paleta sugerida. "dark" é o tom escolhido à mão para o tema escuro;
// no tema claro a cor é escurecida automaticamente até ficar legível.
const INSTRUMENT_PALETTE = [
  { color: '#c7703a', name: 'Laranja', dark: '#e9a073' },
  { color: '#5670ad', name: 'Azul-anil', dark: '#93a9e0' },
  { color: '#a37a2c', name: 'Mostarda', dark: '#d8b56a' },
  { color: '#b24f66', name: 'Vinho', dark: '#e48ea2' },
  { color: '#2f8a80', name: 'Verde-água', dark: '#7ccfc4' },
  { color: '#8061b0', name: 'Roxo', dark: '#b9a0e3' },
  { color: '#3f8a4a', name: 'Verde', dark: '#7fc98a' },
  { color: '#c24a3d', name: 'Vermelho', dark: '#ec968c' },
  { color: '#3b82b8', name: 'Azul', dark: '#86bde6' },
  { color: '#b0569c', name: 'Magenta', dark: '#df98cf' },
  { color: '#6b7a2a', name: 'Oliva', dark: '#b4c46a' },
  { color: '#5a6878', name: 'Ardósia', dark: '#a8b4c2' }
];

const validInstrumentId = (value) =>
  typeof value === 'string' &&
  (LEGACY_INSTRUMENT_IDS.includes(value) || /^i-[a-z0-9]{4,20}$/.test(value));

const validColor = (value) => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);

// Catálogo completo (inclui os removidos) e consultas por id.
const instrumentById = (id) => state.studio.instruments.find((entry) => entry.id === id) || null;
// Instrumento ativo (não removido): o único tipo que aparece em escolhas da interface.
const isInstrument = (id) => {
  const entry = typeof id === 'string' ? instrumentById(id) : null;
  return Boolean(entry && !entry.archived);
};
const instName = (id) => instrumentById(id)?.name || 'Instrumento removido';
// Nome para usar no meio da frase ("semana de violão"). Siglas e nomes com
// maiúsculas no meio (ex.: "MPC", "Teclado Yamaha") ficam como foram escritos.
const instLower = (id) => {
  const name = instName(id);
  return /[A-ZÀ-Ý]/.test(name.slice(1)) ? name : name.charAt(0).toLowerCase() + name.slice(1);
};
// Nome já escapado, para HTML.
const instHtml = (id) => esc(instName(id));
// Ids ativos na ordem escolhida (order só contém instrumentos ativos).
const instrumentIds = () => state.studio.order;
const knownInstrumentIds = () => state.studio.instruments.map((entry) => entry.id);
const archivedInstruments = () => state.studio.instruments.filter((entry) => entry.archived);

function newInstrumentId() {
  const used = new Set(knownInstrumentIds());
  let id;
  do {
    id = 'i-' + Math.random().toString(36).slice(2, 8).padEnd(6, '0');
  } while (used.has(id) || !validInstrumentId(id));
  return id;
}

// ---------- Cores com contraste garantido ----------
// Contraste (WCAG) = diferença de luminosidade entre texto e fundo.
// Meta: 4,5:1 no tema claro (texto pequeno) e 6:1 no escuro (tons mais suaves).

const LIGHT_BACKGROUNDS = ['#ffffff', '#f8f9fb'];
const DARK_BACKGROUNDS = ['#1d2622', '#151c1a'];

const hexToRgb = (hex) => [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16));

function luminance(hex) {
  const [r, g, b] = hexToRgb(hex)
    .map((value) => value / 255)
    .map((value) => (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(first, second) {
  const [high, low] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (high + 0.05) / (low + 0.05);
}

function hexToHsl(hex) {
  const [r, g, b] = hexToRgb(hex).map((value) => value / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];

  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = (max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4) / 6;
  return [h, s, l];
}

function hslToHex([h, s, l]) {
  const channel = (n) => {
    const k = (n + h * 12) % 12;
    const a = s * Math.min(l, 1 - l);
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))))
      .toString(16)
      .padStart(2, '0');
  };
  return '#' + channel(0) + channel(8) + channel(4);
}

// Escurece (direction -1) ou clareia (+1) a cor até atingir o contraste mínimo
// contra todos os fundos informados. Mantém o tom e a saturação.
function fitContrast(hex, backgrounds, target, direction) {
  const [h, s] = hexToHsl(hex);
  let l = hexToHsl(hex)[2];
  let result = hex.toLowerCase();

  for (let step = 0; step < 100; step++) {
    if (Math.min(...backgrounds.map((bg) => contrast(result, bg))) >= target) break;
    l = Math.max(0, Math.min(1, l + direction * 0.01));
    result = hslToHex([h, s, l]);
  }
  return result;
}

const colorCache = new Map();

// Versões da cor para cada tema: { light, dark }.
function instrumentColors(color) {
  const key = color.toLowerCase();
  if (!colorCache.has(key)) {
    const preset = INSTRUMENT_PALETTE.find((entry) => entry.color === key);
    colorCache.set(key, {
      light: fitContrast(key, LIGHT_BACKGROUNDS, 4.5, -1),
      dark: preset ? preset.dark : fitContrast(key, DARK_BACKGROUNDS, 6, 1)
    });
  }
  return colorCache.get(key);
}

// Gera as variáveis --inst-<id> dos dois temas num <style> próprio.
// O CSS continua usando var(--inst-<id>); a troca de tema não exige redesenhar.
// Seguro: ids e cores passam pela limpeza (só a-z, 0-9, "-" e #rrggbb).
let instrumentCss = '';

function applyInstrumentColors() {
  const rules = state.studio.instruments.map((entry) => [entry.id, instrumentColors(entry.color)]);
  const css =
    `:root{${rules.map(([id, colors]) => `--inst-${id}:${colors.light}`).join(';')}}` +
    `body.dark{${rules.map(([id, colors]) => `--inst-${id}:${colors.dark}`).join(';')}}`;

  if (css === instrumentCss) return;
  instrumentCss = css;

  let element = document.getElementById('inst-colors');
  if (!element) {
    element = document.createElement('style');
    element.id = 'inst-colors';
    document.head.append(element);
  }
  element.textContent = css;
}

// Instrumento aberto no "Plano de aulas".
let studioTab = null;

const lessonFromTemplate = (lesson) => ({
  id: uid(),
  module: lesson.m,
  title: lesson.t,
  goal: lesson.g,
  done: ''
});

// Plano padrão dos instrumentos da V1; instrumentos novos começam vazios.
function defaultLessons(instrument) {
  return (LESSON_PLANS[instrument] || []).map(lessonFromTemplate);
}

const hasDefaultPlan = (instrument) => Object.hasOwn(LESSON_PLANS, instrument);

const genericLessons = () => GENERIC_LESSON_PLAN.map(lessonFromTemplate);

function defaultStudio() {
  return {
    enabled: false,
    start: '',
    instruments: DEFAULT_INSTRUMENTS.map((entry) => ({ ...entry })),
    order: [...LEGACY_INSTRUMENT_IDS],
    inactive: [],
    days: [1, 2, 3, 4, 5],
    time: '19:00',
    period: 'noite',
    duration: 45,
    overrides: {},
    lessons: Object.fromEntries(
      LEGACY_INSTRUMENT_IDS.map((id) => [id, defaultLessons(id)])
    ),
    logs: []
  };
}

// Lê o catálogo de instrumentos. Dados da V1 (sem catálogo) recebem os 6 padrões.
function sanitizeInstruments(raw) {
  if (!Array.isArray(raw)) {
    return DEFAULT_INSTRUMENTS.map((entry) => ({ ...entry }));
  }

  const seen = new Set();
  const list = [];

  raw.slice(0, 200).forEach((entry) => {
    if (!entry || typeof entry !== 'object' || !validInstrumentId(entry.id) || seen.has(entry.id)) {
      return;
    }

    const name = cleanText(entry.name, MAX_INSTRUMENT_NAME).replace(/\s+/g, ' ').trim();
    if (!name) return;

    seen.add(entry.id);
    list.push({
      id: entry.id,
      name,
      color: validColor(entry.color)
        ? entry.color.toLowerCase()
        : INSTRUMENT_PALETTE[list.length % INSTRUMENT_PALETTE.length].color,
      ...(entry.archived === true && { archived: true })
    });
  });

  // Limite de ativos: o excedente é arquivado (nada é apagado).
  let active = 0;
  list.forEach((entry) => {
    if (!entry.archived && ++active > MAX_INSTRUMENTS) entry.archived = true;
  });

  if (!list.length) {
    return DEFAULT_INSTRUMENTS.map((entry) => ({ ...entry }));
  }

  // Sempre fica pelo menos um instrumento ativo.
  if (!list.some((entry) => !entry.archived)) {
    delete list[0].archived;
  }

  return list;
}

// Lê os dados do estúdio corrigindo qualquer campo inválido.
function sanitizeStudio(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return defaultStudio();
  }

  const unique = (list, valid) =>
    Array.isArray(list) ? [...new Set(list.filter(valid))] : [];

  const instruments = sanitizeInstruments(raw.instruments);
  const known = new Set(instruments.map((entry) => entry.id));
  const activeIds = instruments.filter((entry) => !entry.archived).map((entry) => entry.id);
  const isActive = (id) => activeIds.includes(id);

  const order = unique(raw.order, isActive);
  activeIds.forEach((id) => order.includes(id) || order.push(id));

  const overrides = {};

  if (raw.overrides && typeof raw.overrides === 'object') {
    Object.entries(raw.overrides)
      .slice(0, 2000)
      .forEach(([key, value]) => {
        if (
          validDateKey(key) &&
          parseKey(key).getDay() === 1 &&
          (value === 'skip' || known.has(value))
        ) {
          overrides[key] = value;
        }
      });
  }

  const freshId = idFactory();
  const lessons = {};

  instruments.forEach(({ id: instrument }) => {
    const list = Object.hasOwn(raw.lessons || {}, instrument) ? raw.lessons[instrument] : null;

    lessons[instrument] = Array.isArray(list)
      ? list
          .slice(0, 300)
          .filter(
            (lesson) =>
              lesson && typeof lesson === 'object' && cleanText(lesson.title, 120).trim()
          )
          .map((lesson) => ({
            id: freshId(lesson.id),
            module: cleanText(lesson.module, 60).trim(),
            title: cleanText(lesson.title, 120).trim(),
            goal: cleanText(lesson.goal, 600),
            done: cleanKey(lesson.done)
          }))
      : defaultLessons(instrument);
  });

  const logs = Array.isArray(raw.logs)
    ? raw.logs
        .slice(-5000)
        .filter(
          (log) =>
            log && typeof log === 'object' &&
            validDateKey(log.date) &&
            known.has(log.instrument)
        )
        .map((log) => ({
          id: freshId(log.id),
          date: log.date,
          instrument: log.instrument,
          minutes: cleanInt(log.minutes, 0, 1440, 0),
          bpm: cleanInt(log.bpm, 0, 400, 0),
          lessonId:
            typeof log.lessonId === 'string' && log.lessonId.length <= 100
              ? log.lessonId
              : '',
          lessonTitle: cleanText(log.lessonTitle, 120),
          lessonDone: log.lessonDone === true,
          xp: log.xp === true,
          notes: cleanText(log.notes, 1000)
        }))
    : [];

  const start = cleanKey(raw.start);

  return {
    enabled: raw.enabled === true && Boolean(start),
    start: start ? dateKey(weekStart(parseKey(start))) : '',
    instruments,
    order,
    inactive: unique(raw.inactive, isActive),
    days: unique(raw.days, (day) => Number.isInteger(day) && day >= 0 && day <= 6),
    time:
      typeof raw.time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(raw.time)
        ? raw.time
        : '',
    period: cleanChoice(raw.period, PERIODS, 'noite'),
    duration: cleanInt(raw.duration, 5, 600, 45),
    overrides,
    lessons,
    logs
  };
}

// Instrumentos ativos, na ordem escolhida.
function studioCycle() {
  const studio = state.studio;
  return studio.order.filter((id) => !studio.inactive.includes(id));
}

// Calcula o instrumento da semana que contém a data.
function studioWeek(date) {
  const studio = state.studio;
  const monday = weekStart(date);
  const key = dateKey(monday);
  const week = {
    key,
    monday,
    instrument: null,
    scheduled: null,
    skipped: false,
    override: false,
    beforeStart: false
  };

  if (!studio.start || key < studio.start) {
    return { ...week, beforeStart: Boolean(studio.start) };
  }

  const override = studio.overrides[key];

  if (override === 'skip') {
    return { ...week, skipped: true };
  }

  const cycle = studioCycle();
  const weeks = Math.round((monday - parseKey(studio.start)) / (7 * 86400000));
  const skippedBefore = Object.keys(studio.overrides).filter(
    (other) =>
      studio.overrides[other] === 'skip' && other >= studio.start && other < key
  ).length;

  const scheduled = cycle.length
    ? cycle[(weeks - skippedBefore) % cycle.length]
    : null;

  return {
    ...week,
    scheduled,
    instrument: override || scheduled,
    override: Boolean(override)
  };
}

function nextLesson(instrument) {
  return state.studio.lessons[instrument].find((lesson) => !lesson.done) || null;
}

// Item do estúdio para a rotina do dia (ou null se não houver aula).
function studioEntry(date) {
  const studio = state.studio;
  const key = dateKey(date);
  const base = { date, key, period: studio.period, time: studio.time };

  // Prática já registrada: aparece mesmo que o cronograma tenha mudado.
  if (hasCompletion(STUDIO_ID, key)) {
    const log = studio.logs.find((entry) => entry.xp && entry.date === key);

    return {
      ...base,
      instrument: log?.instrument || studioWeek(date).instrument || studio.order[0],
      done: true,
      log
    };
  }

  if (!studio.enabled || !studio.days.includes(date.getDay())) {
    return null;
  }

  const week = studioWeek(date);

  if (!week.instrument) {
    return null;
  }

  return { ...base, instrument: week.instrument, done: false, log: null };
}

const instStyle = (instrument) => `style="--inst:var(--inst-${instrument})"`;

// Linha do estúdio dentro de "Minha rotina".
function studioRow(entry) {
  const available = canComplete(entry.date);
  const name = instHtml(entry.instrument);
  const lesson = entry.done ? null : nextLesson(entry.instrument);

  const detail = entry.done
    ? [
        entry.log?.lessonTitle,
        entry.log?.minutes ? `${entry.log.minutes} min` : '',
        entry.log?.bpm ? `${entry.log.bpm} BPM` : ''
      ]
        .filter(Boolean)
        .join(' · ') || 'Prática registrada'
    : lesson
      ? `Aula: ${lesson.title}`
      : 'Plano concluído · prática livre';

  return `
    <div class="task studio-task ${entry.done ? 'done' : ''}" ${instStyle(entry.instrument)}>
      <button
        class="check ${entry.done ? 'checked' : ''}"
        data-studio-check="${entry.key}"
        aria-label="${entry.done ? 'Desfazer prática' : 'Registrar prática'}: ${name}"
        aria-pressed="${entry.done}"
        ${available ? '' : 'disabled'}
      >
        ${entry.done ? icon('check') : ''}
      </button>

      <div class="task-info">
        <p class="task-title">Estúdio · ${name}</p>
        <p class="task-detail">${esc(detail)}</p>
        <div class="task-meta">
          <span>${icon('clock')}${entry.time || 'Sem horário'}</span>
          <span class="inst-tag">${icon('music')}Semana de ${name.toLowerCase()}</span>
        </div>
      </div>

      <button class="icon-button edit-task" data-page="estudio" aria-label="Abrir o estúdio">
        ${icon('music')}
      </button>
    </div>
  `;
}

const weekRange = (monday) =>
  `${shortDate(monday)} – ${shortDate(addDays(monday, 6))}`;

// ---------- Tela do estúdio ----------

function studioPage() {
  const studio = state.studio;

  if (!isInstrument(studioTab)) {
    studioTab = studioWeek(today()).instrument || studio.order[0];
  }

  return (
    heading(
      '',
      'Estúdio',
      'Um instrumento por semana: aulas, cronograma e histórico de prática.',
      `<button class="button secondary" data-studio="settings">${icon('settings')}Configurar</button>`
    ) +
    (studio.enabled
      ? studioThisWeek() + studioRepertoire(studioWeek(today()).instrument) + studioSchedule()
      : studioIntro()) +
    studioLessons() +
    studioHistory()
  );
}

function studioIntro() {
  const paused = Boolean(state.studio.start);
  const cycle = studioCycle().map(instHtml).join(' → ');

  return `
    <section class="panel studio-intro">
      <div class="gift-art">${icon('music')}</div>
      <h2>${paused ? 'Cronograma pausado' : 'Monte seu cronograma de estúdio'}</h2>
      <p class="subtext">
        ${
          paused
            ? 'As aulas não estão aparecendo na Minha rotina. Ative de novo nas configurações.'
            : 'Escolha os dias e o horário de prática. Cada semana fica dedicada a um instrumento e as aulas aparecem na Minha rotina valendo 20 XP.'
        }
      </p>
      <p class="studio-cycle">${cycle}</p>
      <button class="button primary" data-studio="settings">
        ${icon('calendar')}${paused ? 'Abrir configurações' : 'Montar cronograma'}
      </button>
    </section>
  `;
}

function studioThisWeek() {
  const studio = state.studio;
  const now = today();
  const week = studioWeek(now);
  const todayKey = dateKey(now);

  if (week.beforeStart) {
    return `
      <section class="panel studio-intro">
        <h2>O ciclo começa em ${shortDate(parseKey(studio.start))}</h2>
        <p class="subtext">Primeiro instrumento: ${studioCycle().length ? instHtml(studioCycle()[0]) : '—'}.</p>
      </section>
    `;
  }

  const actions = (instrument) => `
    <div class="studio-actions">
      ${
        instrument && studioEntry(now) && !hasCompletion(STUDIO_ID, todayKey)
          ? `<button class="button primary" data-studio="practice-today">${icon('check')}Registrar prática de hoje</button>`
          : `<button class="button secondary" data-studio="practice-extra">${icon('plus')}Prática extra</button>`
      }
      ${
        week.skipped
          ? `<button class="button secondary" data-studio="restore" data-week="${week.key}">${icon('repeat')}Retomar esta semana</button>`
          : `
            <button class="button secondary" data-studio="swap" data-week="${week.key}">${icon('swap')}Trocar instrumento</button>
            <button class="button secondary" data-studio="skip" data-week="${week.key}">${icon('skip')}Pular semana</button>
          `
      }
    </div>
  `;

  if (week.skipped || !week.instrument) {
    return `
      <section class="studio-hero">
        <div class="studio-hero-main">
          <p class="eyebrow">ESTA SEMANA · ${weekRange(week.monday)}</p>
          <h2>${week.skipped ? 'Semana de pausa' : 'Nenhum instrumento ativo'}</h2>
          <p class="subtext">
            ${week.skipped ? 'O ciclo continua na próxima semana de onde parou.' : 'Ative pelo menos um instrumento nas configurações.'}
          </p>
        </div>
        ${actions(null)}
      </section>
    `;
  }

  const instrument = week.instrument;
  const days = Array.from({ length: 7 }, (_, index) => addDays(week.monday, index));
  const practiceDays = days.filter((date) => studio.days.includes(date.getDay()));
  const doneCount = practiceDays.filter((date) =>
    hasCompletion(STUDIO_ID, dateKey(date))
  ).length;
  const minutes = studio.logs
    .filter(
      (log) => log.date >= week.key && log.date <= dateKey(days[6])
    )
    .reduce((sum, log) => sum + log.minutes, 0);

  const lessons = studio.lessons[instrument];
  const lesson = nextLesson(instrument);
  const lessonIndex = lesson ? lessons.indexOf(lesson) + 1 : 0;

  return `
    <section class="studio-hero" ${instStyle(instrument)}>
      <div class="studio-hero-main">
        <p class="eyebrow">ESTA SEMANA · ${weekRange(week.monday)}${week.override ? ' · TROCADA' : ''}</p>
        <h2>${instHtml(instrument)}</h2>
        <p class="subtext">
          ${practiceDays.map((date) => SHORT[date.getDay()]).join(', ') || 'Sem dias definidos'}
          ${studio.time ? ` · ${studio.time}` : ''} · ${studio.duration} min
        </p>

        <div class="week-dots" aria-label="Sessões da semana">
          ${practiceDays
            .map((date) => {
              const key = dateKey(date);
              const isDone = hasCompletion(STUDIO_ID, key);
              const status = isDone ? 'done' : key === todayKey ? 'today' : key < todayKey ? 'missed' : '';
              return `
                <span class="dot ${status}"title="${DAY_NAMES[date.getDay()]}${isDone ? ': concluída' : ''}">
                  ${isDone ? icon('check') : SHORT[date.getDay()].charAt(0)}
                </span>
              `;
            })
            .join('')}
        </div>

        <p class="studio-week-stats">
          <strong>${doneCount} de ${practiceDays.length}</strong> sessões ·
          <strong>${minutes}</strong> min nesta semana
        </p>
      </div>

      <div class="studio-next">
        ${
          lesson
            ? `
              <p class="eyebrow">PRÓXIMA AULA · ${lessonIndex} DE ${lessons.length}</p>
              <h3>${esc(lesson.title)}</h3>
              ${lesson.module ? `<p class="lesson-module">${esc(lesson.module)}</p>` : ''}
              <p class="lesson-goal">${esc(lesson.goal)}</p>
            `
            : `
              <p class="eyebrow">PLANO CONCLUÍDO</p>
              <h3>Todas as aulas de ${esc(instLower(instrument))} foram feitas</h3>
              <p class="lesson-goal">Adicione novas aulas no plano abaixo ou use a semana para revisar e tocar repertório.</p>
            `
        }
      </div>

      ${actions(instrument)}
    </section>
  `;
}

// Músicas dos projetos ativos com a parte do instrumento da semana.
function studioRepertoire(instrument) {
  if (!instrument || !moduleOn('projects')) return '';

  const songs = state.projects.filter(
    (project) => project.type === 'musica' && ACTIVE_STATUS.includes(project.status)
  );
  if (!songs.length) return '';

  const name = esc(instLower(instrument));

  return `
    <section class="panel studio-panel">
      <div class="panel-head">
        <div>
          <h2>Repertório · ${instHtml(instrument)}</h2>
          <p class="subtext">O que ${name} faz em cada música dos seus projetos ativos.</p>
        </div>
      </div>
      <div class="repertoire-list">
        ${songs
          .map((project) => {
            const music = project.music;
            const part = music.parts[instrument];
            const details = [music.artist, music.key && `Tom ${shownKey(music)}`, music.bpm && `${music.bpm} BPM`]
              .filter(Boolean)
              .map((value) => esc(value))
              .join(' · ');

            return `
              <button class="repertoire-row" data-open-project="${esc(project.id)}" data-music-tab="${instrument}" ${instStyle(instrument)}>
                <span class="repertoire-name">${esc(project.name)}${details ? `<small>${details}</small>` : ''}</span>
                <span class="repertoire-part ${part ? '' : 'muted'}">${part ? esc(part) : `Parte de ${name} ainda não escrita. Toque para escrever.`}</span>
              </button>
            `;
          })
          .join('')}
      </div>
    </section>
  `;
}

function studioSchedule() {
  const studio = state.studio;
  const first = weekStart(today());

  const rows = Array.from({ length: 8 }, (_, index) => {
    const week = studioWeek(addDays(first, index * 7));
    const current = index === 0;

    return `
      <div class="schedule-row ${current ? 'current' : ''}">
        <span class="schedule-date">${current ? 'Esta semana' : weekRange(week.monday)}</span>
        <span class="schedule-inst">
          ${
            week.skipped
              ? '<span class="badge muted">Pausa</span>'
              : week.instrument
                ? `<span class="inst-badge" ${instStyle(week.instrument)}>${instHtml(week.instrument)}</span>`
                : `<span class="badge muted">${week.beforeStart ? 'Antes do início' : '—'}</span>`
          }
          ${week.override && !week.skipped ? '<span class="badge">Trocada</span>' : ''}
        </span>
        <span class="row-actions" ${week.beforeStart ? 'hidden' : ''}>
          ${
            week.skipped || week.override
              ? `<button class="icon-button" data-studio="restore" data-week="${week.key}" aria-label="Voltar ao cronograma na semana de ${weekRange(week.monday)}" title="Voltar ao cronograma">${icon('repeat')}</button>`
              : ''
          }
          ${
            week.skipped
              ? ''
              : `
                <button class="icon-button" data-studio="swap" data-week="${week.key}" aria-label="Trocar instrumento da semana de ${weekRange(week.monday)}" title="Trocar instrumento">${icon('swap')}</button>
                <button class="icon-button" data-studio="skip" data-week="${week.key}" aria-label="Pular a semana de ${weekRange(week.monday)}" title="Pular semana">${icon('skip')}</button>
              `
          }
        </span>
      </div>
    `;
  }).join('');

  return `
    <section class="panel studio-panel">
      <div class="panel-head">
        <div>
          <h2>Cronograma</h2>
          <p class="subtext">Próximas 8 semanas · ciclo: ${studioCycle().map(instHtml).join(' → ')}</p>
        </div>
      </div>
      <div class="schedule-list">${rows}</div>
    </section>
  `;
}

function studioLessons() {
  const studio = state.studio;
  const lessons = studio.lessons[studioTab];
  const doneCount = lessons.filter((lesson) => lesson.done).length;
  const percentage = lessons.length ? Math.round((doneCount / lessons.length) * 100) : 0;

  let lastModule = null;

  const list = lessons
    .map((lesson, index) => {
      const header =
        lesson.module !== lastModule
          ? `<li class="module-title">${esc(lesson.module || 'Sem módulo')}</li>`
          : '';
      lastModule = lesson.module;

      return `
        ${header}
        <li class="lesson ${lesson.done ? 'done' : ''}">
          <button
            class="check ${lesson.done ? 'checked' : ''}"
            data-studio-lesson-toggle="${esc(lesson.id)}"
            aria-label="${lesson.done ? 'Marcar como pendente' : 'Marcar como concluída'}: ${esc(lesson.title)}"
            aria-pressed="${Boolean(lesson.done)}"
          >${lesson.done ? icon('check') : ''}</button>

          <div class="lesson-info">
            <p class="lesson-title"><span class="lesson-num">${index + 1}</span>${esc(lesson.title)}</p>
            ${lesson.goal ? `<p class="lesson-goal">${esc(lesson.goal)}</p>` : ''}
            ${lesson.done ? `<p class="lesson-date">Concluída em ${shortDate(parseKey(lesson.done))}</p>` : ''}
          </div>

          <span class="row-actions">
            <button class="icon-button" data-studio-lesson-move="-1" data-lesson="${esc(lesson.id)}" aria-label="Mover para cima" ${index === 0 ? 'disabled' : ''}>${icon('up')}</button>
            <button class="icon-button" data-studio-lesson-move="1" data-lesson="${esc(lesson.id)}" aria-label="Mover para baixo" ${index === lessons.length - 1 ? 'disabled' : ''}>${icon('down')}</button>
            <button class="icon-button" data-studio-lesson-edit="${esc(lesson.id)}" aria-label="Editar ${esc(lesson.title)}">${icon('edit')}</button>
          </span>
        </li>
      `;
    })
    .join('');

  return `
    <section class="panel studio-panel">
      <div class="panel-head">
        <div>
          <h2>Plano de aulas</h2>
          <p class="subtext">Marque a aula ao registrar a prática. Uma aula pode levar várias sessões.</p>
        </div>
        <div class="panel-actions">
          <button class="button secondary" data-studio="lesson-new">${icon('plus')}Nova aula</button>
        </div>
      </div>

      <div class="chips" role="group" aria-label="Instrumento">
        ${studio.order
          .map((id) => {
            const total = studio.lessons[id].length;
            const done = studio.lessons[id].filter((lesson) => lesson.done).length;
            return `
              <button class="chip ${id === studioTab ? 'active' : ''}" data-studio-tab="${id}" aria-pressed="${id === studioTab}" ${instStyle(id)}>
                <span class="chip-dot"></span>${instHtml(id)} <small>${done}/${total}</small>
              </button>
            `;
          })
          .join('')}
      </div>

      <div class="lesson-progress">
        <div class="progress" role="progressbar" aria-label="Progresso do plano de ${instHtml(studioTab)}" aria-valuenow="${percentage}" aria-valuemin="0" aria-valuemax="100">
          <span style="width:${percentage}%"></span>
        </div>
        <span>${doneCount} de ${lessons.length} aulas · ${percentage}%</span>
      </div>

      ${
        lessons.length
          ? `<ol class="lesson-list">${list}</ol>`
          : `<div class="empty">
              Nenhuma aula neste plano. Crie suas aulas ou comece com um modelo genérico de 6 aulas.
              <br><button class="text-button" data-studio="lessons-generic">Usar modelo genérico</button>
            </div>`
      }

      ${
        hasDefaultPlan(studioTab)
          ? `<button class="text-button reset-plan" data-studio="lessons-reset">Restaurar plano padrão de ${esc(instLower(studioTab))}</button>`
          : ''
      }
    </section>
  `;
}

function studioHistory() {
  const studio = state.studio;

  // Registros agrupados por instrumento (uma passada só pela lista).
  const byInstrument = new Map();
  studio.logs.forEach((log) => {
    if (!byInstrument.has(log.instrument)) byInstrument.set(log.instrument, []);
    byInstrument.get(log.instrument).push(log);
  });

  // Ativos na ordem do ciclo; removidos só aparecem se tiverem histórico.
  const shown = [
    ...studio.order,
    ...archivedInstruments().map((entry) => entry.id).filter((id) => byInstrument.has(id))
  ];

  const stats = shown
    .map((id) => {
      const logs = byInstrument.get(id) || [];
      const minutes = logs.reduce((sum, log) => sum + log.minutes, 0);
      const lastBpm = [...logs].reverse().find((log) => log.bpm)?.bpm;

      return `
        <div class="stat-card" ${instStyle(id)}>
          <p class="stat-name"><span class="chip-dot"></span>${instHtml(id)}${isInstrument(id) ? '' : ' <small>(removido)</small>'}</p>
          <strong>${formatDuration(minutes)}</strong>
          <p class="subtext">${logs.length} ${logs.length === 1 ? 'sessão' : 'sessões'}${lastBpm ? ` · ${lastBpm} BPM` : ''}</p>
        </div>
      `;
    })
    .join('');

  const recent = [...studio.logs]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 20);

  return `
    <section class="panel studio-panel">
      <div class="panel-head">
        <div>
          <h2>Histórico de prática</h2>
          <p class="subtext">Tempo total por instrumento e últimos registros.</p>
        </div>
        <div class="panel-actions">
          <button class="button secondary" data-studio="practice-extra">${icon('plus')}Prática extra</button>
        </div>
      </div>

      <div class="stats-grid">${stats}</div>

      ${
        recent.length
          ? `<div class="log-list">
              ${recent
                .map(
                  (log) => `
                  <div class="log-row">
                    <div class="log-main">
                      <p>
                        <span class="inst-badge" ${instStyle(log.instrument)}>${instHtml(log.instrument)}</span>
                        ${esc(log.lessonTitle || 'Prática livre')}
                        ${log.lessonDone ? '<span class="badge">Aula concluída</span>' : ''}
                        ${log.xp ? '<span class="badge xp">+20 XP</span>' : ''}
                      </p>
                      <p class="subtext">
                        ${fmtDate(parseKey(log.date), { weekday: 'short', day: '2-digit', month: 'short' })}
                        ${log.minutes ? ` · ${log.minutes} min` : ''}${log.bpm ? ` · ${log.bpm} BPM` : ''}
                      </p>
                      ${log.notes ? `<p class="log-notes">${esc(log.notes)}</p>` : ''}
                    </div>
                    <button class="icon-button" data-studio-log-delete="${esc(log.id)}" aria-label="Remover registro">${icon('trash')}</button>
                  </div>
                `
                )
                .join('')}
            </div>`
          : '<div class="empty">Nenhuma prática registrada ainda.</div>'
      }
    </section>
  `;
}

// ---------- Formulários ----------

function openStudioSettings() {
  const studio = state.studio;
  const startValue = studio.start || dateKey(weekStart(today()));

  openForm({
    eyebrow: 'ESTÚDIO',
    title: 'Cronograma do estúdio',
    body: `
      <label class="checkbox-label">
        <input type="checkbox" name="enabled" ${studio.enabled || !studio.start ? 'checked' : ''}>
        Mostrar as aulas na Minha rotina
      </label>

      <label>Dias de prática</label>
      <div class="weekday-picker" id="studio-days">
        ${[1, 2, 3, 4, 5, 6, 0]
          .map(
            (day) => `
            <label class="weekday">
              <input type="checkbox" name="days" value="${day}" ${studio.days.includes(day) ? 'checked' : ''}>
              <span>${SHORT[day]}</span>
            </label>
          `
          )
          .join('')}
      </div>

      <div class="field-grid">
        <div>
          <label for="studio-period">Período</label>
          <select name="period" id="studio-period">
            ${Object.entries(PERIODS)
              .map(([key, [name]]) => `<option value="${key}" ${studio.period === key ? 'selected' : ''}>${name}</option>`)
              .join('')}
          </select>
        </div>
        <div>
          <label for="studio-time">Horário <span class="subtext">(opcional)</span></label>
          <input type="time" name="time" id="studio-time" value="${esc(studio.time)}">
        </div>
      </div>

      <div class="field-grid">
        <div>
          <label for="studio-duration">Duração (min)</label>
          <input type="number" name="duration" id="studio-duration" min="5" max="600" required value="${studio.duration}">
        </div>
        <div>
          <label for="studio-start">Início do ciclo</label>
          <input type="date" name="start" id="studio-start" required value="${startValue}">
        </div>
      </div>
      <p class="form-note">A semana vai de segunda a domingo. O início é ajustado para a segunda-feira daquela semana.</p>

      <label>Ordem do ciclo</label>
      <div class="order-list" id="studio-order">
        ${studio.order
          .map(
            (id) => `
            <div class="order-row" data-id="${id}" ${instStyle(id)}>
              <label class="checkbox-label">
                <input type="checkbox" name="active" value="${id}" ${studio.inactive.includes(id) ? '' : 'checked'}>
                <span class="chip-dot"></span>${instHtml(id)}
              </label>
              <span class="row-actions">
                <button type="button" class="icon-button" data-order-move="-1" aria-label="Mover ${instHtml(id)} para cima">${icon('up')}</button>
                <button type="button" class="icon-button" data-order-move="1" aria-label="Mover ${instHtml(id)} para baixo">${icon('down')}</button>
              </span>
            </div>
          `
          )
          .join('')}
      </div>
      <p class="form-note">Desmarque para tirar um instrumento do ciclo. Mudar a ordem ou o início recalcula o cronograma (o histórico não muda).</p>
      <button type="button" class="text-button manage-instruments" data-page="configuracoes" data-scroll="instruments-panel">${icon('settings')}Adicionar, renomear ou mudar a cor dos instrumentos</button>
    `,
    onOpen(form) {
      const orderList = form.querySelector('#studio-order');

      orderList.addEventListener('click', (event) => {
        const button = event.target.closest('[data-order-move]');
        if (!button) return;

        const row = button.closest('.order-row');
        if (button.dataset.orderMove === '-1' && row.previousElementSibling) {
          row.previousElementSibling.before(row);
        } else if (button.dataset.orderMove === '1' && row.nextElementSibling) {
          row.nextElementSibling.after(row);
        }
        button.focus();
      });
    },
    onSubmit(form, element) {
      const days = form
        .getAll('days')
        .map(Number)
        .filter((day) => Number.isInteger(day) && day >= 0 && day <= 6);
      const active = form.getAll('active').filter(isInstrument);

      if (!days.length) {
        const first = element.querySelector('input[name=days]');
        first.setCustomValidity('Escolha pelo menos um dia de prática.');
        first.reportValidity();
        return false;
      }

      if (!active.length) {
        const first = element.querySelector('input[name=active]');
        first.setCustomValidity('Mantenha pelo menos um instrumento no ciclo.');
        first.reportValidity();
        return false;
      }

      const order = [...element.querySelectorAll('.order-row')]
        .map((row) => row.dataset.id)
        .filter(isInstrument);
      instrumentIds().forEach((id) => order.includes(id) || order.push(id));

      const start = form.get('start');
      const studio = state.studio;
      const duration = Number(form.get('duration'));
      const time = form.get('time');

      studio.enabled = form.get('enabled') === 'on';
      studio.days = days;
      studio.period = cleanChoice(form.get('period'), PERIODS, 'noite');
      studio.time = /^([01]\d|2[0-3]):[0-5]\d$/.test(time) ? time : '';
      studio.duration = cleanInt(duration, 5, 600, 45);
      studio.start = dateKey(weekStart(validDateKey(start) ? parseKey(start) : today()));
      studio.order = order;
      studio.inactive = order.filter((id) => !active.includes(id));
      studioTab = null; // o plano de aulas volta para o instrumento da semana

      commit('Cronograma do estúdio salvo.');
    }
  });
}

function openPracticeForm(date, instrument, withXp) {
  const key = dateKey(date);
  const label = fmtDate(date, { weekday: 'long', day: 'numeric', month: 'long' });

  openForm({
    eyebrow: 'ESTÚDIO',
    title: withXp ? 'Registrar prática' : 'Prática extra',
    submitLabel: withXp ? 'Concluir · +20 XP' : 'Salvar',
    body: `
      <p class="form-intro">${label.charAt(0).toUpperCase() + label.slice(1)}</p>

      ${chipField(
        'instrument',
        instrumentIds().map((id) => [id, `<i class="chip-dot"></i>${instHtml(id)}`, instStyle(id)]),
        isInstrument(instrument) ? instrument : instrumentIds()[0],
        'Instrumento'
      )}

      <label for="practice-lesson">Aula</label>
      <select name="lesson" id="practice-lesson"></select>

      <label class="checkbox-label">
        <input type="checkbox" name="lessonDone" id="practice-done" checked>
        Marcar a aula como concluída
      </label>
      <p class="form-note">Desmarque para repetir a mesma aula na próxima sessão.</p>

      <div class="field-grid">
        <div>
          <label for="practice-minutes">Minutos praticados</label>
          <input type="number" name="minutes" id="practice-minutes" min="1" max="1440" required value="${state.studio.duration}">
        </div>
        <div>
          <label for="practice-bpm">BPM <span class="subtext">(opcional)</span></label>
          <input type="number" name="bpm" id="practice-bpm" min="20" max="400" placeholder="Ex.: 80">
        </div>
      </div>

      <label for="practice-notes">Observações <span class="subtext">(opcional)</span></label>
      <textarea name="notes" id="practice-notes" maxlength="1000" placeholder="O que funcionou, onde travou, o que treinar na próxima…"></textarea>

      ${
        withXp
          ? `<div class="fixed-value">${icon('coin')}20 XP pela aula do dia</div>`
          : '<p class="form-note">A prática extra entra no histórico, mas não soma XP.</p>'
      }
    `,
    onOpen(form) {
      const instrumentField = form.querySelector('[data-field=instrument]');
      const instrumentSelect = { get value() { return instrumentField.querySelector('input:checked').value; } };
      const lessonSelect = form.querySelector('#practice-lesson');
      const doneBox = form.querySelector('#practice-done');

      const updateBox = () => {
        const lesson = state.studio.lessons[instrumentSelect.value].find(
          (entry) => entry.id === lessonSelect.value
        );
        doneBox.disabled = !lesson || Boolean(lesson.done);
        doneBox.checked = Boolean(lesson) && !lesson.done;
      };

      const fill = () => {
        const lessons = state.studio.lessons[instrumentSelect.value];
        const next = lessons.find((lesson) => !lesson.done);

        lessonSelect.innerHTML =
          '<option value="">Prática livre</option>' +
          lessons
            .map(
              (lesson, index) => `
              <option value="${esc(lesson.id)}" ${lesson === next ? 'selected' : ''}>
                ${index + 1}. ${esc(lesson.title)}${lesson.done ? ' ✓' : ''}
              </option>
            `
            )
            .join('');
        updateBox();
      };

      instrumentField.addEventListener('change', fill);
      lessonSelect.addEventListener('change', updateBox);
      fill();
    },
    onSubmit(form) {
      const studio = state.studio;
      const picked = form.get('instrument');
      const chosen = isInstrument(picked) ? picked : instrumentIds()[0];
      const minutes = cleanInt(Number(form.get('minutes')), 1, 1440, studio.duration);
      const bpm = cleanInt(Number(form.get('bpm')), 20, 400, 0);

      if (withXp) {
        if (!canComplete(date)) {
          toast('O prazo para registrar essa aula terminou.');
          return;
        }
        if (hasCompletion(STUDIO_ID, key)) {
          toast('A prática desse dia já foi registrada.');
          return;
        }
        state.completions.push({ taskId: STUDIO_ID, date: key });
      }

      const lesson = studio.lessons[chosen].find((entry) => entry.id === form.get('lesson'));
      const markDone = Boolean(lesson && form.get('lessonDone') === 'on' && !lesson.done);

      if (markDone) {
        lesson.done = key;
      }

      studio.logs.push({
        id: uid(),
        date: key,
        instrument: chosen,
        minutes,
        bpm,
        lessonId: lesson?.id || '',
        lessonTitle: lesson?.title || 'Prática livre',
        lessonDone: markDone,
        xp: withXp,
        notes: cleanText(String(form.get('notes') || '').trim(), 1000)
      });

      commit(withXp ? '+20 XP! Prática registrada.' : 'Prática extra registrada.');
    }
  });
}

// Remove um registro e, se ele concluiu a aula, reabre a aula.
function removeStudioLog(log) {
  const studio = state.studio;

  if (log.lessonDone) {
    const lesson = studio.lessons[log.instrument].find((entry) => entry.id === log.lessonId);
    if (lesson && lesson.done === log.date) lesson.done = '';
  }

  studio.logs = studio.logs.filter((entry) => entry.id !== log.id);
}

function undoStudioPractice(key) {
  askConfirm(
    'Desfazer prática?',
    `O registro de ${fmtDate(parseKey(key), { day: '2-digit', month: 'long' })} será removido do histórico (−20 XP).`,
    () => {
      if (!hasCompletion(STUDIO_ID, key)) return;

      if (balance() < XP_PER_TASK) {
        toast('Não dá para desfazer: esse XP já foi usado em uma recompensa.');
        return;
      }

      removeCompletion(STUDIO_ID, key);
      state.studio.logs
        .filter((log) => log.xp && log.date === key)
        .forEach(removeStudioLog);

      commit('Prática desfeita. −20 XP.');
    }
  );
}

function openSwapForm(weekKey) {
  const week = studioWeek(parseKey(weekKey));

  openForm({
    eyebrow: 'ESTÚDIO',
    title: 'Trocar instrumento',
    submitLabel: 'Trocar',
    body: `
      <p class="form-intro">Semana de ${weekRange(week.monday)}</p>
      ${chipField(
        'instrument',
        instrumentIds().map((id) => [id, `<i class="chip-dot"></i>${instHtml(id)}${id === week.scheduled ? ' <small>(cronograma)</small>' : ''}`, instStyle(id)]),
        week.instrument,
        'Instrumento desta semana'
      )}
      <p class="form-note">A troca vale só para esta semana. O ciclo segue normalmente nas próximas.</p>
    `,
    onSubmit(form) {
      const instrument = form.get('instrument');
      if (!isInstrument(instrument)) return;

      if (instrument === week.scheduled) {
        delete state.studio.overrides[weekKey];
      } else {
        state.studio.overrides[weekKey] = instrument;
      }

      commit(`Semana de ${instLower(instrument)}.`);
    }
  });
}

function openLessonForm(lessonId = null) {
  const lessons = state.studio.lessons[studioTab];
  const lesson = lessonId ? lessons.find((entry) => entry.id === lessonId) : null;
  if (lessonId && !lesson) return;

  const instrument = studioTab;
  const modules = [...new Set(lessons.map((entry) => entry.module).filter(Boolean))];

  openForm({
    eyebrow: `PLANO DE ${instName(instrument).toUpperCase()}`,
    title: lesson ? 'Editar aula' : 'Nova aula',
    body: `
      <label for="lesson-title">Título</label>
      <input name="title" id="lesson-title" required maxlength="120" value="${esc(lesson?.title || '')}" placeholder="Ex.: Escala menor natural">

      <label for="lesson-module">Módulo <span class="subtext">(opcional)</span></label>
      <input name="module" id="lesson-module" maxlength="60" list="lesson-modules" value="${esc(lesson?.module ?? modules[modules.length - 1] ?? '')}" placeholder="Ex.: Técnica">
      <datalist id="lesson-modules">${modules.map((name) => `<option value="${esc(name)}">`).join('')}</datalist>

      <label for="lesson-goal">Objetivo e exercício <span class="subtext">(opcional)</span></label>
      <textarea name="goal" id="lesson-goal" maxlength="600" placeholder="O que praticar, BPM alvo, referência…">${esc(lesson?.goal || '')}</textarea>
    `,
    onSubmit(form, element) {
      const title = String(form.get('title') || '').trim();

      if (!title) {
        element.querySelector('#lesson-title').setCustomValidity('Informe um título.');
        element.querySelector('#lesson-title').reportValidity();
        return false;
      }

      const data = {
        title: title.slice(0, 120),
        module: cleanText(String(form.get('module') || '').trim(), 60),
        goal: cleanText(String(form.get('goal') || '').trim(), 600)
      };

      const list = state.studio.lessons[instrument];
      const current = lesson && list.find((entry) => entry.id === lesson.id);

      if (current) {
        Object.assign(current, data);
      } else {
        list.push({ id: uid(), done: '', ...data });
      }

      commit(current ? 'Aula atualizada.' : 'Aula adicionada ao plano.');
    },
    onDelete: lesson
      ? () =>
          askConfirm('Excluir aula?', `“${lesson.title}” será removida do plano. O histórico de prática será mantido.`, () => {
            state.studio.lessons[instrument] = state.studio.lessons[instrument].filter(
              (entry) => entry.id !== lesson.id
            );
            commit('Aula excluída.');
          })
      : null
  });
}

// ---------- Instrumentos: gerenciar (Configurações) ----------

function instrumentsPanel() {
  const studio = state.studio;
  const counts = new Map();
  studio.logs.forEach((log) => counts.set(log.instrument, (counts.get(log.instrument) || 0) + 1));

  const row = (id, archived) => {
    const lessons = studio.lessons[id] || [];
    const practices = counts.get(id) || 0;
    const details = [
      lessons.length ? `${lessons.length} ${lessons.length === 1 ? 'aula' : 'aulas'}` : 'Sem aulas',
      practices ? `${practices} ${practices === 1 ? 'prática' : 'práticas'}` : '',
      !archived && moduleOn('studio') && studio.inactive.includes(id) ? 'fora do ciclo' : ''
    ]
      .filter(Boolean)
      .join(' · ');

    return `
      <div class="inst-row" ${instStyle(id)}>
        <span class="inst-swatch" aria-hidden="true"></span>
        <span class="inst-row-info">
          <strong>${instHtml(id)}</strong>
          <small>${details}</small>
        </span>
        <span class="row-actions">
          ${
            archived
              ? `<button class="button secondary small" data-inst-restore="${id}">${icon('repeat')}Restaurar</button>`
              : `
                <button class="icon-button" data-inst-edit="${id}" aria-label="Editar ${instHtml(id)}" title="Editar">${icon('edit')}</button>
                <button class="icon-button" data-inst-remove="${id}" aria-label="Remover ${instHtml(id)}" title="Remover">${icon('trash')}</button>
              `
          }
        </span>
      </div>
    `;
  };

  const archived = archivedInstruments();

  return `
    <section class="panel" id="instruments-panel">
      <div class="panel-head">
        <div>
          <h2>Instrumentos</h2>
          <p class="subtext">Usados no Estúdio e nas partes das músicas. Nome e cor são seus.</p>
        </div>
        <div class="panel-actions">
          <button class="button secondary" data-inst="new">${icon('plus')}Adicionar</button>
        </div>
      </div>

      <div class="inst-list">${studio.order.map((id) => row(id, false)).join('')}</div>

      ${
        archived.length
          ? `
            <details class="inst-archived">
              <summary>Removidos (${archived.length})</summary>
              <p class="subtext">Histórico, aulas e partes das músicas continuam guardados. Restaure para usar de novo.</p>
              <div class="inst-list">${archived.map((entry) => row(entry.id, true)).join('')}</div>
            </details>
          `
          : ''
      }
    </section>
  `;
}

// Nome já usado por outro instrumento (ativo ou removido)?
const sameName = (a, b) => a.localeCompare(b, 'pt-BR', { sensitivity: 'base' }) === 0;

function openInstrumentForm(id = null) {
  const studio = state.studio;
  const entry = id ? instrumentById(id) : null;
  if (id && (!entry || entry.archived)) return;

  if (!entry && studio.order.length >= MAX_INSTRUMENTS) {
    toast(`Limite de ${MAX_INSTRUMENTS} instrumentos ativos. Remova um para adicionar outro.`);
    return;
  }

  // Cor inicial: a atual ou a primeira da paleta ainda não usada.
  const used = new Set(studio.instruments.map((item) => item.color));
  const color =
    entry?.color ||
    (INSTRUMENT_PALETTE.find((item) => !used.has(item.color)) || INSTRUMENT_PALETTE[0]).color;
  const isPreset = INSTRUMENT_PALETTE.some((item) => item.color === color);

  openForm({
    eyebrow: 'INSTRUMENTOS',
    title: entry ? 'Editar instrumento' : 'Novo instrumento',
    submitLabel: entry ? 'Salvar' : 'Adicionar',
    body: `
      <label for="inst-name">Nome</label>
      <input name="name" id="inst-name" required maxlength="${MAX_INSTRUMENT_NAME}" value="${esc(entry?.name || '')}" placeholder="Ex.: Cavaquinho, Ukulele, Saxofone" autocomplete="off">

      <fieldset class="color-field">
        <legend>Cor</legend>
        <div class="swatches">
          ${INSTRUMENT_PALETTE.map((item) => {
            const colors = instrumentColors(item.color);
            return `
              <label class="swatch" style="--sw-l:${colors.light};--sw-d:${colors.dark}" title="${item.name}">
                <input type="radio" name="color" value="${item.color}" ${item.color === color ? 'checked' : ''} aria-label="${item.name}">
                <span></span>
              </label>
            `;
          }).join('')}
          <label class="swatch swatch-custom" title="Personalizada">
            <input type="radio" name="color" value="custom" ${isPreset ? '' : 'checked'} aria-label="Cor personalizada">
            <span>${icon('plus')}</span>
          </label>
        </div>
        <div class="custom-color" ${isPreset ? 'hidden' : ''}>
          <label for="inst-custom">Cor personalizada</label>
          <input type="color" id="inst-custom" name="customColor" value="${color}">
        </div>
      </fieldset>

      <div class="inst-preview" aria-hidden="true">
        <span class="preview-theme preview-light"><span class="inst-badge">Tema claro</span></span>
        <span class="preview-theme preview-dark"><span class="inst-badge">Tema escuro</span></span>
      </div>
      <p class="form-note">O app ajusta o tom em cada tema para o nome ficar legível.</p>

      ${
        !entry && moduleOn('studio')
          ? `
            <label class="checkbox-label">
              <input type="checkbox" name="cycle" checked>
              Incluir no ciclo do estúdio
            </label>
            <p class="form-note">Mudar o ciclo recalcula o cronograma das próximas semanas. O plano de aulas começa vazio.</p>
          `
          : ''
      }
    `,
    onOpen(form) {
      const field = form.querySelector('.color-field');
      const custom = form.querySelector('#inst-custom');
      const preview = form.querySelector('.inst-preview');

      const update = () => {
        const choice = field.querySelector('input[name=color]:checked')?.value;
        const value = choice === 'custom' ? custom.value : choice;
        form.querySelector('.custom-color').hidden = choice !== 'custom';
        if (!validColor(value)) return;
        const colors = instrumentColors(value);
        preview.style.setProperty('--prev-l', colors.light);
        preview.style.setProperty('--prev-d', colors.dark);
      };

      field.addEventListener('change', update);
      custom.addEventListener('input', () => {
        field.querySelector('input[value=custom]').checked = true;
        update();
      });
      update();
    },
    onSubmit(form, element) {
      const input = element.querySelector('#inst-name');
      const name = String(form.get('name') || '').replace(/\s+/g, ' ').trim().slice(0, MAX_INSTRUMENT_NAME);

      if (!name) {
        input.setCustomValidity('Informe um nome.');
        input.reportValidity();
        return false;
      }

      const clash = studio.instruments.find((item) => item.id !== id && sameName(item.name, name));
      if (clash) {
        input.setCustomValidity(
          clash.archived
            ? `Já existe “${clash.name}” entre os removidos. Restaure-o em vez de criar outro.`
            : `Já existe um instrumento chamado “${clash.name}”.`
        );
        input.reportValidity();
        return false;
      }

      const choice = form.get('color');
      const picked = choice === 'custom' ? form.get('customColor') : choice;
      const finalColor = validColor(picked) ? picked.toLowerCase() : color;

      if (entry) {
        const current = instrumentById(id);
        if (!current) return;
        current.name = name;
        current.color = finalColor;
        commit('Instrumento atualizado.');
        return;
      }

      if (studio.order.length >= MAX_INSTRUMENTS) {
        toast(`Limite de ${MAX_INSTRUMENTS} instrumentos ativos.`);
        return;
      }

      const newId = newInstrumentId();
      studio.instruments.push({ id: newId, name, color: finalColor });
      studio.order.push(newId);
      studio.lessons[newId] = [];
      if (moduleOn('studio') && form.get('cycle') !== 'on') studio.inactive.push(newId);
      // Músicas já existentes ganham o campo da parte nova (vazio).
      state.projects.forEach((project) => {
        project.music.parts[newId] = '';
      });

      commit(`${name} adicionado.`);
    },
    onDelete: entry ? () => archiveInstrument(id) : null,
    deleteLabel: 'Remover'
  });
}

// Remover = arquivar: some das escolhas, mas nada do histórico é apagado.
function archiveInstrument(id) {
  const studio = state.studio;
  const entry = instrumentById(id);
  if (!entry || entry.archived) return;

  if (studio.order.length <= 1) {
    toast('Mantenha pelo menos um instrumento.');
    return;
  }

  askConfirm(
    `Remover ${entry.name}?`,
    `Ele sai do ciclo e das escolhas do app, e o cronograma das próximas semanas é recalculado. ` +
      `O histórico de prática, o plano de aulas e as partes das músicas ficam guardados. ` +
      `Você pode restaurá-lo em Configurações > Instrumentos.`,
    () => {
      const current = instrumentById(id);
      if (!current || current.archived || studio.order.length <= 1) return;

      current.archived = true;
      studio.order = studio.order.filter((item) => item !== id);
      studio.inactive = studio.inactive.filter((item) => item !== id);

      // Trocas desta semana em diante deixam de valer; as passadas ficam no histórico.
      const thisWeek = dateKey(weekStart(today()));
      Object.keys(studio.overrides).forEach((key) => {
        if (key >= thisWeek && studio.overrides[key] === id) delete studio.overrides[key];
      });

      if (studioTab === id) studioTab = null;
      commit(`${current.name} removido. O histórico foi mantido.`);
    }
  );
}

function restoreInstrument(id) {
  const studio = state.studio;
  const entry = instrumentById(id);
  if (!entry || !entry.archived) return;

  if (studio.order.length >= MAX_INSTRUMENTS) {
    toast(`Limite de ${MAX_INSTRUMENTS} instrumentos ativos. Remova um para restaurar outro.`);
    return;
  }

  if (studio.instruments.some((item) => item.id !== id && !item.archived && sameName(item.name, entry.name))) {
    toast(`Já existe outro instrumento chamado “${entry.name}”. Renomeie-o antes de restaurar.`);
    return;
  }

  delete entry.archived;
  studio.order.push(id);
  commit(`${entry.name} restaurado no fim do ciclo.`);
}

// ---------- Ações ----------

document.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button || button.closest('#editor')) return;

  const data = button.dataset;
  const studio = state.studio;

  if (data.studioCheck) {
    const date = parseKey(data.studioCheck);
    if (!canComplete(date)) return;

    if (hasCompletion(STUDIO_ID, data.studioCheck)) {
      undoStudioPractice(data.studioCheck);
    } else {
      const entry = studioEntry(date);
      if (entry) openPracticeForm(date, entry.instrument, true);
    }
  }

  if (data.inst === 'new') openInstrumentForm();
  if (data.instEdit) openInstrumentForm(data.instEdit);
  if (data.instRemove) archiveInstrument(data.instRemove);
  if (data.instRestore) restoreInstrument(data.instRestore);

  if (data.studioTab && isInstrument(data.studioTab)) {
    studioTab = data.studioTab;
    render();
  }

  if (data.studioLessonToggle) {
    const lesson = studio.lessons[studioTab].find((entry) => entry.id === data.studioLessonToggle);
    if (lesson) {
      lesson.done = lesson.done ? '' : dateKey(today());
      commit(lesson.done ? 'Aula marcada como concluída.' : 'Aula marcada como pendente.');
    }
  }

  if (data.studioLessonMove) {
    const list = studio.lessons[studioTab];
    const index = list.findIndex((entry) => entry.id === data.lesson);
    const target = index + Number(data.studioLessonMove);

    if (index >= 0 && target >= 0 && target < list.length) {
      [list[index], list[target]] = [list[target], list[index]];
      commit();
    }
  }

  if (data.studioLessonEdit) {
    openLessonForm(data.studioLessonEdit);
  }

  if (data.studioLogDelete) {
    const log = studio.logs.find((entry) => entry.id === data.studioLogDelete);
    if (!log) return;

    if (log.xp) {
      if (canComplete(parseKey(log.date)) && hasCompletion(STUDIO_ID, log.date)) {
        undoStudioPractice(log.date);
      } else {
        toast('Práticas com XP só podem ser desfeitas no dia ou no dia seguinte.');
      }
    } else {
      askConfirm('Remover registro?', 'Esta prática extra será removida do histórico.', () => {
        removeStudioLog(log);
        commit('Registro removido.');
      });
    }
  }

  switch (data.studio) {
    case 'settings':
      openStudioSettings();
      break;

    case 'practice-today': {
      const entry = studioEntry(today());
      if (entry && !entry.done) openPracticeForm(today(), entry.instrument, true);
      break;
    }

    case 'practice-extra':
      openPracticeForm(today(), studioWeek(today()).instrument || studioTab, false);
      break;

    case 'swap':
      openSwapForm(data.week);
      break;

    case 'skip':
      askConfirm(
        'Pular esta semana?',
        `Nenhuma aula aparece na semana de ${weekRange(parseKey(data.week))}. O ciclo continua na semana seguinte de onde parou.`,
        () => {
          studio.overrides[data.week] = 'skip';
          commit('Semana marcada como pausa.');
        }
      );
      break;

    case 'restore':
      delete studio.overrides[data.week];
      commit('Semana de volta ao cronograma.');
      break;

    case 'lesson-new':
      openLessonForm();
      break;

    case 'lessons-reset':
      if (!hasDefaultPlan(studioTab)) break;
      askConfirm(
        'Restaurar plano padrão?',
        `O plano de ${instLower(studioTab)} volta às 12 aulas originais e o progresso dele é zerado. O histórico de prática será mantido.`,
        () => {
          studio.lessons[studioTab] = defaultLessons(studioTab);
          commit('Plano restaurado.');
        }
      );
      break;

    case 'lessons-generic':
      // Só é oferecido com o plano vazio, então não há o que perder.
      if (!studio.lessons[studioTab].length) {
        studio.lessons[studioTab] = genericLessons();
        commit('Modelo genérico adicionado. Edite as aulas do seu jeito.');
      }
      break;
  }
});

'use strict';

// ===================================================================
// Projetos: músicas, programação, estudos, projetos pessoais e outros.
//
// Estrutura de um projeto:
//   { id, name, type, status, priority, description, start, deadline,
//     created, notes, stages: [{ id, name, due, items: [{ id, name, due }] }],
//     sessions: [{ id, date, minutes, notes }], links: [{ id, label, url }],
//     music: { artist, key, bpm, meter, structure, chords, transpose,
//              parts: { bateria, ... } } }
//
// "music" é a ficha de uma música para tocar: cifra, tom, estrutura e o que
// cada instrumento faz. Aparece nos projetos do tipo Música e no Estúdio.
// A cifra é guardada no tom original; "transpose" guarda só quantos semitons
// mostrar acima/abaixo. Assim, voltar ao tom original é sempre exato.
//
// Um item concluído é registrado em state.completions com taskId "p:<id do item>".
// Assim ele soma 20 XP e entra na sequência, igual às tarefas.
// Itens com data aparecem na Minha rotina no dia marcado (e hoje, se atrasados).
// ===================================================================

const PROJECT_TYPES = {
  musica: ['Música', 'music'],
  programacao: ['Programação', 'code'],
  estudo: ['Estudo', 'book'],
  pessoal: ['Pessoal', 'user'],
  outro: ['Outro', 'folder']
};

// Tipos de versões anteriores convertidos para os atuais.
const LEGACY_TYPES = { sistema: 'programacao', construcao: 'outro' };

const PROJECT_STATUS = {
  ideia: 'Ideia',
  planejado: 'Planejado',
  andamento: 'Em andamento',
  pausado: 'Pausado',
  concluido: 'Concluído'
};

const PROJECT_PRIORITY = { alta: 'Alta', media: 'Média', baixa: 'Baixa' };
const PRIORITY_ORDER = { alta: 0, media: 1, baixa: 2 };
const ACTIVE_STATUS = ['ideia', 'planejado', 'andamento'];

// Dica de cada parte para os instrumentos padrão; os demais usam um texto geral.
const PART_HINTS = {
  bateria: 'levada e viradas',
  baixo: 'linha e passagens',
  violao: 'batida ou dedilhado',
  guitarra: 'riffs e camadas',
  teclado: 'base e timbres',
  voz: 'melodia e segunda voz'
};

// Etapas do modelo, com "Partes dos instrumentos" montada a partir dos instrumentos ativos.
function templateStages(type) {
  return PROJECT_TEMPLATES[type].map(([name, items]) =>
    type === 'musica' && name === 'Partes dos instrumentos'
      ? [name, instrumentIds().map((id) => `${instName(id)}: ${PART_HINTS[id] || 'parte e passagens'}`)]
      : [name, items]
  );
}

// Etapas sugeridas ao criar um projeto de cada tipo.
const PROJECT_TEMPLATES = {
  // Tirar uma música existente para tocar (sozinho ou com a banda).
  musica: [
    ['Preparação', ['Ouvir a versão de referência', 'Definir tom e BPM', 'Mapear a estrutura (intro, estrofe, refrão…)', 'Escrever ou conferir a cifra']],
    // Os itens desta etapa vêm dos instrumentos ativos (ver templateStages).
    ['Partes dos instrumentos', []],
    ['Ensaio', ['Tocar cada parte com metrônomo', 'Tocar junto da gravação do início ao fim', 'Ensaio com a banda']],
    ['Pronto para tocar', ['Ajustar dinâmica, entradas e final', 'Gravar um ensaio e ouvir']]
  ],
  programacao: [
    ['Planejamento', ['Descrever o problema e o público', 'Listar requisitos e regras de negócio', 'Definir o escopo da primeira versão (MVP)']],
    ['Design', ['Modelar os dados (entidades e relações)', 'Desenhar as telas ou o protótipo', 'Escolher as tecnologias']],
    ['Desenvolvimento', ['Criar o repositório e a estrutura de pastas', 'Implementar o backend', 'Implementar o frontend', 'Integrar frontend e backend']],
    ['Testes', ['Testar os fluxos principais', 'Corrigir os bugs encontrados']],
    ['Publicação', ['Fazer o deploy', 'Escrever o README e a documentação']]
  ],
  estudo: [
    ['Preparação', ['Definir o objetivo', 'Escolher o material (curso, livro, vídeos)', 'Montar o cronograma']],
    ['Estudo', ['Estudar a teoria', 'Fazer exercícios práticos']],
    ['Prática', ['Construir um mini projeto', 'Revisar os pontos fracos']],
    ['Conclusão', ['Fazer uma revisão geral', 'Registrar o que aprendi']]
  ],
  pessoal: [
    ['Planejamento', ['Definir o objetivo e o resultado esperado', 'Listar os passos', 'Levantar o que é preciso (tempo, dinheiro, materiais)']],
    ['Execução', ['Dar o primeiro passo', 'Revisar o andamento toda semana']],
    ['Conclusão', ['Revisar o resultado', 'Registrar o que aprendi']]
  ],
  outro: [
    ['Planejamento', ['Definir o objetivo', 'Listar os passos']],
    ['Execução', []],
    ['Conclusão', ['Revisar o resultado']]
  ]
};

const PROJECT_FILTERS = {
  ativos: 'Ativos',
  andamento: 'Em andamento',
  planejado: 'Planejados',
  ideia: 'Ideias',
  pausado: 'Pausados',
  concluido: 'Concluídos',
  todos: 'Todos'
};

let openProjectId = null;
let projectFilter = 'ativos';
let projectTypeFilter = 'todos';
let musicTab = 'cifra'; // aba aberta no painel da música: 'cifra' ou um instrumento

const itemTaskId = (itemId) => 'p:' + itemId;
const cleanList = (value, max) => (Array.isArray(value) ? value.slice(0, max) : []);

// Aceita somente links http(s); evita links "javascript:" vindos de backups.
function safeUrl(value) {
  if (typeof value !== 'string' || value.length > 2000) return false;

  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

// Lê os projetos corrigindo qualquer campo inválido.
// ids: instrumentos conhecidos (inclui removidos), para guardar as partes das músicas.
function sanitizeProjects(raw, ids = knownInstrumentIds()) {
  if (!Array.isArray(raw)) return [];

  const freshId = idFactory();
  const named = (max) => (entry) =>
    entry && typeof entry === 'object' && cleanText(entry.name, max).trim();

  return raw
    .slice(0, 1000)
    .filter(named(120))
    .map((project) => ({
      id: freshId(project.id),
      name: cleanText(project.name, 120).trim(),
      type: cleanChoice(LEGACY_TYPES[project.type] || project.type, PROJECT_TYPES, 'outro'),
      status: cleanChoice(project.status, PROJECT_STATUS, 'planejado'),
      priority: cleanChoice(project.priority, PROJECT_PRIORITY, 'media'),
      description: cleanText(project.description, 2000),
      start: cleanKey(project.start),
      deadline: cleanKey(project.deadline),
      created: cleanKey(project.created) || dateKey(today()),
      notes: cleanText(project.notes, 20000),
      stages: cleanList(project.stages, 100)
        .filter(named(120))
        .map((stage) => ({
          id: freshId(stage.id),
          name: cleanText(stage.name, 120).trim(),
          due: cleanKey(stage.due),
          items: cleanList(stage.items, 300)
            .filter(named(200))
            .map((item) => ({
              id: freshId(item.id),
              name: cleanText(item.name, 200).trim(),
              due: cleanKey(item.due)
            }))
        })),
      sessions: cleanList(project.sessions, 5000)
        .filter((session) => session && typeof session === 'object' && validDateKey(session.date))
        .map((session) => ({
          id: freshId(session.id),
          date: session.date,
          minutes: cleanInt(session.minutes, 1, 1440, 1),
          notes: cleanText(session.notes, 500)
        })),
      links: cleanList(project.links, 100)
        .filter((link) => link && typeof link === 'object' && safeUrl(link.url))
        .map((link) => ({
          id: freshId(link.id),
          label: cleanText(link.label, 120),
          url: link.url
        })),
      music: sanitizeMusic(project.music, ids)
    }));
}

// Ficha da música: textos livres com tamanho limitado.
function sanitizeMusic(raw, ids = knownInstrumentIds()) {
  const music = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const parts = music.parts && typeof music.parts === 'object' ? music.parts : {};

  return {
    artist: cleanText(music.artist, 120),
    key: cleanText(music.key, 20),
    bpm: cleanInt(music.bpm, 20, 400, 0),
    meter: cleanText(music.meter, 10),
    structure: cleanText(music.structure, 500),
    chords: cleanText(music.chords, 30000),
    transpose: cleanInt(music.transpose, -11, 11, 0),
    parts: Object.fromEntries(
      ids.map((id) => [id, cleanText(Object.hasOwn(parts, id) ? parts[id] : '', 3000)])
    )
  };
}

const hasMusicInfo = (music) =>
  Boolean(
    music.artist || music.key || music.bpm || music.meter || music.structure ||
    music.chords || Object.values(music.parts).some(Boolean)
  );

// Mapa: id do item -> data em que foi concluído.
// Reaproveitado enquanto a lista de conclusões não muda (mesma regra do índice).
let doneMapCache = { source: null, length: -1, map: new Map() };

function projectDoneMap() {
  if (doneMapCache.source !== state.completions || doneMapCache.length !== state.completions.length) {
    const map = new Map();

    state.completions.forEach((completion) => {
      if (completion.taskId.startsWith('p:')) {
        map.set(completion.taskId.slice(2), completion.date);
      }
    });

    doneMapCache = { source: state.completions, length: state.completions.length, map };
  }

  return doneMapCache.map;
}

function projectStats(project, doneMap = projectDoneMap()) {
  const items = project.stages.flatMap((stage) =>
    stage.items.map((item) => ({ item, stage }))
  );
  const done = items.filter(({ item }) => doneMap.has(item.id)).length;
  const next = items.find(({ item }) => !doneMap.has(item.id)) || null;

  return {
    total: items.length,
    done,
    percentage: items.length ? Math.round((done / items.length) * 100) : 0,
    minutes: project.sessions.reduce((sum, session) => sum + session.minutes, 0),
    next
  };
}

function findItem(itemId) {
  for (const project of state.projects) {
    for (const stage of project.stages) {
      const item = stage.items.find((entry) => entry.id === itemId);
      if (item) return { project, stage, item };
    }
  }
  return null;
}

const currentProject = () =>
  state.projects.find((project) => project.id === openProjectId) || null;

// ---------- Integração com a rotina ----------

function projectEntriesFor(date) {
  const key = dateKey(date);
  const todayKey = dateKey(today());
  const doneMap = projectDoneMap();
  const entries = [];

  state.projects.forEach((project) => {
    const active = ACTIVE_STATUS.includes(project.status);

    project.stages.forEach((stage) => {
      stage.items.forEach((item) => {
        if (!item.due) return;

        const doneDate = doneMap.get(item.id);

        if (doneDate) {
          if (doneDate === key) {
            entries.push({ project, stage, item, done: true, doneDate });
          }
          return;
        }

        if (active && (item.due === key || (key === todayKey && item.due < todayKey))) {
          entries.push({ project, stage, item, done: false, overdue: item.due < key });
        }
      });
    });
  });

  return entries.sort(
    (a, b) =>
      Number(a.done) - Number(b.done) ||
      Number(Boolean(b.overdue)) - Number(Boolean(a.overdue)) ||
      PRIORITY_ORDER[a.project.priority] - PRIORITY_ORDER[b.project.priority]
  );
}

function projectItemRow(entry) {
  const { project, stage, item, done } = entry;
  const available =
    canComplete(selectedDate) && (!done || entry.doneDate === dateKey(selectedDate));

  return `
    <div class="task ${done ? 'done' : ''} ${entry.overdue ? 'late' : ''}">
      <button
        class="check ${done ? 'checked' : ''}"
        data-item-check="${esc(item.id)}"
        data-from="routine"
        aria-label="${done ? 'Reabrir' : 'Concluir'}: ${esc(item.name)}"
        aria-pressed="${done}"
        ${available ? '' : 'disabled'}
      >
        ${done ? icon('check') : ''}
      </button>

      <div class="task-info">
        <p class="task-title">${esc(item.name)}</p>
        <div class="task-meta">
          <span>${icon(PROJECT_TYPES[project.type][1])}${esc(project.name)}</span>
          <span>${esc(stage.name)}</span>
          ${entry.overdue ? `<span class="overdue">Atrasado · ${shortDate(parseKey(item.due))}</span>` : ''}
        </div>
      </div>

      <button class="icon-button edit-task" data-open-project="${esc(project.id)}" aria-label="Abrir projeto ${esc(project.name)}">
        ${icon('folder')}
      </button>
    </div>
  `;
}

// Conclui ou reabre um item (pela rotina ou pela tela do projeto).
function toggleItem(itemId, fromRoutine) {
  const found = findItem(itemId);
  if (!found) return;

  const doneDate = projectDoneMap().get(itemId);

  if (doneDate) {
    if (fromRoutine && (doneDate !== dateKey(selectedDate) || !canComplete(selectedDate))) return;

    if (balance() < XP_PER_TASK) {
      toast('Não dá para reabrir: esse XP já foi usado em uma recompensa.');
      return;
    }

    removeCompletion(itemTaskId(itemId), doneDate);
    commit('Item reaberto. −20 XP.');
    return;
  }

  if (fromRoutine && !canComplete(selectedDate)) return;

  state.completions.push({
    taskId: itemTaskId(itemId),
    date: dateKey(fromRoutine ? selectedDate : today())
  });

  // Concluir o primeiro item coloca o projeto em andamento.
  if (found.project.status === 'ideia' || found.project.status === 'planejado') {
    found.project.status = 'andamento';
  }

  const stats = projectStats(found.project);
  commit(
    stats.done === stats.total
      ? '+20 XP! Todos os itens do projeto foram concluídos.'
      : '+20 XP! Item concluído.'
  );
}

// ---------- Lista de projetos ----------

function projectsPage() {
  const project = currentProject();
  if (project) return projectDetail(project);

  openProjectId = null;

  const doneMap = projectDoneMap();
  const matchesStatus = (entry, filter) =>
    filter === 'todos' ||
    (filter === 'ativos' ? ACTIVE_STATUS.includes(entry.status) : entry.status === filter);

  const visible = state.projects
    .filter(
      (entry) =>
        matchesStatus(entry, projectFilter) &&
        (projectTypeFilter === 'todos' || entry.type === projectTypeFilter)
    )
    .sort(
      (a, b) =>
        Number(a.status === 'concluido') - Number(b.status === 'concluido') ||
        PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] ||
        (a.deadline || '9999').localeCompare(b.deadline || '9999') ||
        a.name.localeCompare(b.name, 'pt-BR')
    );

  const all = state.projects.map((entry) => projectStats(entry, doneMap));
  const inProgress = state.projects.filter((entry) => entry.status === 'andamento').length;
  const itemsDone = all.reduce((sum, stats) => sum + stats.done, 0);
  const itemsTotal = all.reduce((sum, stats) => sum + stats.total, 0);
  const minutes = all.reduce((sum, stats) => sum + stats.minutes, 0);

  return (
    heading(
      '',
      'Projetos',
      'Músicas para tocar, programação, estudos e projetos pessoais.',
      `<button class="button primary" data-proj="new">${icon('plus')}Novo projeto</button>`
    ) +
    `
    <section class="stat-strip" aria-label="Resumo dos projetos">
      <div><strong>${inProgress}</strong><span>em andamento</span></div>
      <div><strong>${itemsDone}<small>/${itemsTotal}</small></strong><span>itens concluídos</span></div>
      <div><strong>${formatDuration(minutes)}</strong><span>registradas</span></div>
    </section>

    <div class="project-toolbar">
      <div class="chips" role="group" aria-label="Filtrar por status">
        ${Object.entries(PROJECT_FILTERS)
          .map(([key, label]) => {
            const count = state.projects.filter((entry) => matchesStatus(entry, key)).length;
            return `
              <button class="chip ${projectFilter === key ? 'active' : ''}" data-proj-filter="${key}" aria-pressed="${projectFilter === key}">
                ${label} <small>${count}</small>
              </button>
            `;
          })
          .join('')}
      </div>

      <select id="project-type-filter" aria-label="Filtrar por tipo">
        <option value="todos">Todos os tipos</option>
        ${Object.entries(PROJECT_TYPES)
          .map(([key, [label]]) => `<option value="${key}" ${projectTypeFilter === key ? 'selected' : ''}>${label}</option>`)
          .join('')}
      </select>
    </div>

    <div class="projects-grid">
      ${
        visible.map((entry) => projectCard(entry, doneMap)).join('') ||
        `<div class="panel empty">${
          state.projects.length
            ? 'Nenhum projeto com esse filtro.'
            : 'Crie seu primeiro projeto: uma música, um sistema, uma construção…'
        }</div>`
      }
    </div>
  `
  );
}

function projectCard(project, doneMap) {
  const stats = projectStats(project, doneMap);
  const [typeName, typeIcon] = PROJECT_TYPES[project.type];
  const late =
    project.deadline && project.deadline < dateKey(today()) && project.status !== 'concluido';

  return `
    <button class="project-card" data-open-project="${esc(project.id)}" aria-label="Abrir projeto ${esc(project.name)}">
      <span class="project-card-top">
        <span class="type-icon type-${project.type}">${icon(typeIcon)}</span>
        <span class="status-badge status-${project.status}">${PROJECT_STATUS[project.status]}</span>
      </span>

      <span class="project-card-name">${esc(project.name)}</span>
      <span class="subtext">${[
        typeName,
        project.music.key && `Tom ${esc(shownKey(project.music))}`,
        project.music.bpm && `${project.music.bpm} BPM`,
        `Prioridade ${PROJECT_PRIORITY[project.priority].toLowerCase()}`
      ].filter(Boolean).join(' · ')}</span>

      <span class="progress"><span style="width:${stats.percentage}%"></span></span>

      <span class="project-card-meta">
        <span>${stats.done} de ${stats.total} itens · ${stats.percentage}%</span>
        ${project.deadline ? `<span class="${late ? 'overdue' : ''}">${icon('calendar')}${shortDate(parseKey(project.deadline))}</span>` : ''}
      </span>

      ${
        stats.next && project.status !== 'concluido'
          ? `<span class="project-next">Próximo: ${esc(stats.next.item.name)}</span>`
          : ''
      }
    </button>
  `;
}

// ---------- Detalhe do projeto ----------

function projectDetail(project) {
  const doneMap = projectDoneMap();
  const stats = projectStats(project, doneMap);
  const [typeName, typeIcon] = PROJECT_TYPES[project.type];
  const todayKey = dateKey(today());
  const late = project.deadline && project.deadline < todayKey && project.status !== 'concluido';

  const sessions = [...project.sessions].sort((a, b) => b.date.localeCompare(a.date));

  return `
    <button class="back-button" data-proj="back">${icon('back')}Projetos</button>

    ${heading(
      '',
      `<span class="type-icon type-${project.type}">${icon(typeIcon)}</span>${esc(project.name)}`,
      `${typeName} · <span class="status-badge status-${project.status}">${PROJECT_STATUS[project.status]}</span> · Prioridade ${PROJECT_PRIORITY[project.priority].toLowerCase()}`,
      `<button class="button secondary" data-proj="edit">${icon('edit')}Editar</button>`
    )}

    ${
      stats.total && stats.done === stats.total && project.status !== 'concluido'
        ? `
          <div class="notice project-finish">
            ${icon('check')}
            <span>Todos os itens foram concluídos.</span>
            <button class="button primary" data-proj="finish">Marcar projeto como concluído</button>
          </div>
        `
        : ''
    }

    <div class="project-layout">
      <div class="project-main">
        <section class="panel project-overview">
          <div class="overview-stats">
            <div><strong>${stats.percentage}%</strong><span>concluído</span></div>
            <div><strong>${stats.done}/${stats.total}</strong><span>itens</span></div>
            <div><strong>${formatDuration(stats.minutes)}</strong><span>registradas</span></div>
            <div>
              <strong class="${late ? 'overdue' : ''}">${project.deadline ? shortDate(parseKey(project.deadline)) : '—'}</strong>
              <span>prazo${late ? ' vencido' : ''}</span>
            </div>
          </div>

          <div class="progress" role="progressbar" aria-label="Progresso do projeto" aria-valuenow="${stats.percentage}" aria-valuemin="0" aria-valuemax="100">
            <span style="width:${stats.percentage}%"></span>
          </div>

          ${project.description ? `<p class="project-description">${esc(project.description)}</p>` : ''}

          <p class="project-dates subtext">
            ${project.start ? `Início: ${shortDate(parseKey(project.start))} · ` : ''}Criado em ${shortDate(parseKey(project.created))}
          </p>
        </section>

        ${project.type === 'musica' || hasMusicInfo(project.music) ? musicPanel(project) : ''}

        <div class="section-row">
          <h2>Etapas</h2>
          <button class="button secondary" data-proj="stage-new">${icon('plus')}Nova etapa</button>
        </div>

        ${
          project.stages.length
            ? project.stages.map((stage, index) => stageCard(project, stage, index, doneMap)).join('')
            : '<div class="panel empty">Divida o projeto em etapas (ex.: planejamento, execução, entrega).</div>'
        }

        <p class="routine-hint">
          Cada item concluído vale 20 XP. Itens com data aparecem na Minha rotina no dia marcado e, se atrasarem, também hoje.
        </p>
      </div>

      <aside class="project-side">
        <section class="panel">
          <div class="panel-head">
            <h2>Tempo investido</h2>
            <button class="text-button" data-proj="session-new">${icon('plus')}Registrar</button>
          </div>
          <p class="side-total">${formatDuration(stats.minutes)} <span class="subtext">em ${sessions.length} ${sessions.length === 1 ? 'sessão' : 'sessões'}</span></p>
          ${
            sessions.length
              ? `<div class="session-list">
                  ${sessions
                    .slice(0, 10)
                    .map(
                      (session) => `
                      <button class="session-row" data-proj-session="${esc(session.id)}" aria-label="Editar sessão de ${shortDate(parseKey(session.date))}">
                        <span class="session-date">${shortDate(parseKey(session.date))}</span>
                        <span class="session-notes">${esc(session.notes || 'Sem anotação')}</span>
                        <strong>${formatDuration(session.minutes)}</strong>
                      </button>
                    `
                    )
                    .join('')}
                </div>`
              : '<p class="subtext">Registre quanto tempo você dedicou e o que fez em cada sessão.</p>'
          }
        </section>

        <section class="panel">
          <h2>Notas</h2>
          <textarea id="project-notes" class="project-notes" maxlength="20000" aria-label="Notas do projeto" placeholder="Ideias, decisões, letras, comandos, medidas…">${esc(project.notes)}</textarea>
          <p class="form-note">Salvo automaticamente ao sair do campo.</p>
        </section>

        <section class="panel">
          <div class="panel-head">
            <h2>Links</h2>
            <button class="text-button" data-proj="link-new">${icon('plus')}Adicionar</button>
          </div>
          ${
            project.links.length
              ? `<ul class="link-list">
                  ${project.links
                    .map(
                      (link) => `
                      <li>
                        <a href="${esc(link.url)}" target="_blank" rel="noopener noreferrer">
                          ${icon('link')}<span>${esc(link.label || new URL(link.url).hostname)}</span>
                        </a>
                        <button class="icon-button" data-proj-link-delete="${esc(link.id)}" aria-label="Remover link ${esc(link.label || link.url)}">${icon('trash')}</button>
                      </li>
                    `
                    )
                    .join('')}
                </ul>`
              : '<p class="subtext">Repositório, cifra, vídeo de referência, loja de materiais…</p>'
          }
        </section>
      </aside>
    </div>
  `;
}

// ---------- Ficha da música ----------

// Escala usada na transposição (grafia mais comum em cifras brasileiras).
const NOTES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];
const NOTE_INDEX = {
  C: 0, 'B#': 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, Fb: 4, 'E#': 5, F: 5,
  'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11, Cb: 11
};

// Um acorde: nota (C, F#, Bb…), complemento (m, 7, maj7, sus4, add9, (9), °…)
// e baixo opcional (/E). Ex.: "F#m7(11)/E".
const CHORD = /^([A-G])([#b]?)((?:m|maj|min|dim|aug|sus|add|M|º|°|\+|-|\d|\(|\)|b|#|\/(?![A-G]))*?)(?:\/([A-G])([#b]?))?$/;

function transposeNote(letter, accidental, steps) {
  const index = NOTE_INDEX[letter + accidental];
  return NOTES[(index + steps + 120) % 12];
}

function transposeChord(chord, steps) {
  const match = chord.match(CHORD);
  if (!match) return chord;

  const [, letter, accidental, suffix, bassLetter, bassAccidental] = match;
  return (
    transposeNote(letter, accidental, steps) +
    suffix +
    (bassLetter ? '/' + transposeNote(bassLetter, bassAccidental, steps) : '')
  );
}

// Linha de acordes: todos os "pedaços" são acordes ou marcações como
// | , (2x) e rótulos entre colchetes como [Intro] e [Refrão].
const isChordToken = (token) => CHORD.test(token);
const isMarker = (token) =>
  /^(\||\|\||:|-|–|\(?\d+x\)?|x\d+|\.+|\[[^\]]*\]:?)$/i.test(token);

function isChordLine(line) {
  const tokens = line.trim().split(/\s+/).filter(Boolean);
  return tokens.length > 0 &&
    tokens.some(isChordToken) &&
    tokens.every((token) => isChordToken(token) || isMarker(token));
}

// Transpõe só as linhas de acordes, mantendo cada acorde na mesma coluna
// (em cima da mesma sílaba) sempre que possível.
function transposeText(text, steps) {
  return text
    .split('\n')
    .map((line) => {
      if (!isChordLine(line)) return line;

      let result = '';
      for (const match of line.matchAll(/\S+/g)) {
        const token = isChordToken(match[0]) ? transposeChord(match[0], steps) : match[0];
        const column = Math.max(match.index, result.length + (result ? 1 : 0));
        result = result.padEnd(column, ' ') + token;
      }
      return result;
    })
    .join('\n');
}

// Cifra e tom como aparecem na tela (já com a transposição aplicada).
const shownChords = (music) =>
  music.transpose ? transposeText(music.chords, music.transpose) : music.chords;
const shownKey = (music) =>
  music.transpose && CHORD.test(music.key) ? transposeChord(music.key, music.transpose) : music.key;
// Mantém o deslocamento entre −5 e +6 semitons (12 semitons = mesmo tom).
const normalizeSteps = (steps) => ((((steps % 12) + 12) % 12) + 5) % 12 - 5;

function musicPanel(project) {
  const music = project.music;
  const tab = musicTab === 'cifra' || isInstrument(musicTab) ? musicTab : 'cifra';
  const content = tab === 'cifra' ? shownChords(music) : music.parts[tab] || '';
  const key = shownKey(music);
  const offset = music.transpose;

  const facts = [
    music.artist && ['Artista', music.artist],
    key && ['Tom', offset && key !== music.key ? `${key} (original ${music.key})` : key],
    music.bpm && ['BPM', music.bpm],
    music.meter && ['Compasso', music.meter]
  ].filter(Boolean);

  const emptyText =
    tab === 'cifra'
      ? 'Cole a cifra da música: acordes em cima da letra, como nos sites de cifra.'
      : `O que ${esc(instLower(tab))} faz nesta música? Levada, linha, riffs, timbres, entradas e pausas.`;

  return `
    <section class="panel music-panel">
      <div class="panel-head">
        <div>
          <h2>Música</h2>
          <p class="subtext">Cifra, estrutura e o que cada instrumento faz.</p>
        </div>
        <div class="panel-actions">
          ${
            tab === 'cifra' && music.chords
              ? `
                <span class="transpose" role="group" aria-label="Transpor tom">
                  <button class="button secondary" data-proj="transpose" data-steps="-1" aria-label="Descer meio tom">−½</button>
                  ${
                    offset
                      ? `<button class="text-button" data-proj="transpose-reset" title="Voltar ao tom original">${offset > 0 ? '+' : '−'}${Math.abs(offset)} st · original</button>`
                      : '<span>Tom original</span>'
                  }
                  <button class="button secondary" data-proj="transpose" data-steps="1" aria-label="Subir meio tom">+½</button>
                </span>
              `
              : ''
          }
          <button class="button secondary" data-proj="music-edit">${icon('edit')}Editar</button>
        </div>
      </div>

      ${
        facts.length
          ? `<dl class="music-facts">${facts.map(([label, value]) => `<div><dt>${label}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>`
          : ''
      }
      ${music.structure ? `<p class="music-structure"><strong>Estrutura:</strong> ${esc(music.structure)}</p>` : ''}

      <div class="chips music-tabs" role="group" aria-label="Parte da música">
        <button class="chip ${tab === 'cifra' ? 'active' : ''}" data-music-tab="cifra" aria-pressed="${tab === 'cifra'}">
          ${icon('note')}Cifra
        </button>
        ${instrumentIds().map(
          (id) => `
          <button class="chip ${tab === id ? 'active' : ''} ${music.parts[id] ? '' : 'unfilled'}" data-music-tab="${id}" aria-pressed="${tab === id}" ${instStyle(id)}>
            <span class="chip-dot"></span>${instHtml(id)}
          </button>
        `
        ).join('')}
      </div>

      ${
        content
          ? `<pre class="${tab === 'cifra' ? 'chord-sheet' : 'part-text'}" ${tab === 'cifra' ? '' : instStyle(tab)}>${esc(content)}</pre>`
          : `<div class="empty music-empty">${emptyText}<br><button class="text-button" data-proj="music-edit">Escrever agora</button></div>`
      }
    </section>
  `;
}

function openMusicForm(project) {
  const music = project.music;
  const tab = musicTab === 'cifra' || isInstrument(musicTab) ? musicTab : 'cifra';

  if (tab !== 'cifra') {
    openForm({
      eyebrow: project.name.toUpperCase(),
      title: `Parte: ${instName(tab)}`,
      wide: true,
      body: `
        <label for="music-part">O que ${esc(instLower(tab))} faz nesta música</label>
        <textarea name="part" id="music-part" class="mono" maxlength="3000" rows="12" placeholder="Ex.: Intro só no chimbal. Estrofe: levada leve com aro. Refrão: caixa cheia e prato de condução. Virada antes do último refrão.">${esc(music.parts[tab] || '')}</textarea>
        <p class="form-note">Essa parte também aparece no Estúdio, na semana de ${esc(instLower(tab))}.</p>
      `,
      onSubmit(form) {
        project.music.parts[tab] = cleanText(String(form.get('part') || '').replace(/\s+$/, ''), 3000);
        commit('Parte salva.');
      }
    });
    return;
  }

  openForm({
    eyebrow: project.name.toUpperCase(),
    title: 'Ficha da música',
    wide: true,
    body: `
      <div class="field-grid music-grid">
        <div>
          <label for="music-artist">Artista / versão</label>
          <input name="artist" id="music-artist" maxlength="120" value="${esc(music.artist)}" placeholder="Ex.: Ministério X (ao vivo)">
        </div>
        <div>
          <label for="music-key">Tom</label>
          <input name="key" id="music-key" maxlength="20" value="${esc(shownKey(music))}" placeholder="Ex.: G">
        </div>
        <div>
          <label for="music-bpm">BPM</label>
          <input type="number" name="bpm" id="music-bpm" min="20" max="400" value="${music.bpm || ''}" placeholder="Ex.: 72">
        </div>
        <div>
          <label for="music-meter">Compasso</label>
          <input name="meter" id="music-meter" maxlength="10" value="${esc(music.meter)}" placeholder="Ex.: 4/4">
        </div>
      </div>

      <label for="music-structure">Estrutura</label>
      <input name="structure" id="music-structure" maxlength="500" value="${esc(music.structure)}" placeholder="Ex.: Intro – Estrofe – Pré – Refrão – Estrofe – Refrão – Ponte – Refrão 2x – Final">

      <label for="music-chords">Cifra</label>
      <textarea name="chords" id="music-chords" class="mono chords-input" maxlength="30000" wrap="off" placeholder="G        D/F#     Em&#10;Letra da música aqui…">${esc(shownChords(music))}</textarea>
      <p class="form-note">Use espaços para alinhar os acordes em cima da letra. As linhas só com acordes podem ser transpostas com os botões ½ tom.${
        music.transpose ? ' Ao salvar, o tom mostrado aqui passa a ser o tom original.' : ''
      }</p>
    `,
    onSubmit(form) {
      Object.assign(project.music, {
        artist: cleanText(String(form.get('artist') || '').trim(), 120),
        key: cleanText(String(form.get('key') || '').trim(), 20),
        bpm: cleanInt(Number(form.get('bpm')), 20, 400, 0),
        meter: cleanText(String(form.get('meter') || '').trim(), 10),
        structure: cleanText(String(form.get('structure') || '').trim(), 500),
        chords: cleanText(String(form.get('chords') || '').replace(/\s+$/, ''), 30000),
        transpose: 0
      });
      commit('Ficha da música salva.');
    }
  });
}

function stageCard(project, stage, index, doneMap) {
  const done = stage.items.filter((item) => doneMap.has(item.id)).length;
  const percentage = stage.items.length ? Math.round((done / stage.items.length) * 100) : 0;
  const todayKey = dateKey(today());

  return `
    <section class="panel stage ${stage.items.length && done === stage.items.length ? 'complete' : ''}">
      <div class="stage-head">
        <div>
          <h3><span class="stage-num">${index + 1}</span>${esc(stage.name)}</h3>
          <p class="subtext">
            ${done} de ${stage.items.length} itens
            ${stage.due ? ` · até ${shortDate(parseKey(stage.due))}` : ''}
          </p>
        </div>
        <span class="row-actions">
          <button class="icon-button" data-proj-stage-move="-1" data-stage="${esc(stage.id)}" aria-label="Mover etapa para cima" ${index === 0 ? 'disabled' : ''}>${icon('up')}</button>
          <button class="icon-button" data-proj-stage-move="1" data-stage="${esc(stage.id)}" aria-label="Mover etapa para baixo" ${index === project.stages.length - 1 ? 'disabled' : ''}>${icon('down')}</button>
          <button class="icon-button" data-proj-stage-edit="${esc(stage.id)}" aria-label="Editar etapa ${esc(stage.name)}">${icon('edit')}</button>
        </span>
      </div>

      <div class="progress"><span style="width:${percentage}%"></span></div>

      ${
        stage.items.length
          ? `<ul class="checklist">
              ${stage.items
                .map((item) => {
                  const isDone = doneMap.has(item.id);
                  const overdue = !isDone && item.due && item.due < todayKey;

                  return `
                    <li class="check-item ${isDone ? 'done' : ''}">
                      <button
                        class="check ${isDone ? 'checked' : ''}"
                        data-item-check="${esc(item.id)}"
                        aria-label="${isDone ? 'Reabrir' : 'Concluir'}: ${esc(item.name)}"
                        aria-pressed="${isDone}"
                      >${isDone ? icon('check') : ''}</button>
                      <span class="check-name">${esc(item.name)}</span>
                      ${
                        item.due
                          ? `<span class="due ${overdue ? 'overdue' : ''}">${icon('calendar')}${shortDate(parseKey(item.due))}</span>`
                          : ''
                      }
                      <button class="icon-button" data-proj-item-edit="${esc(item.id)}" aria-label="Editar ${esc(item.name)}">${icon('edit')}</button>
                    </li>
                  `;
                })
                .join('')}
            </ul>`
          : ''
      }

      <form class="quick-add" data-quick-add="${esc(stage.id)}">
        <input name="quick" maxlength="200" placeholder="Adicionar item e pressionar Enter" aria-label="Novo item em ${esc(stage.name)}" autocomplete="off">
        <button type="submit" class="icon-button" aria-label="Adicionar item">${icon('plus')}</button>
      </form>
    </section>
  `;
}

// ---------- Formulários ----------

function templateSummary(type) {
  return PROJECT_TEMPLATES[type].map(([name]) => name).join(' → ');
}

function openProjectForm(project = null) {
  const types = Object.entries(PROJECT_TYPES).map(([key, [label, iconName]]) => [key, icon(iconName) + label]);
  const statuses = Object.entries(PROJECT_STATUS).map(([key, label]) => [key, label, `data-tone="status-${key}"`]);
  const priorities = Object.entries(PROJECT_PRIORITY).map(([key, label]) => [key, `<i class="priority-dot priority-${key}"></i>${label}`]);

  openForm({
    eyebrow: 'SEUS PROJETOS',
    title: project ? 'Editar projeto' : 'Novo projeto',
    body: `
      <label for="project-name">Nome do projeto</label>
      <input name="name" id="project-name" required maxlength="120" value="${esc(project?.name || '')}" placeholder="Ex.: Tocar “Nome da música”, Sistema do CREA, Organizar o estúdio…">

      ${chipField('type', types, project?.type || 'musica', 'Tipo')}
      ${chipField('status', statuses, project?.status || 'planejado', 'Status')}
      ${chipField('priority', priorities, project?.priority || 'media', 'Prioridade')}

      <div class="field-grid">
        <div>
          <label for="project-start">Início <span class="subtext">(opcional)</span></label>
          <input type="date" name="start" id="project-start" value="${esc(project?.start || '')}">
        </div>
        <div>
          <label for="project-deadline">Prazo <span class="subtext">(opcional)</span></label>
          <input type="date" name="deadline" id="project-deadline" value="${esc(project?.deadline || '')}">
        </div>
      </div>

      <label for="project-description">Descrição <span class="subtext">(opcional)</span></label>
      <textarea name="description" id="project-description" maxlength="2000" placeholder="Objetivo, contexto, o que significa “pronto”…">${esc(project?.description || '')}</textarea>

      ${
        project
          ? ''
          : `
            <label class="checkbox-label">
              <input type="checkbox" name="template" checked>
              Criar etapas sugeridas para o tipo
            </label>
            <p class="form-note" id="template-note">${templateSummary('musica')}</p>
          `
      }
    `,
    onOpen(form) {
      if (project) return;
      const typeField = form.querySelector('[data-field=type]');
      typeField.addEventListener('change', () => {
        form.querySelector('#template-note').textContent = templateSummary(
          cleanChoice(typeField.querySelector('input:checked').value, PROJECT_TYPES, 'outro')
        );
      });
    },
    onSubmit(form, element) {
      const name = String(form.get('name') || '').trim();

      if (!name) {
        element.querySelector('#project-name').setCustomValidity('Informe um nome.');
        element.querySelector('#project-name').reportValidity();
        return false;
      }

      const start = cleanKey(form.get('start'));
      const deadline = cleanKey(form.get('deadline'));

      if (start && deadline && deadline < start) {
        element.querySelector('#project-deadline').setCustomValidity('O prazo deve ser depois do início.');
        element.querySelector('#project-deadline').reportValidity();
        return false;
      }

      const data = {
        name: name.slice(0, 120),
        type: cleanChoice(form.get('type'), PROJECT_TYPES, 'outro'),
        status: cleanChoice(form.get('status'), PROJECT_STATUS, 'planejado'),
        priority: cleanChoice(form.get('priority'), PROJECT_PRIORITY, 'media'),
        start,
        deadline,
        description: cleanText(String(form.get('description') || '').trim(), 2000)
      };

      const existing = project && state.projects.find((entry) => entry.id === project.id);

      if (existing) {
        Object.assign(existing, data);
        commit('Projeto atualizado.');
        return;
      }

      const created = {
        id: uid(),
        ...data,
        created: dateKey(today()),
        notes: '',
        stages:
          form.get('template') === 'on'
            ? templateStages(data.type).map(([stageName, items]) => ({
                id: uid(),
                name: stageName,
                due: '',
                items: items.map((itemName) => ({ id: uid(), name: itemName, due: '' }))
              }))
            : [],
        sessions: [],
        links: [],
        music: sanitizeMusic()
      };

      state.projects.push(created);
      openProjectId = created.id;
      page = 'projetos'; // vale também quando o projeto é criado pelo botão "+"
      commit('Projeto criado.');
      window.scrollTo({ top: 0 });
    },
    onDelete: project
      ? () =>
          askConfirm(
            'Excluir projeto?',
            `“${project.name}” e todas as suas etapas, sessões e notas serão removidos. O XP já conquistado será mantido.`,
            () => {
              state.projects = state.projects.filter((entry) => entry.id !== project.id);
              openProjectId = null;
              commit('Projeto excluído.');
            }
          )
      : null
  });
}

// "Item de projeto" do botão "+": escolhe o projeto e a etapa sem sair da tela atual.
function openQuickItemForm() {
  const projects = state.projects.filter((project) => ACTIVE_STATUS.includes(project.status));

  if (!projects.length) {
    toast('Crie um projeto primeiro.');
    openProjectForm();
    return;
  }

  const current = projects.find((project) => project.id === openProjectId) || projects[0];

  openForm({
    eyebrow: 'SEUS PROJETOS',
    title: 'Novo item de projeto',
    body: `
      <label for="quick-item-name">O que precisa ser feito?</label>
      <input name="name" id="quick-item-name" required maxlength="200" placeholder="Ex.: Tirar a linha de baixo do refrão">

      <div class="field-grid">
        <div>
          <label for="quick-item-project">Projeto</label>
          <select name="project" id="quick-item-project">
            ${projects.map((project) => `<option value="${esc(project.id)}" ${project === current ? 'selected' : ''}>${esc(project.name)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label for="quick-item-stage">Etapa</label>
          <select name="stage" id="quick-item-stage"></select>
        </div>
      </div>

      ${chipField('when', [['today', 'Hoje'], ['tomorrow', 'Amanhã'], ['date', 'Escolher data'], ['none', 'Sem data']], 'today', 'Quando')}
      <div id="quick-item-date-field" hidden>
        <label for="quick-item-date">Data</label>
        <input type="date" name="date" id="quick-item-date" value="${dateKey(addDays(today(), 2))}">
      </div>
      <p class="form-note">Com data, o item aparece na tela Hoje e vale 20 XP ao concluir.</p>
    `,
    onOpen(form) {
      const projectSelect = form.querySelector('#quick-item-project');
      const stageSelect = form.querySelector('#quick-item-stage');

      const fillStages = () => {
        const project = state.projects.find((entry) => entry.id === projectSelect.value);
        stageSelect.innerHTML = project.stages.length
          ? project.stages.map((stage) => `<option value="${esc(stage.id)}">${esc(stage.name)}</option>`).join('')
          : '<option value="">Nova etapa “Tarefas”</option>';
      };

      projectSelect.addEventListener('change', fillStages);
      form.querySelector('[data-field=when]').addEventListener('change', (event) => {
        form.querySelector('#quick-item-date-field').hidden = event.target.value !== 'date';
      });
      fillStages();
    },
    onSubmit(form) {
      const name = String(form.get('name') || '').trim();
      const project = state.projects.find((entry) => entry.id === form.get('project'));
      if (!name || !project) return false;

      let stage = project.stages.find((entry) => entry.id === form.get('stage'));

      if (!stage) {
        stage = { id: uid(), name: 'Tarefas', due: '', items: [] };
        project.stages.push(stage);
      }

      const when = form.get('when');
      const due =
        when === 'today'
          ? dateKey(today())
          : when === 'tomorrow'
            ? dateKey(addDays(today(), 1))
            : when === 'date'
              ? cleanKey(form.get('date'))
              : '';

      stage.items.push({ id: uid(), name: name.slice(0, 200), due });
      commit(`Item adicionado em “${project.name}”.`);
    }
  });
}

function openStageForm(project, stage = null) {
  openForm({
    eyebrow: project.name.toUpperCase(),
    title: stage ? 'Editar etapa' : 'Nova etapa',
    body: `
      <label for="stage-name">Nome da etapa</label>
      <input name="name" id="stage-name" required maxlength="120" value="${esc(stage?.name || '')}" placeholder="Ex.: Gravação">

      <label for="stage-due">Concluir até <span class="subtext">(opcional)</span></label>
      <input type="date" name="due" id="stage-due" value="${esc(stage?.due || '')}">
    `,
    onSubmit(form) {
      const name = String(form.get('name') || '').trim();
      if (!name) return false;

      const data = { name: name.slice(0, 120), due: cleanKey(form.get('due')) };
      const current = stage && project.stages.find((entry) => entry.id === stage.id);

      if (current) {
        Object.assign(current, data);
      } else {
        project.stages.push({ id: uid(), ...data, items: [] });
      }

      commit(current ? 'Etapa atualizada.' : 'Etapa criada.');
    },
    onDelete: stage
      ? () =>
          askConfirm(
            'Excluir etapa?',
            `“${stage.name}” e ${stage.items.length} ${stage.items.length === 1 ? 'item' : 'itens'} serão removidos. O XP já conquistado será mantido.`,
            () => {
              project.stages = project.stages.filter((entry) => entry.id !== stage.id);
              commit('Etapa excluída.');
            }
          )
      : null
  });
}

function openItemForm(itemId) {
  const found = findItem(itemId);
  if (!found) return;

  const { project, stage, item } = found;

  openForm({
    eyebrow: project.name.toUpperCase(),
    title: 'Editar item',
    body: `
      <label for="item-edit-name">Item</label>
      <input name="name" id="item-edit-name" required maxlength="200" value="${esc(item.name)}">

      <div class="field-grid">
        <div>
          <label for="item-edit-due">Data <span class="subtext">(opcional)</span></label>
          <input type="date" name="due" id="item-edit-due" value="${esc(item.due)}">
        </div>
        <div>
          <label for="item-edit-stage">Etapa</label>
          <select name="stage" id="item-edit-stage">
            ${project.stages
              .map((entry) => `<option value="${esc(entry.id)}" ${entry.id === stage.id ? 'selected' : ''}>${esc(entry.name)}</option>`)
              .join('')}
          </select>
        </div>
      </div>
      <p class="form-note">Com data, o item aparece na Minha rotina no dia marcado (e hoje, se estiver atrasado).</p>
    `,
    onSubmit(form) {
      const name = String(form.get('name') || '').trim();
      if (!name) return false;

      item.name = name.slice(0, 200);
      item.due = cleanKey(form.get('due'));

      const target = project.stages.find((entry) => entry.id === form.get('stage'));

      if (target && target !== stage) {
        stage.items = stage.items.filter((entry) => entry.id !== item.id);
        target.items.push(item);
      }

      commit('Item atualizado.');
    },
    onDelete: () => {
      stage.items = stage.items.filter((entry) => entry.id !== item.id);
      commit('Item excluído.');
    }
  });
}

function openSessionForm(project, session = null) {
  openForm({
    eyebrow: project.name.toUpperCase(),
    title: session ? 'Editar sessão' : 'Registrar tempo',
    body: `
      <div class="field-grid">
        <div>
          <label for="session-date">Data</label>
          <input type="date" name="date" id="session-date" required value="${esc(session?.date || dateKey(today()))}">
        </div>
        <div>
          <label for="session-minutes">Minutos</label>
          <input type="number" name="minutes" id="session-minutes" required min="1" max="1440" value="${session?.minutes || 60}">
        </div>
      </div>

      <label for="session-notes">O que você fez? <span class="subtext">(opcional)</span></label>
      <textarea name="notes" id="session-notes" maxlength="500" placeholder="Ex.: gravei o baixo da segunda estrofe">${esc(session?.notes || '')}</textarea>
    `,
    onSubmit(form, element) {
      const date = form.get('date');

      if (!validDateKey(date)) {
        element.querySelector('#session-date').setCustomValidity('Escolha uma data válida.');
        element.querySelector('#session-date').reportValidity();
        return false;
      }

      const data = {
        date,
        minutes: cleanInt(Number(form.get('minutes')), 1, 1440, 60),
        notes: cleanText(String(form.get('notes') || '').trim(), 500)
      };

      const current = session && project.sessions.find((entry) => entry.id === session.id);

      if (current) {
        Object.assign(current, data);
      } else {
        project.sessions.push({ id: uid(), ...data });
      }

      commit(current ? 'Sessão atualizada.' : `${formatDuration(data.minutes)} registradas.`);
    },
    onDelete: session
      ? () => {
          project.sessions = project.sessions.filter((entry) => entry.id !== session.id);
          commit('Sessão excluída.');
        }
      : null
  });
}

function openLinkForm(project) {
  openForm({
    eyebrow: project.name.toUpperCase(),
    title: 'Adicionar link',
    submitLabel: 'Adicionar',
    body: `
      <label for="link-url">Endereço</label>
      <input type="url" name="url" id="link-url" required maxlength="2000" placeholder="https://…">

      <label for="link-label">Nome <span class="subtext">(opcional)</span></label>
      <input name="label" id="link-label" maxlength="120" placeholder="Ex.: Repositório no GitHub">
    `,
    onSubmit(form, element) {
      const url = String(form.get('url') || '').trim();

      if (!safeUrl(url)) {
        element.querySelector('#link-url').setCustomValidity('Use um endereço que comece com http:// ou https://');
        element.querySelector('#link-url').reportValidity();
        return false;
      }

      project.links.push({
        id: uid(),
        url,
        label: cleanText(String(form.get('label') || '').trim(), 120)
      });

      commit('Link adicionado.');
    }
  });
}

// ---------- Ações ----------

document.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button || button.closest('#editor')) return;

  const data = button.dataset;

  // Voltar à lista quando o menu "Projetos" é clicado.
  if (data.page === 'projetos') {
    openProjectId = null;
  }

  if (data.openProject) {
    // O Estúdio pode abrir a música direto na parte de um instrumento.
    if (openProjectId !== data.openProject || data.musicTab) {
      musicTab = data.musicTab || 'cifra';
    }
    openProjectId = data.openProject;
    page = 'projetos';
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }

  if (data.itemCheck) {
    toggleItem(data.itemCheck, data.from === 'routine');
    return;
  }

  if (data.projFilter && Object.hasOwn(PROJECT_FILTERS, data.projFilter)) {
    projectFilter = data.projFilter;
    render();
    return;
  }

  const project = currentProject();

  if (data.proj === 'new') {
    openProjectForm();
    return;
  }

  if (data.proj === 'back') {
    openProjectId = null;
    render();
    return;
  }

  if (!project) return;

  if (data.projStageMove) {
    const index = project.stages.findIndex((stage) => stage.id === data.stage);
    const target = index + Number(data.projStageMove);

    if (index >= 0 && target >= 0 && target < project.stages.length) {
      [project.stages[index], project.stages[target]] = [project.stages[target], project.stages[index]];
      commit();
    }
  }

  if (data.projStageEdit) {
    const stage = project.stages.find((entry) => entry.id === data.projStageEdit);
    if (stage) openStageForm(project, stage);
  }

  if (data.projItemEdit) {
    openItemForm(data.projItemEdit);
  }

  if (data.projSession) {
    const session = project.sessions.find((entry) => entry.id === data.projSession);
    if (session) openSessionForm(project, session);
  }

  if (data.musicTab && (data.musicTab === 'cifra' || isInstrument(data.musicTab))) {
    musicTab = data.musicTab;
    render();
  }

  if (data.projLinkDelete) {
    project.links = project.links.filter((link) => link.id !== data.projLinkDelete);
    commit('Link removido.');
  }

  switch (data.proj) {
    case 'edit':
      openProjectForm(project);
      break;
    case 'finish':
      project.status = 'concluido';
      commit('Projeto concluído. Parabéns!');
      break;
    case 'stage-new':
      openStageForm(project);
      break;
    case 'session-new':
      openSessionForm(project);
      break;
    case 'link-new':
      openLinkForm(project);
      break;
    case 'music-edit':
      openMusicForm(project);
      break;
    case 'transpose': {
      const music = project.music;
      music.transpose = normalizeSteps(music.transpose + (Number(data.steps) === -1 ? -1 : 1));
      commit(shownKey(music) ? `Tom: ${shownKey(music)}` : 'Cifra transposta.');
      break;
    }
    case 'transpose-reset':
      project.music.transpose = 0;
      commit('Cifra de volta ao tom original.');
      break;
  }
});

// Adição rápida de itens em uma etapa (Enter no campo).
document.addEventListener('submit', (event) => {
  const form = event.target.closest('[data-quick-add]');
  if (!form) return;

  event.preventDefault();

  const project = currentProject();
  const stage = project?.stages.find((entry) => entry.id === form.dataset.quickAdd);
  const name = form.elements.quick.value.trim();

  if (!stage || !name) return;

  stage.items.push({ id: uid(), name: name.slice(0, 200), due: '' });
  commit();

  // Mantém o foco no campo para adicionar vários itens seguidos.
  document
    .querySelector(`[data-quick-add="${CSS.escape(stage.id)}"] input`)
    ?.focus();
});

document.addEventListener('change', (event) => {
  if (event.target.id === 'project-type-filter') {
    projectTypeFilter = cleanChoice(event.target.value, PROJECT_TYPES, 'todos');
    render();
  }

  if (event.target.id === 'project-notes') {
    const project = currentProject();
    if (!project) return;

    project.notes = cleanText(event.target.value, 20000);
    if (persist()) toast('Notas salvas.');
  }
});

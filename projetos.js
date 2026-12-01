'use strict';

// ===================================================================
// Projetos: músicas, sistemas, construções, estudos e outros.
//
// Estrutura de um projeto:
//   { id, name, type, status, priority, description, start, deadline,
//     created, notes, stages: [{ id, name, due, items: [{ id, name, due }] }],
//     sessions: [{ id, date, minutes, notes }], links: [{ id, label, url }] }
//
// Um item concluído é registrado em state.completions com taskId "p:<id do item>".
// Assim ele soma 20 XP e entra na sequência, igual às tarefas.
// Itens com data aparecem na Minha rotina no dia marcado (e hoje, se atrasados).
// ===================================================================

const PROJECT_TYPES = {
  musica: ['Música', 'music'],
  sistema: ['Sistema', 'code'],
  construcao: ['Construção', 'hammer'],
  estudo: ['Estudo', 'book'],
  outro: ['Outro', 'folder']
};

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

// Etapas sugeridas ao criar um projeto de cada tipo.
const PROJECT_TEMPLATES = {
  musica: [
    ['Composição', ['Definir tema e referências', 'Escrever a letra', 'Criar a melodia', 'Definir harmonia e cifra']],
    ['Arranjo', ['Definir tom e BPM', 'Montar a estrutura (intro, estrofe, refrão…)', 'Escolher os instrumentos', 'Criar as partes de cada instrumento']],
    ['Pré-produção', ['Gravar uma guia (voz e violão)', 'Preparar o click e o projeto na DAW']],
    ['Gravação', ['Gravar bateria', 'Gravar baixo', 'Gravar guitarra/violão', 'Gravar teclado', 'Gravar voz principal', 'Gravar vozes de apoio']],
    ['Edição e mixagem', ['Editar e alinhar as gravações', 'Mixar (volume, EQ, compressão)', 'Ouvir no fone, na caixa e no celular']],
    ['Finalização', ['Masterizar', 'Criar a capa', 'Publicar']]
  ],
  sistema: [
    ['Planejamento', ['Descrever o problema e o público', 'Listar requisitos e regras de negócio', 'Definir o escopo da primeira versão (MVP)']],
    ['Design', ['Modelar os dados (entidades e relações)', 'Desenhar as telas ou o protótipo', 'Escolher as tecnologias']],
    ['Desenvolvimento', ['Criar o repositório e a estrutura de pastas', 'Implementar o backend', 'Implementar o frontend', 'Integrar frontend e backend']],
    ['Testes', ['Testar os fluxos principais', 'Corrigir os bugs encontrados']],
    ['Publicação', ['Fazer o deploy', 'Escrever o README e a documentação']]
  ],
  construcao: [
    ['Planejamento', ['Definir o que será construído e as medidas', 'Fazer o desenho ou esquema', 'Levantar o orçamento']],
    ['Materiais', ['Listar materiais e ferramentas', 'Comprar o que falta']],
    ['Execução', ['Preparar o local', 'Montar a estrutura principal', 'Fazer instalações e ajustes']],
    ['Acabamento e testes', ['Fazer o acabamento', 'Testar e corrigir problemas']],
    ['Entrega', ['Limpar e organizar', 'Registrar fotos e anotações']]
  ],
  estudo: [
    ['Preparação', ['Definir o objetivo', 'Escolher o material (curso, livro, vídeos)', 'Montar o cronograma']],
    ['Estudo', ['Estudar a teoria', 'Fazer exercícios práticos']],
    ['Prática', ['Construir um mini projeto', 'Revisar os pontos fracos']],
    ['Conclusão', ['Fazer uma revisão geral', 'Registrar o que aprendi']]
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
function sanitizeProjects(raw) {
  if (!Array.isArray(raw)) return [];

  const usedIds = new Set();
  const freshId = (value) => {
    let id = cleanId(value);
    while (usedIds.has(id)) id = uid();
    usedIds.add(id);
    return id;
  };
  const named = (max) => (entry) =>
    entry && typeof entry === 'object' && cleanText(entry.name, max).trim();

  return raw
    .slice(0, 1000)
    .filter(named(120))
    .map((project) => ({
      id: freshId(project.id),
      name: cleanText(project.name, 120).trim(),
      type: cleanChoice(project.type, PROJECT_TYPES, 'outro'),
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
        }))
    }));
}

// Mapa: id do item -> data em que foi concluído.
function projectDoneMap() {
  const map = new Map();

  state.completions.forEach((completion) => {
    if (completion.taskId.startsWith('p:')) {
      map.set(completion.taskId.slice(2), completion.date);
    }
  });

  return map;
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

const formatHours = (minutes) =>
  minutes >= 60
    ? `${Math.floor(minutes / 60)}h${minutes % 60 ? String(minutes % 60).padStart(2, '0') : ''}`
    : `${minutes} min`;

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
    <div class="task ${done ? 'done' : ''}">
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
      'Músicas, sistemas, construções e tudo que você está criando.',
      `<button class="button primary" data-proj="new">${icon('plus')}Novo projeto</button>`
    ) +
    `
    <section class="stat-strip" aria-label="Resumo dos projetos">
      <div><strong>${inProgress}</strong><span>em andamento</span></div>
      <div><strong>${itemsDone}<small>/${itemsTotal}</small></strong><span>itens concluídos</span></div>
      <div><strong>${formatHours(minutes)}</strong><span>registradas</span></div>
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
      <span class="subtext">${typeName} · Prioridade ${PROJECT_PRIORITY[project.priority].toLowerCase()}</span>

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
            <div><strong>${formatHours(stats.minutes)}</strong><span>registradas</span></div>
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
          <p class="side-total">${formatHours(stats.minutes)} <span class="subtext">em ${sessions.length} ${sessions.length === 1 ? 'sessão' : 'sessões'}</span></p>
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
                        <strong>${formatHours(session.minutes)}</strong>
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
  const types = Object.entries(PROJECT_TYPES)
    .map(([key, [label]]) => `<option value="${key}" ${(project?.type || 'musica') === key ? 'selected' : ''}>${label}</option>`)
    .join('');
  const statuses = Object.entries(PROJECT_STATUS)
    .map(([key, label]) => `<option value="${key}" ${(project?.status || 'planejado') === key ? 'selected' : ''}>${label}</option>`)
    .join('');
  const priorities = Object.entries(PROJECT_PRIORITY)
    .map(([key, label]) => `<option value="${key}" ${(project?.priority || 'media') === key ? 'selected' : ''}>${label}</option>`)
    .join('');

  openForm({
    eyebrow: 'SEUS PROJETOS',
    title: project ? 'Editar projeto' : 'Novo projeto',
    body: `
      <label for="project-name">Nome do projeto</label>
      <input name="name" id="project-name" required maxlength="120" value="${esc(project?.name || '')}" placeholder="Ex.: Gravar cover de louvor, Sistema do CREA…">

      <div class="field-grid">
        <div>
          <label for="project-type">Tipo</label>
          <select name="type" id="project-type">${types}</select>
        </div>
        <div>
          <label for="project-status">Status</label>
          <select name="status" id="project-status">${statuses}</select>
        </div>
      </div>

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

      <label for="project-priority">Prioridade</label>
      <select name="priority" id="project-priority">${priorities}</select>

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
      const type = form.querySelector('#project-type');
      type.addEventListener('change', () => {
        form.querySelector('#template-note').textContent = templateSummary(
          cleanChoice(type.value, PROJECT_TYPES, 'outro')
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
            ? PROJECT_TEMPLATES[data.type].map(([stageName, items]) => ({
                id: uid(),
                name: stageName,
                due: '',
                items: items.map((itemName) => ({ id: uid(), name: itemName, due: '' }))
              }))
            : [],
        sessions: [],
        links: []
      };

      state.projects.push(created);
      openProjectId = created.id;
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

      commit(current ? 'Sessão atualizada.' : `${formatHours(data.minutes)} registradas.`);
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

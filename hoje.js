'use strict';

// ===================================================================
// Tela "Hoje": resumo do dia, alertas, agenda por período e próximos prazos.
// A agenda junta tarefas, a aula do estúdio e os itens de projeto com data.
// ===================================================================

// Limite de itens de projeto na agenda; o restante fica a um toque, em Projetos.
const ROUTINE_PROJECT_LIMIT = 12;

// Texto usado quando um período está vazio.
const PERIOD_EMPTY = { manha: 'pela manhã', tarde: 'à tarde', noite: 'à noite' };

// Itens do dia: tarefas, aula do estúdio e itens de projeto com data.
function dayItems(date) {
  const tasks = tasksFor(date);
  // Módulo desligado não coloca itens na agenda (o XP já ganho continua valendo).
  const studio = moduleOn('studio') ? studioEntry(date) : null;
  const projectItems = moduleOn('projects') ? projectEntriesFor(date) : [];

  const total = tasks.length + (studio ? 1 : 0) + projectItems.length;
  const completed =
    tasks.filter((task) => done(task, date)).length +
    (studio?.done ? 1 : 0) +
    projectItems.filter((entry) => entry.done).length;

  return { tasks, studio, projectItems, total, completed };
}

function greeting() {
  const hour = new Date().getHours();
  return hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite';
}

// Período sugerido para algo novo, conforme a hora atual.
function currentPeriod() {
  const hour = new Date().getHours();
  return hour < 12 ? 'manha' : hour < 18 ? 'tarde' : 'noite';
}

// Ex.: 2 → "Toda terça", 6 → "Todo sábado".
const weeklyLabel = (day) =>
  `${day === 0 || day === 6 ? 'Todo' : 'Toda'} ${DAY_NAMES[day].replace('-feira', '').toLowerCase()}`;

const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;

// Ex.: "tarefa, aula ou item de projeto concluído", conforme os módulos ligados.
// A concordância segue a última palavra (item → concluído; tarefa/aula → concluída).
function xpSources() {
  const sources = ['tarefa'];
  if (moduleOn('studio')) sources.push('aula');
  if (moduleOn('projects')) sources.push('item de projeto');
  const list = sources.length > 1 ? `${sources.slice(0, -1).join(', ')} ou ${sources[sources.length - 1]}` : sources[0];
  return `${list} ${moduleOn('projects') ? 'concluído' : 'concluída'}`;
}

function routine() {
  const day = dayItems(selectedDate);
  const week = visibleDates();
  const todayKey = dateKey(today());
  const selectedKey = dateKey(selectedDate);
  const isToday = selectedKey === todayKey;
  const isYesterday = selectedKey === dateKey(week[0]);
  const percentage = day.total ? Math.round((day.completed / day.total) * 100) : 0;

  const longDate = capitalize(fmtDate(selectedDate, { weekday: 'long', day: 'numeric', month: 'long' }));
  const title = isToday
    ? `${greeting()}${state.name ? `, ${esc(state.name)}` : ''}`
    : isYesterday
      ? 'Ontem'
      : capitalize(fmtDate(selectedDate, { weekday: 'long' }));

  return `
    <div class="heading today-heading">
      <div>
        <p class="heading-date">${isToday ? `Hoje · ${longDate}` : longDate}</p>
        <h1>${title}</h1>
      </div>
      <button class="button primary desktop-only" data-action="quick-add">${icon('plus')}Adicionar</button>
    </div>

    ${summaryCards(day, percentage, isToday)}
    ${dayAlerts(week, isToday, isYesterday)}
    ${weekStrip(week)}

    <div class="today-layout ${moduleOn('projects') ? '' : 'single'}">
      <div class="agenda">
        ${Object.entries(PERIODS).map(([key, period]) => agendaPeriod(key, period, day)).join('')}
        ${agendaProjects(day)}
      </div>

      ${
        moduleOn('projects')
          ? `<aside class="today-side">${upcomingPanel()}${activeProjectsPanel()}</aside>`
          : ''
      }
    </div>

    <p class="routine-hint">
      20 XP por ${xpSources()} · 1.000 XP por recompensa
    </p>
  `;
}

// ---------- Cartões de resumo ----------

function summaryCards(day, percentage, isToday) {
  const xp = balance();
  const days = streak();
  const studioWeekInfo = state.studio.enabled ? studioWeek(today()) : null;
  const instrument = studioWeekInfo?.instrument;
  const lesson = instrument ? nextLesson(instrument) : null;

  const studioCard = !moduleOn('studio')
    ? ''
    : !state.studio.enabled
    ? `
      <button class="stat stat-studio" data-page="estudio">
        <span class="stat-icon">${icon('music')}</span>
        <span class="stat-label">Estúdio</span>
        <strong class="stat-text">Montar cronograma</strong>
        <span class="stat-hint">Um instrumento por semana</span>
      </button>
    `
    : `
      <button class="stat stat-studio" data-page="estudio" ${instrument ? instStyle(instrument) : ''}>
        <span class="stat-icon">${icon('music')}</span>
        <span class="stat-label">${instrument ? 'Semana de' : 'Estúdio'}</span>
        <strong class="stat-text">${instrument ? instHtml(instrument) : 'Semana de pausa'}</strong>
        <span class="stat-hint">${lesson ? esc(lesson.title) : instrument ? 'Plano concluído' : 'O ciclo continua na próxima semana'}</span>
      </button>
    `;

  return `
    <section class="summary-cards" aria-label="Resumo" style="--cards:${studioCard ? 4 : 3}">
      <div class="stat stat-progress ${day.total && day.completed === day.total ? 'complete' : ''}">
        <span class="stat-icon">${icon('check')}</span>
        <span class="stat-label">${isToday ? 'Progresso do dia' : 'Progresso'}</span>
        <strong>${day.completed}<small>/${day.total}</small></strong>
        <div class="progress" role="progressbar" aria-label="Progresso do dia" aria-valuenow="${percentage}" aria-valuemin="0" aria-valuemax="100">
          <span style="width:${percentage}%"></span>
        </div>
        <span class="stat-hint">${day.total ? (day.completed === day.total ? 'Tudo concluído!' : `${percentage}% concluído`) : 'Nada planejado'}</span>
      </div>

      <div class="stat stat-streak">
        <span class="stat-icon">${icon('flame')}</span>
        <span class="stat-label">Sequência</span>
        <strong>${days}<small> ${days === 1 ? 'dia' : 'dias'}</small></strong>
        <span class="stat-hint">${days ? 'Continue assim' : 'Conclua algo hoje'}</span>
      </div>

      <button class="stat stat-xp" data-page="recompensas">
        <span class="stat-icon">${icon('coin')}</span>
        <span class="stat-label">XP disponível</span>
        <strong>${xp.toLocaleString('pt-BR')}</strong>
        <span class="stat-hint">${
          xp >= XP_PER_REWARD
            ? 'Recompensa disponível!'
            : `Faltam ${(XP_PER_REWARD - xp).toLocaleString('pt-BR')} para resgatar`
        }</span>
      </button>

      ${studioCard}
    </section>
  `;
}

// ---------- Alertas ----------

function dayAlerts(week, isToday, isYesterday) {
  const alerts = [];
  const overdue = moduleOn('projects')
    ? projectEntriesFor(today()).filter((entry) => entry.overdue && !entry.done).length
    : 0;

  if (overdue) {
    alerts.push(`
      <div class="alert alert-danger">
        ${icon('alert')}
        <span><strong>${plural(overdue, 'item atrasado', 'itens atrasados')}</strong> nos seus projetos.</span>
        ${isToday ? '' : '<button class="text-button" data-action="today">Ver hoje</button>'}
      </div>
    `);
  }

  if (isToday) {
    const yesterday = dayItems(week[0]);
    const pending = yesterday.total - yesterday.completed;

    if (pending) {
      alerts.push(`
        <div class="alert alert-warn">
          ${icon('clock')}
          <span><strong>${plural(pending, 'item de ontem', 'itens de ontem')}</strong> ainda ${pending === 1 ? 'pode' : 'podem'} ser ${pending === 1 ? 'concluído' : 'concluídos'} hoje.</span>
          <button class="text-button" data-date="${dateKey(week[0])}">Ver ontem</button>
        </div>
      `);
    }
  } else if (isYesterday) {
    alerts.push(`<div class="alert alert-warn">${icon('clock')}<span>Último dia para concluir os itens de ontem.</span></div>`);
  } else {
    alerts.push(`<div class="alert alert-info">${icon('calendar')}<span>Modo planejamento: a conclusão fica disponível no dia e no dia seguinte.</span></div>`);
  }

  return alerts.length ? `<div class="alerts">${alerts.join('')}</div>` : '';
}

// ---------- Dias ----------

function weekStrip(week) {
  const todayKey = dateKey(today());
  const selectedKey = dateKey(selectedDate);

  return `
    <section class="week-section" aria-label="Dias">
      <div class="week">
        ${week
          .map((date, index) => {
            const key = dateKey(date);
            const info = dayItems(date);
            const ratio = info.total ? info.completed / info.total : 0;
            const load = !info.total
              ? 'empty'
              : ratio === 1
                ? 'full'
                : key < todayKey
                  ? 'missed'
                  : 'partial';

            return `
              <button
                class="day ${key === selectedKey ? 'selected' : ''} ${key === todayKey ? 'today' : ''}"
                data-date="${key}"
                aria-pressed="${key === selectedKey}"
                aria-label="${capitalize(fmtDate(date, { weekday: 'long', day: 'numeric' }))}: ${info.completed} de ${info.total} concluídos"
                ${key === todayKey ? 'aria-current="date"' : ''}
              >
                <span class="day-label">${index === 0 ? 'Ontem' : index === 1 ? 'Hoje' : SHORT[date.getDay()]}</span>
                <span class="day-number">${String(date.getDate()).padStart(2, '0')}</span>
                <span class="day-load ${load}" style="--ratio:${Math.round(ratio * 100)}%"></span>
              </button>
            `;
          })
          .join('')}
      </div>
    </section>
  `;
}

// ---------- Agenda ----------

function agendaPeriod(key, [name, iconName, className], day) {
  const items = day.tasks
    .filter((task) => task.period === key)
    .sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'));
  const studioHere = day.studio && day.studio.period === key;
  const count = items.length + (studioHere ? 1 : 0);
  const doneCount = items.filter((task) => done(task)).length + (studioHere && day.studio.done ? 1 : 0);

  return `
    <section class="agenda-period" aria-label="${name}">
      <div class="agenda-head">
        <span class="period-icon ${className}">${icon(iconName)}</span>
        <h2>${name}</h2>
        ${count ? `<span class="period-count">${doneCount}/${count}</span>` : ''}
        <button class="icon-button" data-action="new-task" data-period="${key}" aria-label="Adicionar tarefa: ${name}">${icon('plus')}</button>
      </div>
      ${
        count
          ? `<div class="task-list">${(studioHere ? studioRow(day.studio) : '') + items.map(taskRow).join('')}</div>`
          : `<button class="agenda-empty" data-action="new-task" data-period="${key}">Nada ${PERIOD_EMPTY[key]} <span>${icon('plus')}Adicionar</span></button>`
      }
    </section>
  `;
}

function agendaProjects(day) {
  if (!day.projectItems.length) return '';

  const extra = day.projectItems.length - ROUTINE_PROJECT_LIMIT;

  return `
    <section class="agenda-period" aria-label="Itens de projetos">
      <div class="agenda-head">
        <span class="period-icon project-color">${icon('folder')}</span>
        <h2>Projetos</h2>
        <span class="period-count">${day.projectItems.filter((entry) => entry.done).length}/${day.projectItems.length}</span>
      </div>
      <div class="task-list">
        ${day.projectItems.slice(0, ROUTINE_PROJECT_LIMIT).map(projectItemRow).join('')}
        ${extra > 0 ? `<button class="more-items" data-page="projetos">Mais ${extra} itens nos seus projetos →</button>` : ''}
      </div>
    </section>
  `;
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
          ${task.time ? `<span class="time-chip">${icon('clock')}${task.time}</span>` : ''}
          ${
            task.repeat === 'daily'
              ? `<span>${icon('repeat')}Todos os dias</span>`
              : task.repeat === 'weekly'
                ? `<span>${icon('repeat')}${weeklyLabel(task.day)}</span>`
                : '<span>Só nesta data</span>'
          }
        </div>
      </div>

      <button class="icon-button edit-task" data-edit-task="${esc(task.id)}" aria-label="Editar ${esc(task.name)}">
        ${icon('edit')}
      </button>
    </div>
  `;
}

// ---------- Coluna lateral ----------

// Itens e prazos de projeto nos próximos 14 dias.
function upcomingPanel() {
  const todayKey = dateKey(today());
  const limitKey = dateKey(addDays(today(), 14));
  const doneMap = projectDoneMap();
  const entries = [];

  state.projects
    .filter((project) => ACTIVE_STATUS.includes(project.status))
    .forEach((project) => {
      if (project.deadline && project.deadline >= todayKey && project.deadline <= limitKey) {
        entries.push({ date: project.deadline, name: 'Prazo final do projeto', project, deadline: true });
      }

      project.stages.forEach((stage) =>
        stage.items.forEach((item) => {
          if (item.due && item.due >= todayKey && item.due <= limitKey && !doneMap.has(item.id)) {
            entries.push({ date: item.due, name: item.name, project });
          }
        })
      );
    });

  entries.sort((a, b) => a.date.localeCompare(b.date) || Number(b.deadline || 0) - Number(a.deadline || 0));

  const when = (key) => {
    const days = Math.round((parseKey(key) - parseKey(todayKey)) / 86400000);
    return days === 0 ? ['Hoje', 'warn'] : days === 1 ? ['Amanhã', 'soon'] : [`Em ${days} dias`, ''];
  };

  return `
    <section class="panel side-panel">
      <div class="panel-head"><h2>Próximos prazos</h2></div>
      ${
        entries.length
          ? `<div class="upcoming-list">
              ${entries
                .slice(0, 6)
                .map((entry) => {
                  const [label, tone] = when(entry.date);
                  return `
                    <button class="upcoming-row ${entry.deadline ? 'is-deadline' : ''}" data-open-project="${esc(entry.project.id)}">
                      <span class="when ${tone}">${label}</span>
                      <span class="upcoming-text">
                        <strong>${esc(entry.name)}</strong>
                        <small>${esc(entry.project.name)}</small>
                      </span>
                    </button>
                  `;
                })
                .join('')}
            </div>`
          : '<p class="subtext">Nenhum prazo nas próximas duas semanas.</p>'
      }
    </section>
  `;
}

function activeProjectsPanel() {
  const doneMap = projectDoneMap();
  const projects = state.projects
    .filter((project) => ACTIVE_STATUS.includes(project.status))
    .sort(
      (a, b) =>
        Number(b.status === 'andamento') - Number(a.status === 'andamento') ||
        PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]
    )
    .slice(0, 4);

  return `
    <section class="panel side-panel">
      <div class="panel-head">
        <h2>Projetos ativos</h2>
        ${state.projects.length ? '<button class="text-button" data-page="projetos">Ver todos</button>' : ''}
      </div>
      ${
        projects.length
          ? `<div class="mini-projects">
              ${projects
                .map((project) => {
                  const stats = projectStats(project, doneMap);
                  return `
                    <button class="mini-project" data-open-project="${esc(project.id)}">
                      <span class="type-icon type-${project.type}">${icon(PROJECT_TYPES[project.type][1])}</span>
                      <span class="mini-project-info">
                        <strong>${esc(project.name)}</strong>
                        <span class="progress"><span style="width:${stats.percentage}%"></span></span>
                      </span>
                      <span class="mini-project-pct">${stats.percentage}%</span>
                    </button>
                  `;
                })
                .join('')}
            </div>`
          : `<p class="subtext">Nenhum projeto ativo.</p>
             <button class="button secondary side-cta" data-proj="new">${icon('plus')}Novo projeto</button>`
      }
    </section>
  `;
}

// ---------- Adicionar rápido (botão "+") ----------

function openQuickAdd() {
  // Opções conforme os módulos ligados. Só sobrou "Tarefa"? Abre direto.
  const options = [
    ['task', 'accent', 'check', 'Tarefa', 'Algo da sua rotina', true],
    ['item', 'info', 'folder', 'Item de projeto', 'Um passo com data', moduleOn('projects')],
    ['practice', 'warn', 'music', 'Prática', 'Registrar estudo no estúdio', moduleOn('studio')],
    ['project', 'xp', 'plus', 'Projeto', 'Música, programação, estudo…', moduleOn('projects')]
  ].filter((option) => option[5]);

  if (options.length === 1) {
    openEditor('task', null, currentPeriod());
    return;
  }

  openForm({
    eyebrow: 'ADICIONAR',
    title: 'O que você quer adicionar?',
    hideSubmit: true,
    body: `
      <div class="quick-grid">
        ${options
          .map(
            ([key, tone, iconName, title, hint]) => `
            <button type="button" class="quick-option" data-quick="${key}">
              <span class="quick-icon tone-${tone}">${icon(iconName)}</span>
              <strong>${title}</strong><span>${hint}</span>
            </button>
          `
          )
          .join('')}
      </div>
    `,
    onOpen(form) {
      form.querySelector('.quick-grid').addEventListener('click', (event) => {
        const option = event.target.closest('[data-quick]');
        if (!option) return;

        $('#editor').close();

        switch (option.dataset.quick) {
          case 'task':
            openEditor('task', null, currentPeriod());
            break;
          case 'item':
            openQuickItemForm();
            break;
          case 'project':
            openProjectForm();
            break;
          case 'practice': {
            if (!state.studio.enabled) {
              openStudioSettings();
              break;
            }
            const entry = studioEntry(today());
            if (entry && !entry.done) {
              openPracticeForm(today(), entry.instrument, true);
            } else {
              openPracticeForm(today(), studioWeek(today()).instrument || instrumentIds()[0], false);
            }
            break;
          }
        }
      });
    }
  });
}

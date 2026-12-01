'use strict';

// ===================================================================
// Tela "Progresso": XP, estatísticas e recompensas.
// (O id interno da página continua "recompensas" para não quebrar nada.)
// ===================================================================

// Maior sequência de dias seguidos com pelo menos uma conclusão.
function bestStreak() {
  const days = [...new Set(state.completions.map((completion) => completion.date))].sort();
  let best = 0;
  let current = 0;
  let previous = null;

  days.forEach((key) => {
    current = previous && dateKey(addDays(parseKey(previous), 1)) === key ? current + 1 : 1;
    best = Math.max(best, current);
    previous = key;
  });

  return best;
}

function progressStats() {
  let tasks = 0;
  let lessons = 0;
  let items = 0;

  state.completions.forEach((completion) => {
    if (completion.taskId === STUDIO_ID) lessons++;
    else if (completion.taskId.startsWith('p:')) items++;
    else tasks++;
  });

  return {
    tasks,
    lessons,
    items,
    studioMinutes: state.studio.logs.reduce((sum, log) => sum + log.minutes, 0),
    projectMinutes: state.projects.reduce(
      (sum, project) => sum + project.sessions.reduce((total, session) => total + session.minutes, 0),
      0
    )
  };
}

function rewards() {
  const xp = balance();
  const earned = state.completions.length * XP_PER_TASK;
  const nextPercentage = Math.min(100, Math.round((xp / XP_PER_REWARD) * 100));
  const stats = progressStats();
  const current = streak();
  const best = bestStreak();

  const tile = (tone, iconName, label, value, hint = '') => `
    <div class="stat tone-${tone}">
      <span class="stat-icon">${icon(iconName)}</span>
      <span class="stat-label">${label}</span>
      <strong>${value}</strong>
      ${hint ? `<span class="stat-hint">${hint}</span>` : ''}
    </div>
  `;

  return (
    heading('', 'Progresso', 'Seu XP, suas conquistas e suas recompensas.') +
    `
    <section class="xp-hero">
      <div class="xp-main">
        <p class="stat-label">XP disponível</p>
        <strong>${xp.toLocaleString('pt-BR')} <small>XP</small></strong>
        <p class="xp-sub">${earned.toLocaleString('pt-BR')} XP ganhos no total · ${plural(state.redemptions.length, 'resgate', 'resgates')}</p>
      </div>
      <div class="xp-next">
        <p class="stat-label">Próxima recompensa</p>
        <div class="progress xp-bar" role="progressbar" aria-label="Progresso até a próxima recompensa" aria-valuenow="${nextPercentage}" aria-valuemin="0" aria-valuemax="100">
          <span style="width:${nextPercentage}%"></span>
        </div>
        <p class="xp-sub">${
          xp >= XP_PER_REWARD
            ? 'Você já pode resgatar uma recompensa!'
            : `Faltam ${(XP_PER_REWARD - xp).toLocaleString('pt-BR')} XP`
        }</p>
      </div>
    </section>

    <section class="progress-stats" aria-label="Estatísticas" style="--cards:${2 + moduleOn('studio') + moduleOn('projects')}">
      ${tile('warn', 'flame', 'Sequência atual', plural(current, 'dia', 'dias'), `Recorde: ${plural(best, 'dia', 'dias')}`)}
      ${tile('accent', 'check', 'Tarefas concluídas', stats.tasks.toLocaleString('pt-BR'))}
      ${moduleOn('studio') ? tile('inst', 'music', 'Aulas no estúdio', stats.lessons.toLocaleString('pt-BR'), `${formatDuration(stats.studioMinutes)} de prática`) : ''}
      ${moduleOn('projects') ? tile('info', 'folder', 'Itens de projeto', stats.items.toLocaleString('pt-BR'), `${formatDuration(stats.projectMinutes)} registradas`) : ''}
    </section>

    <div class="section-row">
      <h2>Recompensas</h2>
      <button class="button primary" data-action="new-reward">${icon('plus')}Nova recompensa</button>
    </div>

    <div class="rewards-grid">
      ${
        state.rewards
          .map(
            (reward) => `
            <article class="reward-card ${xp >= XP_PER_REWARD ? 'ready' : ''}">
              <button class="icon-button" data-edit-reward="${esc(reward.id)}" aria-label="Editar ${esc(reward.name)}">
                ${icon('edit')}
              </button>
              <div class="gift-art">${icon('gift')}</div>
              <h3>${esc(reward.name)}</h3>
              ${reward.description ? `<p class="reward-description">${esc(reward.description)}</p>` : ''}
              <div class="reward-cost">1.000 XP</div>
              <button
                class="button ${xp >= XP_PER_REWARD ? 'primary' : 'secondary'}"
                data-redeem="${esc(reward.id)}"
                ${xp < XP_PER_REWARD ? 'disabled' : ''}
              >
                ${xp >= XP_PER_REWARD ? 'Resgatar' : `Faltam ${(XP_PER_REWARD - xp).toLocaleString('pt-BR')} XP`}
              </button>
            </article>
          `
          )
          .join('') ||
        '<div class="panel empty">Crie sua primeira recompensa: algo que você quer conquistar com o seu XP.</div>'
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
                    <p class="subtext">${fmtDate(new Date(redemption.date), { dateStyle: 'short' })}</p>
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

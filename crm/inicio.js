'use strict';
/* =========================================================
   Início redesenhado: saudação + anel da meta do mês,
   cartão "Hoje" (tarefas · agenda · dinheiro), KPIs com
   mini-barras dos últimos 6 meses e os blocos de sempre.
   Tudo estático (sem animação contínua): leve no celular.
   ========================================================= */
ICONS.target = '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>';
ICONS.sunrise = '<path d="M12 3v4M5.6 7.6l1.4 1.4M18.4 7.6 17 9M3 15h2M19 15h2M7 15a5 5 0 0 1 10 0M3 19h18"/>';
const brlI = (n) => (Number(n) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const isoMonth = (offset) => { const d = new Date(); d.setDate(15); d.setMonth(d.getMonth() + offset); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
const paidMonth = (f) => (f.paidAt || f.due || '').slice(0, 7);
/** Recebido no mês (receitas marcadas como pagas, pela data do recebimento). */
function receivedIn(month) {
    return db.finance.filter(f => f.kind !== 'out' && String(f.paid) === '1' && paidMonth(f) === month).reduce((a, f) => a + (Number(f.value) || 0), 0);
}
function goalInfo() {
    const goal = Number(db.settings.goalMonth) || 0, month = today().slice(0, 7), got = receivedIn(month);
    const d = new Date(), last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(), left = Math.max(1, last - d.getDate() + 1);
    const missing = Math.max(0, goal - got);
    return { goal, got, pct: goal ? Math.min(100, Math.round(got / goal * 100)) : 0, missing, perDay: missing / left, left,
        expected: db.finance.filter(f => f.kind !== 'out' && String(f.paid) !== '1' && (f.due || '').startsWith(month)).reduce((a, f) => a + (Number(f.value) || 0), 0) };
}
function goalCard() {
    const g = goalInfo();
    if (!g.goal)
        return `<button class="goal-card goal-empty" data-act="goal-edit">${ic('target', 22)}<b>Definir meta do mês</b><small>Quanto você quer faturar? O Início mostra o progresso.</small></button>`;
    const R = 46, C = 2 * Math.PI * R, done = g.pct >= 100;
    return `<button class="goal-card ${done ? 'goal-done' : ''}" data-act="goal-edit" title="Alterar meta">
    <svg class="goal-ring" viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="60" cy="60" r="${R}" class="gr-bg"/>
      <circle cx="60" cy="60" r="${R}" class="gr-fg" stroke-dasharray="${(C * g.pct / 100).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 60 60)"/>
    </svg>
    <div class="goal-pct"><b>${g.pct}%</b><span>da meta</span></div>
    <div class="goal-txt">
      <small>Meta de ${new Date().toLocaleDateString('pt-BR', { month: 'long' })}</small>
      <b>${brlI(g.got)} <span>de ${brlI(g.goal)}</span></b>
      <span class="goal-line">${done ? `${ic('award', 13)} Meta batida! Parabéns.` : `Faltam <b>${brlI(g.missing)}</b>`}</span>
      ${!done ? `<span class="goal-line">${brlI(g.perDay)} por dia nos ${g.left} dias que restam</span>` : ''}
      ${!done && g.expected ? `<span class="goal-line faint">${brlI(g.expected)} ainda a receber neste mês</span>` : ''}
    </div></button>`;
}
/** Cartão "Hoje": o que fazer, onde estar e o que cobrar. */
function todayCard() {
    const t0 = today();
    const tasks = db.tasks.filter(t => !t.done && t.due && t.due <= t0).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 5);
    const evs = db.events.filter(e => e.date === t0).sort((a, b) => (a.time || '99').localeCompare(b.time || '99')).slice(0, 5);
    const money = db.finance.filter(f => f.kind !== 'out' && String(f.paid) !== '1' && f.due && f.due <= t0).sort((a, b) => a.due.localeCompare(b.due));
    const pay = db.finance.filter(f => f.kind === 'out' && String(f.paid) !== '1' && f.due && f.due <= t0);
    const col = (icon, title, n, body, view) => `<div class="today-col">
    <div class="today-h">${ic(icon, 15)}<b>${title}</b>${n ? `<span class="today-n">${n}</span>` : ''}<button class="link" data-act="nav" data-view="${view}">${ic('arrowRight', 13)}</button></div>${body}</div>`;
    const evHtml = evs.map(e => `<div class="today-ev c-${(typeof EVENT_TYPES !== 'undefined' && EVENT_TYPES[e.type]) || 'gray'}" data-act="edit" data-type="events" data-id="${e.id}">
      <time>${esc(e.time || 'dia')}</time><div><b>${esc(e.title)}</b><small>${esc([e.type, cname(e.clientId)].filter(Boolean).join(' · '))}</small></div></div>`).join('');
    const moneyHtml = money.slice(0, 4).map(f => `<div class="today-money" data-act="edit" data-type="finance" data-id="${f.id}">
      <div><b>${esc(f.desc)}</b><small class="${f.due < t0 ? 'late' : ''}">${f.due < t0 ? 'atrasado desde ' + fmtDate(f.due) : 'vence hoje'}${f.clientId ? ' · ' + esc(cname(f.clientId)) : ''}</small></div>
      <span>${brlI(f.value)}</span>${typeof pixable === 'function' && pixable(f.id) ? `<button class="icon-btn pix-btn" data-act="pix-fin" data-id="${f.id}" title="Cobrar via PIX">${ic('pix', 15)}</button>` : ''}</div>`).join('');
    const quiet = (icon, txt) => `<div class="today-quiet">${ic(icon, 18)}<span>${txt}</span></div>`;
    return `<section class="block today-card">
    ${col('tasks', 'Tarefas', tasks.length, tasks.length ? tasks.map(taskRow).join('') : quiet('checkCircle', 'Nada pendente para hoje.'), 'tasks')}
    ${col('calendar', 'Agenda de hoje', evs.length, evs.length ? evHtml : quiet('sunrise', 'Dia livre de compromissos.') + `<button class="btn sm ghost today-add" data-act="new" data-type="events">${ic('plus', 13)}<span>Agendar</span></button>`, 'agenda')}
    ${col('dollar', 'Cobrar', money.length, (money.length ? moneyHtml + (money.length > 4 ? `<div class="faint today-more">+ ${money.length - 4} outros</div>` : '') : quiet('checkCircle', 'Nenhuma cobrança pendente.'))
        + (pay.length ? `<div class="today-pay">${ic('alert', 13)} ${pay.length} conta${pay.length > 1 ? 's' : ''} a pagar · ${brlI(pay.reduce((a, f) => a + (Number(f.value) || 0), 0))}</div>` : ''), 'finance')}
  </section>`;
}
/** KPI com mini-barras (6 meses). */
function sparkKpi(color, icon, label, val, sub, serie) {
    const max = Math.max(1, ...serie);
    return `<div class="kpi kpi-spark c-${color}"><div class="kpi-top"><span class="kpi-ico">${ic(icon, 15)}</span>${label}</div>
    <div class="kpi-row"><div><div class="kpi-val">${val}</div><div class="kpi-sub">${sub}</div></div>
    <div class="spark" aria-hidden="true">${serie.map((v, i) => `<i style="height:${Math.max(6, v / max * 100).toFixed(0)}%" class="${i === serie.length - 1 ? 'now' : ''}"></i>`).join('')}</div></div></div>`;
}
const _oldDashboard = VIEWS.dashboard;
VIEWS.dashboard = () => {
    try {
        const months = [-5, -4, -3, -2, -1, 0].map(isoMonth);
        const open = db.deals.filter(d => !['ganho', 'perdido'].includes(d.stage));
        const won = db.deals.filter(d => d.stage === 'ganho'), lost = db.deals.filter(d => d.stage === 'perdido');
        const conv = won.length + lost.length ? Math.round(won.length / (won.length + lost.length) * 100) : 0;
        const weighted = sum(open, d => d.value * (d.prob || 0) / 100);
        const rel = typeof calcRelatorio === 'function' ? calcRelatorio() : null;
        const mrr = rel ? rel.mrr : sum(db.proposals.filter(p => p.status === 'Aceita'), p => proposalTotal(p).monthly);
        const recSerie = months.map(receivedIn);
        const newDeals = months.map(m => sum(db.deals.filter(d => (d.createdAt || '').startsWith(m)), 'value'));
        const recurSerie = months.map(m => sum(db.finance.filter(f => f.kind !== 'out' && String(f.recurring) === '1' && (f.due || '').startsWith(m)), 'value'));
        const wonSerie = months.map(m => won.filter(d => (d.wonAt || '').startsWith(m)).length);
        const h = new Date().getHours(), hello = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
        const dateStr = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
        const funnel = STAGES.filter(s => s.id !== 'perdido').map(s => { const ds = db.deals.filter(d => d.stage === s.id); return { s, n: ds.length, v: sum(ds, 'value') }; });
        const maxV = Math.max(1, ...funnel.map(f => f.v));
        const projs = db.projects.filter(p => p.status !== 'Entregue').sort((a, b) => (a.deadline || '9').localeCompare(b.deadline || '9')).slice(0, 4);
        const stageOf = (p) => (typeof projectStage === 'function' ? projectStage(p) : '');
        return `<div class="page dash2">
      <section class="hero">
        <div class="hero-l">
          <div class="hero-date">${ic('sunrise', 14)}${dateStr[0].toUpperCase() + dateStr.slice(1)}</div>
          <h1 class="page-title">${hello}${firstName() ? ', ' + esc(firstName()) : ''}</h1>
          <p class="page-sub">${db.settings.company ? esc(db.settings.company) + ' · ' : ''}${open.length} negócio${open.length === 1 ? '' : 's'} em andamento · ${brlI(sum(open, 'value'))} no pipeline</p>
          <div class="hero-actions">
            ${btnI('file', 'Nova proposta', 'data-act="proposal-new"', 'primary')}
            ${btnI('pipeline', 'Novo lead', 'data-act="new" data-type="deals"')}
            ${btnI('calendar', 'Agendar', 'data-act="new" data-type="events"')}
          </div>
        </div>
        ${goalCard()}
      </section>
      ${typeof insights === 'function' ? insights() : ''}
      ${todayCard()}
      <div class="kpis">
        ${sparkKpi('green', 'dollar', 'Recebido no mês', brlI(recSerie[5]), `${brlI(recSerie.reduce((a, b) => a + b, 0))} em 6 meses`, recSerie)}
        ${sparkKpi('blue', 'briefcase', 'Pipeline aberto', brlI(sum(open, 'value')), `${brlI(weighted)} ponderado`, newDeals)}
        ${sparkKpi('purple', 'repeat', 'Recorrência (MRR)', brlI(mrr), `${brlI(mrr * 12)} por ano`, recurSerie)}
        ${sparkKpi('orange', 'trend', 'Conversão', conv + '%', `${won.length} ganhos · ${lost.length} perdidos`, wonSerie)}
      </div>
      ${typeof dashCharts === 'function' ? dashCharts() : ''}
      <div class="grid-2">
        <section class="block">
          <div class="block-h"><h3>Funil de vendas</h3><button class="link" data-act="nav" data-view="pipeline">Abrir ${ic('arrowRight', 13)}</button></div>
          ${funnel.map(f => `<div class="fun-row c-${f.s.color}"><div class="fun-name"><i class="dot"></i>${f.s.name}</div>
            <div class="fun-bar"><i style="width:${Math.max(8, f.v / maxV * 100)}%">${f.n}</i></div><div class="fun-val">${brlI(f.v)}</div></div>`).join('')}
        </section>
        <section class="block">
          <div class="block-h"><h3>Projetos em andamento</h3><button class="link" data-act="nav" data-view="projects">Ver ${ic('arrowRight', 13)}</button></div>
          ${projs.length ? projs.map(p => {
            const s = pstatus(p.status), st = stageOf(p);
            return `<div class="mini-proj c-${s.color}" data-act="edit" data-type="projects" data-id="${p.id}">
            <div class="row"><span><b>${esc(p.name)}</b> <span class="faint">· ${esc(cname(p.clientId))}</span></span>${tag(st || s.name, s.color)}</div>
            <div class="bar"><i style="width:${p.progress || 0}%"></i></div>
            <div class="row faint" style="margin:6px 0 0"><span>${p.progress || 0}%</span><span>Entrega ${fmtDate(p.deadline)}</span></div></div>`;
        }).join('') : empty('layers', 'Nenhum projeto ativo.')}
        </section>
        ${DASH.map(fn => fn()).join('')}
        <section class="block">
          <div class="block-h"><h3>Atividade recente</h3></div>
          ${db.activities.slice(0, 7).map(a => `<div class="act"><span class="ai">${ic(ICONS[a.icon] ? a.icon : 'activity', 13)}</span><span>${esc(a.text)}</span><time>${ago(a.at)}</time></div>`).join('') || empty('activity', 'Sem atividade.')}
        </section>
      </div></div>`;
    }
    catch (e) {
        console.error('[início]', e);
        return _oldDashboard(); // nunca deixa o Início em branco
    }
};
/* ---------- meta do mês ---------- */
ACTIONS['goal-edit'] = () => {
    const g = goalInfo();
    modal(`<form data-form="goal">${modalHead('target', 'Meta do mês')}
    <div class="form-grid">
      <label class="field full"><span>Quanto você quer receber por mês? (R$)</span><input name="goal" type="number" min="0" step="100" inputmode="decimal" value="${g.goal || ''}" placeholder="Ex.: 15000"></label>
      <p class="faint full" style="margin:0;font-size:13px">Conta o que entrou de verdade: receitas marcadas como recebidas no Financeiro. ${g.got ? `Neste mês: ${brlI(g.got)}.` : ''}</p>
    </div>
    <div class="modal-foot">${g.goal ? btnI('trash', 'Tirar meta', 'type="button" data-act="goal-clear"', 'ghost') : ''}<span class="sp"></span>
      <button type="button" class="btn" data-act="close">Cancelar</button><button class="btn primary">Salvar meta</button></div></form>`, 'small');
    setTimeout(() => $('.modal input[name=goal]')?.focus(), 30);
};
ACTIONS['goal-clear'] = () => { delete db.settings.goalMonth; save(); closeModal(); render(); };
FORMS.goal = f => {
    const v = Math.max(0, Number(f.elements.goal.value) || 0);
    if (v)
        db.settings.goalMonth = v;
    else
        delete db.settings.goalMonth;
    save();
    closeModal();
    render();
    toast(v ? `Meta de ${brlI(v)} por mês` : 'Meta removida');
};
const _vSetGoal = VIEWS.settings;
VIEWS.settings = () => _vSetGoal().replace('<div class="set-row"><div><h4>Modo escuro</h4>', `<div class="set-row"><div><h4>Meta do mês</h4><p>Aparece no Início com o progresso do que já foi recebido.</p></div>${btnI('target', db.settings.goalMonth ? brlI(db.settings.goalMonth) : 'Definir meta', 'data-act="goal-edit"')}</div>
   <div class="set-row"><div><h4>Modo escuro</h4>`);

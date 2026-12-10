'use strict';
/* =========================================================
   Projetos: etapas (checklist com prazo), controle de horas
   (cronômetro que sobrevive a fechar o app) e lucro real:
   valor − horas × custo/hora − despesas lançadas no projeto.
   Clicar num projeto abre este detalhe; "Editar dados" abre
   o formulário de sempre.
   ========================================================= */
ICONS.timer = '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>';
ICONS.stop = '<rect x="6" y="6" width="12" height="12" rx="2"/>';
const STAGE_TPL = {
    site: ['Briefing', 'Layout', 'Desenvolvimento', 'Conteúdo', 'Revisão do cliente', 'Publicação'],
    soft: ['Levantamento', 'Protótipo', 'Desenvolvimento', 'Testes', 'Homologação', 'Implantação'],
    auto: ['Levantamento', 'Integração', 'Testes', 'Implantação'],
    outro: ['Planejamento', 'Execução', 'Revisão', 'Entrega'],
};
function stageTemplate(type) {
    const t = String(type || '').toLowerCase();
    if (/site|landing|e-?commerce/.test(t))
        return STAGE_TPL.site;
    if (/software|sistema|app/.test(t))
        return STAGE_TPL.soft;
    if (/automa/.test(t))
        return STAGE_TPL.auto;
    return STAGE_TPL.outro;
}
/** Cria as etapas a partir de nomes, espalhando os prazos até a entrega. */
function makeStages(names, deadline, days) {
    const end = deadline ? new Date(deadline + 'T12:00:00') : null, start = new Date();
    const total = days && days.length ? days.reduce((a, b) => a + (b || 0), 0) : 0;
    let acc = 0;
    return names.map((name, i) => {
        let due;
        if (total) {
            acc += days[i] || 0;
            const d = new Date(start);
            d.setDate(d.getDate() + acc);
            due = iso(d);
        }
        else if (end) {
            const d = new Date(start.getTime() + (end.getTime() - start.getTime()) * (i + 1) / names.length);
            due = iso(d);
        }
        return { id: uid(), name, done: false, due };
    });
}
function ensureStages(p) {
    if (!p.stages) {
        p.stages = makeStages(stageTemplate(p.type), p.deadline);
        p.hours = p.hours || [];
        save();
    }
}
/** Nome da etapa atual (a primeira não concluída). */
function projectStage(p) {
    if (!p.stages || !p.stages.length)
        return '';
    const next = p.stages.find(s => !s.done);
    return next ? next.name : 'Etapas concluídas';
}
const projMinutes = (p) => (p.hours || []).reduce((a, h) => a + (Number(h.min) || 0), 0) + (p.timerStart ? Math.max(0, Math.round((Date.now() - p.timerStart) / 60000)) : 0);
const fmtHM = (min) => { const h = Math.floor(min / 60), m = Math.round(min % 60); return h ? `${h}h${m ? String(m).padStart(2, '0') : ''}` : `${m}min`; };
function projResult(p) {
    const min = projMinutes(p), cost = Number(db.settings.hourCost) || 0;
    const expenses = db.finance.filter(f => f.kind === 'out' && f.projectId === p.id).reduce((a, f) => a + (Number(f.value) || 0), 0);
    const value = Number(p.value) || 0, labor = min / 60 * cost, profit = value - labor - expenses;
    return { min, cost, labor, expenses, value, profit, margin: value ? Math.round(profit / value * 100) : 0, perHour: min ? value / (min / 60) : 0 };
}
function syncProgress(p) {
    if (!p.stages || !p.stages.length)
        return;
    p.progress = Math.round(p.stages.filter(s => s.done).length / p.stages.length * 100);
}
/* ---------- detalhe do projeto ---------- */
const KPJ = { raw: false, tab: 'etapas', tick: 0 };
function openProject(id) {
    const p = db.projects.find(x => x.id === id);
    if (!p)
        return;
    ensureStages(p);
    const s = pstatus(p.status), r = projResult(p), done = p.stages.filter(x => x.done).length, t0 = today();
    const late = p.status !== 'Entregue' && p.deadline && p.deadline < t0;
    const tabBtn = (k, l, n) => `<button class="${KPJ.tab === k ? 'on' : ''}" data-act="proj-tab" data-v="${k}" data-id="${id}">${l}${n ? ` <span class="faint">${n}</span>` : ''}</button>`;
    let body = '';
    if (KPJ.tab === 'etapas') {
        body = `<div class="pj-stages">${p.stages.map((st, i) => `<div class="pj-stage ${st.done ? 'done' : ''} ${!st.done && st.due && st.due < t0 ? 'late' : ''}">
        <button class="check ${st.done ? 'on' : ''}" data-act="proj-stage" data-id="${id}" data-s="${st.id}" aria-label="Concluir etapa"></button>
        <span class="pj-n">${i + 1}</span><span class="pj-name">${esc(st.name)}</span>
        <input type="date" class="pj-due" data-pjdue="${st.id}" data-id="${id}" value="${esc(st.due || '')}" aria-label="Prazo da etapa">
        <button class="icon-btn" data-act="proj-stage-del" data-id="${id}" data-s="${st.id}" aria-label="Excluir etapa">${ic('x', 14)}</button></div>`).join('')}</div>
      <form class="pj-add" data-form="proj-stage" data-id="${id}"><input name="name" placeholder="Nova etapa (ex.: Treinamento)" required><button class="btn sm">${ic('plus', 14)}<span>Adicionar</span></button></form>`;
    }
    else if (KPJ.tab === 'horas') {
        const running = !!p.timerStart;
        body = `<div class="pj-timer ${running ? 'on' : ''}">
        <div><small>${running ? 'Cronômetro rodando desde ' + new Date(p.timerStart).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : 'Cronômetro parado'}</small>
        <b id="pjClock" data-start="${p.timerStart || ''}">${running ? fmtClock(Date.now() - p.timerStart) : '0:00:00'}</b></div>
        ${running ? btnI('stop', 'Parar e lançar', `data-act="proj-timer" data-id="${id}"`, 'primary') : btnI('play', 'Iniciar', `data-act="proj-timer" data-id="${id}"`, 'primary')}
      </div>
      <form class="pj-hours-add" data-form="proj-hours" data-id="${id}">
        <input name="date" type="date" value="${t0}" aria-label="Data"><input name="time" placeholder="1:30" inputmode="numeric" aria-label="Tempo (h:mm)" required>
        <input name="note" placeholder="O que foi feito?"><button class="btn sm">${ic('plus', 14)}<span>Lançar</span></button></form>
      <div class="pj-hours">${(p.hours || []).slice().sort((a, b) => b.date.localeCompare(a.date)).map(h => `<div class="pj-h"><span>${fmtDate(h.date)}</span><b>${fmtHM(h.min)}</b><span class="grow faint">${esc(h.note || '')}</span>
        <button class="icon-btn" data-act="proj-hour-del" data-id="${id}" data-h="${h.id}" aria-label="Excluir">${ic('x', 13)}</button></div>`).join('') || '<div class="faint pj-none">Nenhuma hora lançada ainda.</div>'}</div>`;
    }
    else {
        body = `<div class="pj-result">
        <div class="pj-r"><span>Valor do projeto</span><b>${brlI(r.value)}</b></div>
        <div class="pj-r"><span>Horas trabalhadas</span><b>${fmtHM(r.min)}</b></div>
        <div class="pj-r neg"><span>Custo das horas ${r.cost ? `(${brlI(r.cost)}/h)` : ''}</span><b>− ${brlI(r.labor)}</b></div>
        <div class="pj-r neg"><span>Despesas do projeto</span><b>− ${brlI(r.expenses)}</b></div>
        <div class="pj-r big ${r.profit < 0 ? 'bad' : 'good'}"><span>Lucro real</span><b>${brlI(r.profit)} <small>${r.margin}%</small></b></div>
        ${r.min ? `<div class="pj-r"><span>Você recebe por hora</span><b>${brlI(r.perHour)}</b></div>` : ''}
      </div>
      <form class="pj-cost" data-form="hour-cost"><label class="field"><span>Seu custo por hora (R$)</span><input name="cost" type="number" min="0" step="any" value="${r.cost || ''}" placeholder="Ex.: 60"></label><button class="btn sm">Salvar</button></form>
      <p class="faint pj-tip">Despesas entram aqui quando você escolhe este projeto no lançamento de despesa do Financeiro.</p>
      ${btnI('plus', 'Lançar despesa do projeto', `data-act="proj-expense" data-id="${id}"`, 'sm')}`;
    }
    modal(`<div class="modal-head"><span class="mh-ico">${ic('layers', 16)}</span><div class="modal-title">${esc(p.name)}</div>
      ${btnI('edit', 'Editar dados', `data-act="proj-raw" data-id="${id}"`, 'sm')}${closeBtn}</div>
    <div class="pj-top">
      <div class="pj-meta">${tag(s.name, s.color)}<span>${esc(cname(p.clientId) || 'Sem cliente')}</span>${p.type ? `<span class="faint">· ${esc(p.type)}</span>` : ''}</div>
      <div class="pj-stats">
        <div><small>Progresso</small><b>${p.progress || 0}%</b><span class="bar c-${s.color}"><i style="width:${p.progress || 0}%"></i></span></div>
        <div><small>Etapas</small><b>${done}/${p.stages.length}</b><span class="faint">${esc(projectStage(p))}</span></div>
        <div><small>Entrega</small><b class="${late ? 'late' : ''}">${p.deadline ? fmtDate(p.deadline) : '—'}</b><span class="faint">${late ? 'atrasado' : p.deadline ? Math.max(0, Math.round((+new Date(p.deadline) - +new Date(t0)) / 864e5)) + ' dias' : ''}</span></div>
        <div><small>Lucro</small><b class="${r.profit < 0 ? 'late' : ''}">${brlI(r.profit)}</b><span class="faint">${fmtHM(r.min)} trabalhadas</span></div>
      </div>
      <div class="seg pj-tabs">${tabBtn('etapas', 'Etapas', `${done}/${p.stages.length}`)}${tabBtn('horas', 'Horas', fmtHM(r.min))}${tabBtn('resultado', 'Resultado', '')}</div>
    </div>
    <div class="pj-body">${body}</div>`, 'wide pj-modal');
    clearInterval(KPJ.tick);
    if (p.timerStart && KPJ.tab === 'horas')
        KPJ.tick = setInterval(() => {
            const el = document.getElementById('pjClock');
            if (!el || !el.dataset.start) {
                clearInterval(KPJ.tick);
                return;
            }
            el.textContent = fmtClock(Date.now() - Number(el.dataset.start)); // só texto: leve
        }, 1000);
}
const fmtClock = (ms) => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
const projById = (a) => db.projects.find(x => x.id === a.dataset.id);
const reopen = (p) => { save(); render(); openProject(p.id); };
Object.assign(ACTIONS, {
    'proj-tab': (a) => { KPJ.tab = a.dataset.v; openProject(a.dataset.id); },
    'proj-raw': (a) => { clearInterval(KPJ.tick); KPJ.raw = true; try {
        openForm('projects', a.dataset.id);
    }
    finally {
        KPJ.raw = false;
    } },
    'proj-stage': (a) => {
        const p = projById(a);
        if (!p)
            return;
        const st = p.stages.find(x => x.id === a.dataset.s);
        if (!st)
            return;
        st.done = !st.done;
        st.doneAt = st.done ? Date.now() : undefined;
        syncProgress(p);
        if (st.done)
            log('checkCircle', `Etapa concluída: ${st.name} · ${p.name}`);
        if (p.stages.every(x => x.done) && p.status !== 'Entregue')
            toast('Todas as etapas concluídas — marque o projeto como Entregue');
        reopen(p);
    },
    'proj-stage-del': (a) => { const p = projById(a); if (!p)
        return; p.stages = p.stages.filter(x => x.id !== a.dataset.s); syncProgress(p); reopen(p); },
    'proj-timer': (a) => {
        const p = projById(a);
        if (!p)
            return;
        if (p.timerStart) {
            const min = Math.max(1, Math.round((Date.now() - p.timerStart) / 60000));
            (p.hours = p.hours || []).push({ id: uid(), date: iso(new Date(p.timerStart)), min, note: 'Cronômetro' });
            delete p.timerStart;
            toast(`${fmtHM(min)} lançadas em ${p.name}`);
        }
        else {
            p.timerStart = Date.now();
            toast('Cronômetro iniciado — pode fechar o app, ele continua contando');
        }
        KPJ.tab = 'horas';
        reopen(p);
    },
    'proj-hour-del': (a) => { const p = projById(a); if (!p)
        return; p.hours = (p.hours || []).filter(h => h.id !== a.dataset.h); reopen(p); },
    'proj-expense': (a) => { const p = projById(a); if (!p)
        return; clearInterval(KPJ.tick); openForm('finance', null, { kind: 'out', projectId: p.id, clientId: p.clientId || '', category: 'Ferramentas', desc: '' }); },
});
FORMS['proj-stage'] = (f) => {
    const p = db.projects.find(x => x.id === f.dataset.id), name = f.elements['name'].value.trim();
    if (!p || !name)
        return;
    p.stages.push({ id: uid(), name, done: false });
    syncProgress(p);
    reopen(p);
};
FORMS['proj-hours'] = (f) => {
    const p = db.projects.find(x => x.id === f.dataset.id);
    if (!p)
        return;
    const raw = String(f.elements['time'].value).trim().replace(',', '.');
    const min = /:/.test(raw) ? (Number(raw.split(':')[0]) || 0) * 60 + (Number(raw.split(':')[1]) || 0) : /h/i.test(raw) ? Math.round(parseFloat(raw) * 60) : Math.round(Number(raw) * 60);
    if (!min || min < 0) {
        toast('Tempo inválido — use 1:30 ou 1.5', 'warn');
        return;
    }
    (p.hours = p.hours || []).push({ id: uid(), date: f.elements['date'].value || today(), min, note: f.elements['note'].value.trim() });
    toast(`${fmtHM(min)} lançadas`);
    reopen(p);
};
FORMS['hour-cost'] = (f) => {
    db.settings.hourCost = Math.max(0, Number(f.elements['cost'].value) || 0);
    save();
    toast('Custo por hora salvo');
    if (state.projOpen)
        openProject(state.projOpen);
};
// prazo da etapa: grava ao mudar
document.addEventListener('change', e => {
    const t = e.target;
    if (!t.dataset || !t.dataset.pjdue)
        return;
    const p = db.projects.find(x => x.id === t.dataset.id), st = p && p.stages.find(x => x.id === t.dataset.pjdue);
    if (st) {
        st.due = t.value || undefined;
        save();
    }
});
// clicar no projeto abre o detalhe (o formulário fica no "Editar dados")
const _openFormProj = openForm;
openForm = function (type, id, defaults) {
    if (type === 'projects' && id && !KPJ.raw && db.projects.some(x => x.id === id)) {
        KPJ.tab = state.projOpen === id ? KPJ.tab : 'etapas';
        state.projOpen = id;
        return openProject(id);
    }
    return _openFormProj(type, id, defaults);
};
// despesas podem ser ligadas a um projeto
SCHEMAS.finance.fields.splice(SCHEMAS.finance.fields.findIndex(f => f.k === 'clientId') + 1, 0, { k: 'projectId', l: 'Projeto (para o lucro real)', t: 'project', full: 1 });
const _fieldProj = field;
field = function (f, v) {
    if (f.t !== 'project')
        return _fieldProj(f, v);
    return `<label class="field full"><span>${f.l}</span><select name="${f.k}">${optionList([['', '— Nenhum —'], ...db.projects.map(p => [p.id, p.name + (p.clientId ? ' · ' + cname(p.clientId) : '')])], v)}</select></label>`;
};
// cartões do quadro mostram etapa atual e horas
const _vProjects = VIEWS.projects;
VIEWS.projects = () => _vProjects().replace(/(data-type="projects" data-id="([^"]+)"><div class="card-title">[\s\S]*?<\/div><div class="card-sub">[\s\S]*?<\/div>)/g, (m, all, id) => {
    const p = db.projects.find(x => x.id === id);
    if (!p || !p.stages)
        return all;
    const min = projMinutes(p);
    return all + `<div class="pj-card-meta">${ic('checkCircle', 12)}<span>${esc(projectStage(p))}</span>${min ? `<span class="faint">· ${fmtHM(min)}</span>` : ''}${p.timerStart ? `<span class="pj-live">${ic('timer', 12)}</span>` : ''}</div>`;
});

'use strict';
/* =========================================================
   Ficha 360° do cliente: resumo financeiro, próximo passo e
   uma linha do tempo única (conversas, propostas, negócios,
   projetos e etapas, recebimentos, contrato, compromissos).
   Entra no topo da ficha que já existe (openClient).
   ========================================================= */
const brlC3 = (n) => (Number(n) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const dayTs = (d) => (d ? Date.parse(d + 'T12:00:00') : 0);
const TL_FILTERS = [['tudo', 'Tudo'], ['conversa', 'Conversas'], ['venda', 'Vendas'], ['projeto', 'Projetos'], ['dinheiro', 'Financeiro'], ['agenda', 'Agenda']];
function clientTimeline(id) {
    const c = client(id);
    if (!c)
        return [];
    const out = [];
    const add = (e) => { if (e.at && !isNaN(e.at))
        out.push(e); };
    add({ at: c.at || dayTs(c.createdAt), kind: 'venda', icon: 'user', color: 'gray', title: 'Contato cadastrado', text: [c.source, c.segment].filter(Boolean).join(' · ') });
    for (const n of db.notes.filter(x => x.clientId === id)) {
        const [l, i, col] = (typeof NOTE_KINDS !== 'undefined' && NOTE_KINDS[n.kind]) || ['Nota', 'note', 'gray'];
        add({ at: n.at, kind: 'conversa', icon: i, color: col, title: l, text: n.text });
    }
    for (const d of db.deals.filter(x => x.clientId === id)) {
        add({ at: dayTs(d.createdAt), kind: 'venda', icon: 'pipeline', color: 'blue', title: 'Negócio aberto: ' + d.title, val: brlC3(d.value), act: `data-act="edit" data-type="deals" data-id="${d.id}"` });
        if (d.stage === 'ganho' && d.wonAt)
            add({ at: dayTs(d.wonAt) + 1, kind: 'venda', icon: 'award', color: 'green', title: 'Negócio ganho: ' + d.title, val: brlC3(d.value), act: `data-act="edit" data-type="deals" data-id="${d.id}"` });
    }
    for (const p of db.proposals.filter(x => x.clientId === id)) {
        const t = proposalTotal(p);
        add({ at: dayTs(p.createdAt), kind: 'venda', icon: 'file', color: PROPOSAL_STATUS[p.status] || 'gray', title: `Proposta ${pnum(p)} · ${p.status}`, text: p.title, val: brlC3(t.total) + (t.monthly ? ` + ${brlC3(t.monthly)}/mês` : ''), act: `data-act="doc" data-id="${p.id}"` });
    }
    for (const d of db.docs.filter(x => x.contractFor && x.clientId === id))
        add({ at: d.createdAt || 0, kind: 'venda', icon: 'contract', color: 'purple', title: 'Contrato gerado', text: d.title, act: `data-act="contract-open" data-id="${d.contractFor}"` });
    for (const p of db.projects.filter(x => x.clientId === id)) {
        add({ at: dayTs(p.createdAt), kind: 'projeto', icon: 'layers', color: 'pink', title: 'Projeto iniciado: ' + p.name, text: p.deadline ? 'Entrega prevista ' + fmtDate(p.deadline, true) : '', act: `data-act="edit" data-type="projects" data-id="${p.id}"` });
        for (const s of (p.stages || []).filter(x => x.done && x.doneAt))
            add({ at: s.doneAt, kind: 'projeto', icon: 'checkCircle', color: 'green', title: 'Etapa concluída: ' + s.name, text: p.name, act: `data-act="edit" data-type="projects" data-id="${p.id}"` });
    }
    for (const f of db.finance.filter(x => x.clientId === id && x.kind !== 'out')) {
        if (String(f.paid) === '1')
            add({ at: dayTs(f.paidAt || f.due) + 2, kind: 'dinheiro', icon: 'dollar', color: 'green', title: 'Recebido', text: f.desc, val: brlC3(f.value), act: `data-act="edit" data-type="finance" data-id="${f.id}"` });
        else if (f.due && f.due < today())
            add({ at: dayTs(f.due), kind: 'dinheiro', icon: 'alert', color: 'red', title: 'Venceu sem pagamento', text: f.desc, val: brlC3(f.value), act: `data-act="edit" data-type="finance" data-id="${f.id}"` });
    }
    for (const e of db.events.filter(x => x.clientId === id && x.date <= today()))
        add({ at: Date.parse(e.date + 'T' + (e.time || '12:00') + ':00'), kind: 'agenda', icon: 'calendar', color: (typeof EVENT_TYPES !== 'undefined' && EVENT_TYPES[e.type]) || 'gray', title: e.type || 'Compromisso', text: e.title, act: `data-act="edit" data-type="events" data-id="${e.id}"` });
    for (const t of db.tasks.filter(x => x.clientId === id && x.done && x.doneAt))
        add({ at: t.doneAt, kind: 'conversa', icon: 'tasks', color: 'yellow', title: 'Tarefa concluída', text: t.title, act: `data-act="edit" data-type="tasks" data-id="${t.id}"` });
    return out.sort((a, b) => b.at - a.at);
}
function clientMoney(id) {
    const fin = db.finance.filter(f => f.clientId === id && f.kind !== 'out'), t0 = today();
    const paid = fin.filter(f => String(f.paid) === '1').reduce((a, f) => a + (Number(f.value) || 0), 0);
    const open = fin.filter(f => String(f.paid) !== '1');
    const late = open.filter(f => f.due && f.due < t0).reduce((a, f) => a + (Number(f.value) || 0), 0);
    const toCome = open.filter(f => !f.due || f.due >= t0).reduce((a, f) => a + (Number(f.value) || 0), 0);
    const series = new Map();
    for (const f of fin.filter(x => String(x.recurring) === '1')) {
        const k = typeof seriesKey === 'function' ? seriesKey(f) : f.desc;
        const cur = series.get(k);
        if (!cur || (f.due || '') > (cur.due || ''))
            series.set(k, f);
    }
    const mrr = [...series.values()].reduce((a, f) => a + (Number(f.value) || 0), 0);
    return { paid, late, toCome, mrr };
}
function c360Header(id) {
    const c = client(id);
    if (!c)
        return '';
    const m = clientMoney(id), projs = db.projects.filter(p => p.clientId === id && p.status !== 'Entregue').length;
    const lastNote = Math.max(0, c.lastTouch || 0, ...db.notes.filter(n => n.clientId === id).map(n => n.at || 0));
    const t0 = today();
    const nextTask = db.tasks.filter(t => t.clientId === id && !t.done && t.due).sort((a, b) => a.due.localeCompare(b.due))[0];
    const nextEv = db.events.filter(e => e.clientId === id && e.date >= t0).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')))[0];
    const pick = nextEv && (!nextTask || nextEv.date <= nextTask.due) ? { kind: 'Compromisso', title: nextEv.title, when: (nextEv.date === t0 ? 'Hoje' : fmtDate(nextEv.date, true)) + (nextEv.time ? ' · ' + nextEv.time : ''), act: `data-act="edit" data-type="events" data-id="${nextEv.id}"` }
        : nextTask ? { kind: nextTask.due < t0 ? 'Tarefa atrasada' : 'Tarefa', title: nextTask.title, when: nextTask.due === t0 ? 'Hoje' : fmtDate(nextTask.due, true), act: `data-act="edit" data-type="tasks" data-id="${nextTask.id}"` } : null;
    return `<div class="c360-sum">
      <div><small>Faturado</small><b class="good">${brlC3(m.paid)}</b></div>
      <div><small>A receber</small><b>${brlC3(m.toCome)}</b></div>
      <div><small>Em atraso</small><b class="${m.late ? 'bad' : ''}">${brlC3(m.late)}</b></div>
      <div><small>Mensal (MRR)</small><b>${m.mrr ? brlC3(m.mrr) : '—'}</b></div>
      <div><small>Projetos ativos</small><b>${projs}</b></div>
      <div><small>Último contato</small><b>${lastNote ? ago(lastNote) : 'nunca'}</b></div>
    </div>
    ${pick ? `<div class="c360-next" ${pick.act}>${ic('arrowRight', 18)}<div><small>Próximo passo · ${pick.kind}</small><b>${esc(pick.title)}</b><span>${pick.when}</span></div></div>`
        : `<div class="c360-next none">${ic('calendar', 18)}<div><small>Próximo passo</small><span>Nada marcado com este cliente.</span></div>${btnI('plus', 'Agendar', `data-act="new" data-type="tasks" data-client="${id}"`, 'sm')}</div>`}`;
}
function c360Timeline(id) {
    const f = state.c360f || 'tudo', all = clientTimeline(id), list = f === 'tudo' ? all : all.filter(e => e.kind === f);
    const lim = state.c360lim || 12;
    const count = (k) => (k === 'tudo' ? all.length : all.filter(e => e.kind === k).length);
    return `<div class="peek-sec c360-sec"><h3>Linha do tempo <span class="faint">${all.length}</span></h3>
    <div class="c360-tl-filters">${TL_FILTERS.filter(([k]) => k === 'tudo' || count(k)).map(([k, l]) => `<button class="chip ${f === k ? 'on' : ''}" data-act="c360-f" data-v="${k}" data-id="${id}">${l} <span class="chip-n">${count(k)}</span></button>`).join('')}</div>
    <div class="c360-tl">${list.slice(0, lim).map(e => `<div class="c360-ev c-${e.color}" ${e.act || ''}>
        <span class="c360-ico">${ic(e.icon, 15)}</span>
        <div><b>${esc(e.title)}</b>${e.text ? `<p>${esc(e.text)}</p>` : ''}</div>
        <div style="text-align:right">${e.val ? `<div class="c360-val">${e.val}</div>` : ''}<time>${new Date(e.at).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: '2-digit' }).replace('.', '')}</time></div>
      </div>`).join('') || '<div class="faint" style="font-size:13px;padding:6px 2px">Nada por aqui ainda.</div>'}</div>
    ${list.length > lim ? `<button class="link c360-more" data-act="c360-more" data-id="${id}">Ver mais ${list.length - lim}</button>` : ''}
  </div>`;
}
const _openClient360 = openClient;
openClient = function (id) {
    if (state.c360id !== id) {
        state.c360id = id;
        state.c360f = 'tudo';
        state.c360lim = 12;
    }
    _openClient360(id);
    const acts = document.querySelector('.modal.peek .peek-actions');
    if (acts)
        acts.insertAdjacentHTML('afterend', c360Header(id) + c360Timeline(id));
};
Object.assign(ACTIONS, {
    'c360-f': (a) => { state.c360f = a.dataset.v; state.c360lim = 12; const m = $('.modal.peek'), top = m ? m.scrollTop : 0; openClient(a.dataset.id); const m2 = $('.modal.peek'); if (m2)
        m2.scrollTop = top; },
    'c360-more': (a) => { state.c360lim = (state.c360lim || 12) + 20; const m = $('.modal.peek'), top = m ? m.scrollTop : 0; openClient(a.dataset.id); const m2 = $('.modal.peek'); if (m2)
        m2.scrollTop = top; },
});

'use strict';
/* =========================================================
   Quadros no padrão Monday: tabela com grupos coloridos que
   recolhem, status em pílula que muda na hora, linha de
   "+ Adicionar item", rodapé com a barra de status e somas,
   abas de visão (Tabela / Kanban) e barra de ferramentas
   (Novo item, Buscar, Filtro, Ordenar, Agrupar).
   Carregado por último: substitui Pipeline, Prosp.Ativa,
   Tarefas, Projetos e Propostas. Nada de animação contínua.
   ========================================================= */
ICONS.board = '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9.5h18M9 9.5V20"/>';
ICONS.chevD = '<path d="m6 9 6 6 6-6"/>';
ICONS.chevR = '<path d="m9 6 6 6-6 6"/>';
ICONS.funnel = '<path d="M3 5h18l-7 8.5V19l-4 2v-7.5z"/>';
ICONS.sortI = '<path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4"/>';
ICONS.groupI = '<rect x="3" y="4" width="18" height="6" rx="1.5"/><rect x="3" y="14" width="18" height="6" rx="1.5"/>';
ICONS.table = '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M10 4v16"/>';
const QCFG = {};
const QSTATE = (() => { try {
    return JSON.parse(localStorage.getItem('crm-qb') || '{}');
}
catch (e) {
    return {};
} })();
const qs = (type) => (QSTATE[type] = QSTATE[type] || { view: 'table', sort: '', only: [], closed: null, group: '' });
const qsSave = () => { try {
    localStorage.setItem('crm-qb', JSON.stringify(QSTATE));
}
catch (e) { /* cheio */ } };
const qCell = (c, it) => {
    const v = c.get ? c.get(it) : it[c.k];
    switch (c.kind) {
        case 'status': {
            const o = c.opts.find(x => x.id === v) || { id: '', name: '', color: 'gray' };
            return `<button class="qpill c-${o.color}" data-act="q-st" data-type="${QCUR}" data-id="${it.id}" data-k="${c.k}">${esc(o.name)}</button>`;
        }
        case 'client': {
            const n = cname(v);
            return n ? `<span class="qcli">${avatar(n)}<span>${esc(n)}</span></span>` : '<span class="qnone"></span>';
        }
        case 'money': return Number(v) ? brl(v) : '<span class="qnone"></span>';
        case 'date': return v ? `<span class="qdate ${c.late && c.late(it) ? 'late' : ''}">${fmtDate(v)}</span>` : '<span class="qnone"></span>';
        case 'pct': return `${Number(v) || 0}%`;
        case 'progress': {
            const n = Math.max(0, Math.min(100, Number(v) || 0));
            return `<span class="qprog"><i style="width:${n}%"></i></span><b class="qprog-n">${n}%</b>`;
        }
        case 'tag': return v ? tag(v, c.color ? c.color(it) : hashColor(v)) : '<span class="qnone"></span>';
        case 'html': return v ?? '';
        default: return v ? esc(v) : '<span class="qnone"></span>';
    }
};
let QCUR = '';
const qBattery = (items, c) => {
    if (!items.length)
        return '';
    const n = items.length;
    return `<span class="qbat" title="${c.opts.map(o => { const k = items.filter(it => (c.get ? c.get(it) : it[c.k]) === o.id).length; return k ? `${o.name}: ${k}` : ''; }).filter(Boolean).join(' · ')}">${c.opts.map(o => {
        const k = items.filter(it => (c.get ? c.get(it) : it[c.k]) === o.id).length;
        return k ? `<i class="c-${o.color}" style="flex:${k / n}"></i>` : '';
    }).join('')}</span>`;
};
function qGroups(cfg, items) {
    const S = qs(cfg.type), by = S.group || cfg.groupBy;
    if (by === 'custom' && cfg.custom)
        return cfg.custom.groups(items);
    const col = cfg.cols.find(c => c.k === by && c.kind === 'status') || cfg.cols.find(c => c.kind === 'status');
    return col.opts.map(o => ({ id: o.id, name: o.name, color: o.color, items: items.filter(it => (col.get ? col.get(it) : it[col.k]) === o.id), add: { [col.k]: o.id } }));
}
function qSorted(cfg, items) {
    const S = qs(cfg.type);
    if (!S.sort)
        return items;
    const [k, dir] = S.sort.split(':'), m = dir === 'desc' ? -1 : 1;
    const col = cfg.cols.find(c => c.k === k);
    const val = it => k === '_name' ? cfg.name(it).toLowerCase() : col ? (col.get ? col.get(it) : it[col.k]) : '';
    return [...items].sort((a, b) => { const x = val(a), y = val(b); return (typeof x === 'number' || typeof y === 'number' ? (Number(x) || 0) - (Number(y) || 0) : String(x || '').localeCompare(String(y || ''))) * m; });
}
function quadro(cfg) {
    QCUR = cfg.type;
    const S = qs(cfg.type);
    if (!S.closed)
        S.closed = Object.fromEntries((cfg.closedDefault || []).map(id => [id, true]));
    const view = cfg.kanban && S.view === 'kanban' ? 'kanban' : 'table';
    const by = S.group || cfg.groupBy;
    let items = cfg.all;
    const gcol = cfg.cols.find(c => c.k === by && c.kind === 'status');
    if (S.only && S.only.length && gcol)
        items = items.filter(it => S.only.includes(gcol.get ? gcol.get(it) : it[gcol.k]));
    const nFilt = S.only && S.only.length && gcol ? S.only.length : 0;
    const tpl = `${cfg.select ? '40px ' : ''}minmax(220px, 2.4fr) ${cfg.cols.map(c => c.w).join(' ')}`;
    const qmin = (cfg.select ? 40 : 0) + 220 + cfg.cols.reduce((a, c) => a + (Number((c.w.match(/(\d+)px/) || [])[1]) || 100), 0);
    const head = `<div class="qrow qth">${cfg.select ? '<div class="qc qc-sel"></div>' : ''}<div class="qc qc-name">${cfg.nameL || 'Item'}</div>${cfg.cols.map(c => `<div class="qc qc-${c.kind}">${c.l}</div>`).join('')}</div>`;
    const row = it => `<div class="qrow ${cfg.rowCls ? cfg.rowCls(it) : ''} ${cfg.select && state.sel.has(it.id) ? 'sel' : ''}">
    ${cfg.select ? `<div class="qc qc-sel"><button class="check ${state.sel.has(it.id) ? 'on' : ''}" data-act="lead-sel" data-id="${it.id}" aria-label="Selecionar"></button></div>` : ''}
    <div class="qc qc-name" ${cfg.open(it)}><span class="qname">${esc(cfg.name(it))}</span>${cfg.nameSub && cfg.nameSub(it) ? `<span class="qname-sub">${esc(cfg.nameSub(it))}</span>` : ''}<span class="qopen">${ic('arrowRight', 13)}</span></div>
    ${cfg.cols.map(c => `<div class="qc qc-${c.kind}" data-l="${esc(c.l)}">${qCell(c, it)}</div>`).join('')}</div>`;
    let body;
    if (view === 'kanban')
        body = cfg.kanban(items);
    else {
        let shown = 0;
        const lim = cfg.limit || 1e9;
        const groups = qGroups(cfg, items);
        body = groups.map(g => {
            const closed = !!S.closed[g.id];
            const list = qSorted(cfg, g.items);
            const vis = list.slice(0, Math.max(0, lim - shown));
            shown += vis.length;
            const statusCol = cfg.cols.find(c => c.kind === 'status');
            const foot = `<div class="qrow qfoot">${cfg.select ? '<div class="qc"></div>' : ''}<div class="qc qc-name"></div>${cfg.cols.map(c => `<div class="qc qc-${c.kind}">${c.kind === 'status' && c === statusCol ? qBattery(list, c) : c.sum ? `<span class="qsum">${brl(sum(list, it => c.get ? c.get(it) : it[c.k]))}<small>soma</small></span>` : ''}</div>`).join('')}</div>`;
            return `<section class="qgrp c-${g.color} ${closed ? 'closed' : ''}">
        <div class="qgrp-h"><button class="qgrp-tog" data-act="q-grp" data-type="${cfg.type}" data-g="${esc(g.id)}" aria-label="${closed ? 'Abrir' : 'Recolher'} grupo">${ic(closed ? 'chevR' : 'chevD', 18)}</button>
          <span class="qgrp-name" data-act="q-grp" data-type="${cfg.type}" data-g="${esc(g.id)}">${esc(g.name)}</span><span class="qgrp-n">${list.length} ${list.length === 1 ? 'item' : 'itens'}</span>
          ${closed && statusCol ? qBattery(list, statusCol) : ''}</div>
        ${closed ? '' : `<div class="qscroll"><div class="qtbl" style="--qcols:${tpl};--qmin:${qmin}px">${head}${vis.map(row).join('')}
          ${list.length > vis.length ? `<div class="qrow qmore"><button class="link" data-act="more">Carregar mais (${list.length - vis.length})</button></div>` : ''}
          ${cfg.add && g.add !== null ? `<form class="qrow qadd" data-form="qadd" data-type="${cfg.type}" data-g="${esc(g.id)}">${cfg.select ? '<div class="qc"></div>' : ''}<div class="qc qc-name"><input name="t" placeholder="+ Adicionar item" autocomplete="off" aria-label="Adicionar item em ${esc(g.name)}"></div></form>` : ''}
          ${foot}</div></div>`}
      </section>`;
        }).join('') || empty('inbox', 'Nada por aqui ainda.');
    }
    const statusCols = cfg.cols.filter(c => c.kind === 'status');
    const views = `<div class="qviews"><button class="qview ${view === 'table' ? 'on' : ''}" data-act="q-view" data-type="${cfg.type}" data-v="table">${ic('table', 15)}Tabela principal</button>${cfg.kanban ? `<button class="qview ${view === 'kanban' ? 'on' : ''}" data-act="q-view" data-type="${cfg.type}" data-v="kanban">${ic('columns', 15)}Kanban</button>` : ''}</div>`;
    const tools = `<div class="qtools">${cfg.newBtn}${searchBox(cfg.qKey, cfg.qPh)}
    ${gcol ? `<button class="qtool ${nFilt ? 'on' : ''}" data-act="q-filter" data-type="${cfg.type}">${ic('funnel', 15)}Filtro${nFilt ? ` <b>${nFilt}</b>` : ''}</button>` : ''}
    ${view === 'table' ? `<button class="qtool ${S.sort ? 'on' : ''}" data-act="q-sort" data-type="${cfg.type}">${ic('sortI', 15)}Ordenar</button>` : ''}
    ${view === 'table' && (statusCols.length > 1 || cfg.custom) ? `<button class="qtool" data-act="q-group" data-type="${cfg.type}">${ic('groupI', 15)}Agrupar</button>` : ''}
    ${cfg.tools || ''}</div>`;
    return `<div class="page qpage">
    <div class="qhead"><div><h1 class="page-title">${cfg.title}</h1>${cfg.sub ? `<p class="page-sub">${cfg.sub}</p>` : ''}</div><div class="qhead-r">${cfg.extraHead || ''}</div></div>
    ${views}${cfg.top || ''}${tools}
    <div class="qbody ${view}">${body}</div></div>`;
}
/* ---------------- menus (pílula, filtro, ordenar, agrupar) ---------------- */
const qPopClose = () => document.getElementById('qpop')?.remove();
document.addEventListener('click', e => {
    const t = e.target;
    if (!t.closest || (!t.closest('#qpop') && !t.closest('[data-act^="q-"]')))
        qPopClose();
}, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape')
    qPopClose(); });
const qItem = (type, id) => (db[type] || []).find(x => x.id === id);
Object.assign(ACTIONS, {
    'q-view': a => { qs(a.dataset.type).view = a.dataset.v; qsSave(); render(); },
    'q-grp': a => { const S = qs(a.dataset.type); S.closed = S.closed || {}; S.closed[a.dataset.g] = !S.closed[a.dataset.g]; qsSave(); render(); },
    'q-st': a => {
        const cfg = QCFG[a.dataset.type](), col = cfg.cols.find(c => c.k === a.dataset.k), it = qItem(a.dataset.type, a.dataset.id);
        if (!col || !it)
            return;
        const cur = col.get ? col.get(it) : it[col.k];
        const m = popover('qpop', `<div class="qpop-st">${col.opts.map(o => `<button class="qpill c-${o.color} ${o.id === cur ? 'cur' : ''}" data-act="q-set" data-type="${a.dataset.type}" data-id="${it.id}" data-k="${col.k}" data-v="${esc(o.id)}">${esc(o.name)}</button>`).join('')}</div>`, a);
        m.classList.add('qpop');
    },
    'q-set': a => {
        const cfg = QCFG[a.dataset.type](), col = cfg.cols.find(c => c.k === a.dataset.k), it = qItem(a.dataset.type, a.dataset.id);
        qPopClose();
        if (!col || !it)
            return;
        const cur = col.get ? col.get(it) : it[col.k];
        if (cur === a.dataset.v)
            return;
        if (col.set)
            col.set(it, a.dataset.v);
        else {
            it[col.k] = a.dataset.v;
            save();
            render();
        }
    },
    'q-filter': a => {
        const cfg = QCFG[a.dataset.type](), S = qs(cfg.type), col = cfg.cols.find(c => c.k === (S.group || cfg.groupBy) && c.kind === 'status');
        if (!col)
            return;
        const m = popover('qpop', `<div class="qpop-h">Mostrar só</div>${col.opts.map(o => `<button class="pop-i qpop-row" data-act="q-only" data-type="${cfg.type}" data-v="${esc(o.id)}"><span class="check ${S.only.includes(o.id) ? 'on' : ''}"></span><i class="dot c-${o.color}"></i>${esc(o.name)}</button>`).join('')}${S.only.length ? `<button class="pop-i qpop-clear" data-act="q-only" data-type="${cfg.type}" data-v="">Limpar filtro</button>` : ''}`, a);
        m.classList.add('qpop');
    },
    'q-only': a => {
        const S = qs(a.dataset.type), v = a.dataset.v;
        S.only = !v ? [] : S.only.includes(v) ? S.only.filter(x => x !== v) : [...S.only, v];
        qsSave();
        render();
        if (v) {
            const b = document.querySelector(`[data-act="q-filter"][data-type="${a.dataset.type}"]`);
            if (b)
                ACTIONS['q-filter'](b);
        }
    },
    'q-sort': a => {
        const cfg = QCFG[a.dataset.type](), S = qs(cfg.type);
        const opts = [['_name', cfg.nameL || 'Item'], ...cfg.cols.filter(c => ['money', 'date', 'pct', 'progress', 'client', 'text'].includes(c.kind) || c.sort).map(c => [c.k, c.l])];
        const m = popover('qpop', `<div class="qpop-h">Ordenar por</div>${opts.map(([k, l]) => ['asc', 'desc'].map(d => `<button class="pop-i qpop-row ${S.sort === k + ':' + d ? 'on' : ''}" data-act="q-sortset" data-type="${cfg.type}" data-v="${k}:${d}">${esc(l)} <span class="faint">${d === 'asc' ? 'crescente' : 'decrescente'}</span></button>`).join('')).join('')}${S.sort ? `<button class="pop-i qpop-clear" data-act="q-sortset" data-type="${cfg.type}" data-v="">Sem ordenação</button>` : ''}`, a);
        m.classList.add('qpop');
    },
    'q-sortset': a => { qs(a.dataset.type).sort = a.dataset.v; qsSave(); qPopClose(); render(); },
    'q-group': a => {
        const cfg = QCFG[a.dataset.type](), S = qs(cfg.type), cur = S.group || cfg.groupBy;
        const opts = [...(cfg.custom ? [['custom', cfg.custom.l]] : []), ...cfg.cols.filter(c => c.kind === 'status').map(c => [c.k, c.l])];
        const m = popover('qpop', `<div class="qpop-h">Agrupar por</div>${opts.map(([k, l]) => `<button class="pop-i qpop-row ${cur === k ? 'on' : ''}" data-act="q-groupset" data-type="${cfg.type}" data-v="${k}">${esc(l)}</button>`).join('')}`, a);
        m.classList.add('qpop');
    },
    'q-groupset': a => { const S = qs(a.dataset.type); S.group = a.dataset.v; S.only = []; S.closed = null; qsSave(); qPopClose(); render(); },
});
FORMS.qadd = (f) => {
    const type = f.dataset.type, title = f.elements.t.value.trim();
    if (!title)
        return;
    const cfg = QCFG[type](), g = qGroups(cfg, cfg.all).find(x => x.id === f.dataset.g);
    if (!g || !cfg.add)
        return;
    cfg.add(title, g);
    save();
    render();
    setTimeout(() => document.querySelector(`form[data-form="qadd"][data-type="${type}"][data-g="${CSS.escape(f.dataset.g)}"] input`)?.focus(), 0);
};
/* ---------------- os cinco quadros ---------------- */
const qNew = (label, attrs) => `<button class="btn primary qnew" ${attrs}>${ic('plus', 15)}<span>${label}</span></button>`;
const qStageOpts = STAGES.map(s => ({ id: s.id, name: s.name, color: s.color }));
QCFG.deals = () => {
    const deals = db.deals.filter(d => matchQ('pipe', d.title, cname(d.clientId)));
    const open = db.deals.filter(d => !['ganho', 'perdido'].includes(d.stage));
    return {
        type: 'deals', title: 'Pipeline', sub: `${open.length} negócios abertos · ${brl(sum(open, 'value'))} em jogo`, all: deals, nameL: 'Negócio',
        name: d => d.title || 'Sem título', open: d => `data-act="edit" data-type="deals" data-id="${d.id}"`,
        cols: [
            { k: 'stage', l: 'Etapa', w: '150px', kind: 'status', opts: qStageOpts, set: (d, v) => { setDealStage(d, v); save(); render(); } },
            { k: 'clientId', l: 'Cliente', w: 'minmax(150px, 1.2fr)', kind: 'client', get: d => d.clientId },
            { k: 'value', l: 'Valor', w: '120px', kind: 'money', sum: true },
            { k: 'prob', l: 'Prob.', w: '80px', kind: 'pct', get: d => Number(d.prob) || 0 },
            { k: 'close', l: 'Previsão', w: '110px', kind: 'date', late: d => !['ganho', 'perdido'].includes(d.stage) && d.close && d.close < today() },
            { k: 'cat', l: 'Categoria', w: '120px', kind: 'tag', get: d => service(d.serviceId)?.category || '', color: d => CATEGORY[service(d.serviceId)?.category] || 'gray' },
        ],
        groupBy: 'stage', closedDefault: ['perdido'],
        add: (title, g) => { db.deals.push({ id: uid(), title, stage: g.id, value: 0, prob: g.id === 'ganho' ? 100 : 20, close: addDays(30), clientId: '', createdAt: today(), ...(g.id === 'ganho' ? { wonAt: today() } : {}) }); log('pipeline', 'Novo negócio: ' + title); },
        newBtn: qNew('Novo negócio', 'data-act="new" data-type="deals"'), qKey: 'pipe', qPh: 'Buscar negócio ou cliente',
        kanban: items => board('deals', STAGES, 'stage', items, d => {
            const s = service(d.serviceId);
            return `<div class="card-title">${esc(d.title)}</div><div class="card-sub">${esc(cname(d.clientId) || 'Sem cliente')}</div>
        <div class="card-meta">${s ? tag(s.category, CATEGORY[s.category]) : ''}<span class="card-val">${brl(d.value)}</span></div>
        ${d.close && !['ganho', 'perdido'].includes(d.stage) ? `<div class="card-foot"><span>${ic('calendar', 12)}${fmtDate(d.close)}</span><span>${d.prob || 0}%</span></div>` : ''}`;
        }, 'value'),
    };
};
QCFG.clients = () => {
    const all = db.clients, F = state.f;
    const segs = [...new Set(all.map(c => c.segment).filter(Boolean))].sort((x, y) => x.localeCompare(y));
    const rows = all.filter(c => (!F.seg || c.segment === F.seg) && (!F.nosite || !c.website) && (!F.hot || score(c) >= 70)
        && matchQ('clients', c.name, c.company, c.email, c.phone, c.city, c.segment))
        .sort(F.sort === 'score' ? (x, y) => score(y) - score(x) : (x, y) => arrived(y) - arrived(x));
    state.visibleIds = rows.map(c => c.id);
    [...state.sel].forEach(id => { if (!client(id))
        state.sel.delete(id); });
    const nSel = state.sel.size, allOn = rows.length > 0 && rows.every(c => state.sel.has(c.id));
    const api = apiCfg(), live = !!apiUrl(api), isApify = api.provider === 'apify';
    const last = all.length ? Math.max(...all.map(arrived)) : 0;
    const liveSub = state.apifyRun ? `Buscando “${esc(state.apifyRun.label)}” na Apify… iniciada ${ago(state.apifyRun.at)}`
        : live ? `Verificando a cada ${api.interval || 60}s · último contato ${last ? ago(last) : '—'}${state.api && state.api.note ? ' · ' + state.api.note : ''}${state.api && !state.api.ok ? ` · <span class="late">falha: ${esc(state.api.err)}</span>` : ''}`
            : 'Conecte a Apify (Google Maps) para receber contatos automaticamente';
    const unseen = all.filter(c => c.unseen).length;
    const nextBtn = c => {
        const nx = NEXT[c.pstage];
        return (nx ? (nx[0] === 'wa'
            ? `<button class="btn sm wa" data-act="approach" data-id="${c.id}">Abordar</button>`
            : `<button class="btn sm" data-act="pstage" data-id="${c.id}" data-v="${nx[0]}">${ic('arrowRight', 13)}${nx[1]}</button>`) : '')
            + (!['descartado', 'convertido'].includes(c.pstage) ? `<button class="icon-btn" data-act="pstage" data-id="${c.id}" data-v="descartado" title="Descartar" aria-label="Descartar">${ic('x', 14)}</button>` : '');
    };
    return {
        type: 'clients', title: 'Prospecção', sub: 'Contatos chegando do seu scraper — aborde, qualifique e converta.', all: rows, nameL: 'Contato', select: true,
        name: c => c.company || c.name || 'Sem nome', nameSub: c => [c.company && c.name !== c.company ? c.name : '', c.city].filter(Boolean).join(' · '),
        open: c => `data-act="client" data-id="${c.id}"`, rowCls: c => c.unseen ? 'unseen' : '',
        cols: [
            { k: 'pstage', l: 'Etapa', w: '140px', kind: 'status', opts: PSTAGES.map(p => ({ id: p.id, name: p.one, color: p.color })), set: (c, v) => setPStage(c.id, v) },
            { k: 'segment', l: 'Segmento', w: '120px', kind: 'tag' },
            { k: 'site', l: 'Site', w: '96px', kind: 'html', get: c => c.website ? `<span class="sig">${ic('globe', 12)}Tem</span>` : `<span class="sig hot">${ic('globe', 12)}Sem site</span>` },
            { k: 'score', l: 'Score', w: '110px', kind: 'progress', get: c => score(c) },
            { k: 'rating', l: 'Nota', w: '80px', kind: 'html', get: c => c.rating ? `${ic('star', 12)} ${Number(c.rating).toFixed(1)}` : '' },
            { k: 'at', l: 'Chegou', w: '90px', kind: 'html', get: c => `<span class="faint">${ago(arrived(c))}</span>` },
            { k: 'next', l: 'Próximo passo', w: '150px', kind: 'html', get: nextBtn },
        ],
        groupBy: 'pstage', closedDefault: ['convertido', 'descartado'], limit: state.limit || 60,
        add: (title, g) => { db.clients.push({ id: uid(), name: title, company: title, pstage: g.id, status: g.id === 'convertido' ? 'Ativo' : 'Lead', source: 'Outro', at: Date.now(), createdAt: today() }); log('user', 'Novo contato: ' + title); },
        newBtn: qNew('Novo contato', 'data-act="new" data-type="clients"'), qKey: 'clients', qPh: 'Buscar nome, telefone, cidade',
        extraHead: (typeof openImport === 'function' ? btnI('sheet', 'Importar planilha', 'data-act="imp-open"') : '')
            + (isApify && live ? btnI('search', state.apifyRun ? 'Buscando…' : 'Buscar leads', 'data-act="apify-run"' + (state.apifyRun ? ' disabled' : '')) : ''),
        top: `<div class="live qlive ${live ? 'on' : ''}"><span class="pulse"></span>
        <div class="live-txt"><b>${live ? (isApify ? 'Conectado à Apify' : 'Conectado à API') : 'Fonte de contatos não conectada'}</b><span>${liveSub}</span></div>
        <div class="live-act">${live ? btnI('rotate', 'Sincronizar', 'data-act="api-sync"', 'sm') : ''}${btnI('plug', live ? 'Configurar' : 'Conectar Apify', 'data-act="api"', 'sm')}</div></div>
      ${nSel ? `<div class="bulk-bar"><span class="bulk-n"><b>${nSel}</b> selecionado${nSel > 1 ? 's' : ''}</span>${!allOn ? `<button class="link" data-act="lead-sel-all">Selecionar todos (${rows.length})</button>` : ''}<span class="sp"></span>${btnI('check', 'Marcar vistos', 'data-act="bulk" data-op="seen"', 'sm ghost')}${btnI('x', 'Descartar', 'data-act="bulk" data-op="discard"', 'sm ghost')}${btnI('trash', 'Apagar', 'data-act="bulk" data-op="del"', 'sm del')}<button class="icon-btn" data-act="bulk" data-op="clear" title="Limpar seleção" aria-label="Limpar seleção">${ic('x', 16)}</button></div>` : ''}`,
        tools: `<select data-fsel="seg" class="qsel" aria-label="Segmento"><option value="">Todos os segmentos</option>${segs.map(x => `<option ${F.seg === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>
      <button class="qtool ${F.nosite ? 'on' : ''}" data-act="ftoggle" data-f="nosite">${ic('globe', 14)}Sem site</button>
      <button class="qtool ${F.hot ? 'on' : ''}" data-act="ftoggle" data-f="hot">${ic('flame', 14)}Quentes</button>
      <button class="qtool ${F.sort === 'score' ? 'on' : ''}" data-act="filter" data-f="sort" data-v="${F.sort === 'score' ? 'recent' : 'score'}">${ic('trend', 14)}${F.sort === 'score' ? 'Maior score' : 'Mais recentes'}</button>
      ${unseen ? `<button class="link" data-act="seen-all">${ic('check', 13)}Marcar ${unseen} como vistos</button>` : ''}`,
    };
};
QCFG.tasks = () => {
    const ts = db.tasks.filter(t => matchQ('tasks', t.title, cname(t.clientId))), t0 = today();
    const pending = db.tasks.filter(t => !t.done).length;
    const byDate = (items) => [
        { id: 'late', name: 'Atrasadas', color: 'red', items: items.filter(t => !t.done && t.due && t.due < t0), add: { due: t0 } },
        { id: 'today', name: 'Hoje', color: 'blue', items: items.filter(t => !t.done && t.due === t0), add: { due: t0 } },
        { id: 'next', name: 'Próximas', color: 'purple', items: items.filter(t => !t.done && t.due > t0).sort((a, b) => a.due.localeCompare(b.due)), add: { due: addDays(1) } },
        { id: 'nodate', name: 'Sem data', color: 'gray', items: items.filter(t => !t.done && !t.due), add: { due: '' } },
        { id: 'done', name: 'Concluídas', color: 'green', items: items.filter(t => t.done).sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0)), add: { done: true } },
    ];
    return {
        type: 'tasks', title: 'Meu trabalho', sub: `${pending} tarefa${pending !== 1 ? 's' : ''} pendente${pending !== 1 ? 's' : ''}`, all: ts, nameL: 'Tarefa',
        name: t => t.title, open: t => `data-act="edit" data-type="tasks" data-id="${t.id}"`, rowCls: t => t.done ? 'done' : '',
        cols: [
            { k: 'st', l: 'Status', w: '130px', kind: 'status', get: t => t.done ? 'done' : t.due && t.due < t0 ? 'late' : 'todo',
                opts: [{ id: 'todo', name: 'A fazer', color: 'orange' }, { id: 'late', name: 'Atrasada', color: 'red' }, { id: 'done', name: 'Feito', color: 'green' }],
                set: (t, v) => { if ((v === 'done') !== !!t.done)
                    toggleTask(t.id);
                else if (v === 'todo' && t.due && t.due < t0) {
                    t.due = t0;
                    save();
                    render();
                } } },
            { k: 'priority', l: 'Prioridade', w: '120px', kind: 'status', get: t => t.priority || 'Média',
                opts: Object.entries(PRIORITY).map(([k, c]) => ({ id: k, name: k, color: c === 'gray' ? 'blue' : c })), set: (t, v) => { t.priority = v; save(); render(); } },
            { k: 'clientId', l: 'Cliente', w: 'minmax(150px, 1.2fr)', kind: 'client' },
            { k: 'due', l: 'Prazo', w: '110px', kind: 'date', late: t => !t.done && t.due && t.due < t0 },
        ],
        groupBy: 'custom', custom: { l: 'Prazo', groups: byDate }, closedDefault: ['done'],
        add: (title, g) => { db.tasks.push({ id: uid(), title, due: g.add?.due ?? t0, priority: g.add?.priority || 'Média', clientId: '', done: !!g.add?.done || g.add?.st === 'done', createdAt: today() }); log('tasks', 'Nova tarefa: ' + title); },
        newBtn: qNew('Nova tarefa', 'data-act="new" data-type="tasks"'), qKey: 'tasks', qPh: 'Buscar tarefa',
    };
};
QCFG.projects = () => {
    const items = db.projects.filter(p => matchQ('proj', p.name, cname(p.clientId), p.type));
    const active = db.projects.filter(p => p.status !== 'Entregue');
    const hasStages = typeof projectStage === 'function';
    const setStatus = (p, v) => { p.status = v; if (v === 'Entregue') {
        p.progress = 100;
        toast('Projeto entregue');
    } log('layers', `${p.name} → ${v}`); save(); render(); };
    const cols = [
        { k: 'status', l: 'Status', w: '150px', kind: 'status', opts: PROJECT_STATUS.map(s => ({ id: s.id, name: s.name, color: s.color })), set: setStatus },
        { k: 'clientId', l: 'Cliente', w: 'minmax(150px, 1.2fr)', kind: 'client' },
        { k: 'progress', l: 'Progresso', w: '130px', kind: 'progress' },
        { k: 'deadline', l: 'Prazo', w: '110px', kind: 'date', late: p => p.status !== 'Entregue' && p.deadline && p.deadline < today() },
        { k: 'value', l: 'Valor', w: '120px', kind: 'money', sum: true },
    ];
    if (hasStages)
        cols.splice(2, 0, { k: 'etapa', l: 'Etapa atual', w: '130px', kind: 'html', get: p => p.stages ? `<span class="qtxt">${esc(projectStage(p))}</span>` : '' }, { k: 'horas', l: 'Horas', w: '80px', kind: 'html', get: p => { const m = p.stages ? projMinutes(p) : 0; return m ? `${fmtHM(m)}${p.timerStart ? ` <span class="pj-live">${ic('timer', 12)}</span>` : ''}` : ''; } });
    return {
        type: 'projects', title: 'Projetos', sub: `${active.length} em andamento · ${brl(sum(active, 'value'))} em produção`, all: items, nameL: 'Projeto',
        name: p => p.name, nameSub: p => p.type || '', open: p => `data-act="edit" data-type="projects" data-id="${p.id}"`,
        cols, groupBy: 'status', closedDefault: ['Entregue'],
        add: (title, g) => { db.projects.push({ id: uid(), name: title, status: g.id, progress: g.id === 'Entregue' ? 100 : 0, deadline: addDays(30), type: 'Site institucional', clientId: '', value: 0, createdAt: today() }); log('layers', 'Novo projeto: ' + title); },
        newBtn: qNew('Novo projeto', 'data-act="new" data-type="projects"'), qKey: 'proj', qPh: 'Buscar projeto',
        kanban: list => board('projects', PROJECT_STATUS, 'status', list, p => {
            const s = pstatus(p.status), late = p.status !== 'Entregue' && p.deadline && p.deadline < today();
            return `<div class="card-title">${esc(p.name)}</div><div class="card-sub">${esc(cname(p.clientId) || '—')} · ${esc(p.type || '')}</div>
        ${hasStages && p.stages ? `<div class="pj-card-meta">${ic('checkCircle', 12)}<span>${esc(projectStage(p))}</span></div>` : ''}
        <div class="bar c-${s.color}"><i style="width:${p.progress || 0}%"></i></div>
        <div class="card-foot"><span>${p.progress || 0}%</span><span class="${late ? 'late' : ''}">${ic('calendar', 12)}${fmtDate(p.deadline)}</span><span class="card-val">${brl(p.value)}</span></div>`;
        }, 'value'),
    };
};
QCFG.proposals = () => {
    const tot = p => proposalTotal(p).total;
    const rows = db.proposals.filter(p => matchQ('props', p.title, cname(p.clientId), pnum(p))).sort((a, b) => b.number - a.number);
    const sent = db.proposals.filter(p => p.status === 'Enviada');
    return {
        type: 'proposals', title: 'Propostas', sub: `${sent.length} aguardando resposta · ${brl(sum(sent, tot))}`, all: rows, nameL: 'Proposta',
        name: p => p.title || 'Sem título', nameSub: p => pnum(p), open: p => `data-act="proposal" data-id="${p.id}"`,
        cols: [
            { k: 'status', l: 'Status', w: '130px', kind: 'status', opts: Object.entries(PROPOSAL_STATUS).map(([k, c]) => ({ id: k, name: k, color: c })),
                set: (p, v) => { p.status = v; onProposalStatus(p); save(); render(); } },
            { k: 'clientId', l: 'Cliente', w: 'minmax(150px, 1.2fr)', kind: 'client' },
            { k: 'total', l: 'Total', w: '120px', kind: 'money', get: tot, sum: true },
            { k: 'mensal', l: 'Mensal', w: '110px', kind: 'money', get: p => proposalTotal(p).monthly, sum: true },
            { k: 'validUntil', l: 'Validade', w: '110px', kind: 'date', late: p => p.status === 'Enviada' && p.validUntil && p.validUntil < today() },
            { k: 'ver', l: '', w: '84px', kind: 'html', get: p => `<button class="btn sm" data-act="doc" data-id="${p.id}">${ic('eye', 13)}Ver</button>` },
        ],
        groupBy: 'status',
        newBtn: qNew('Nova proposta', 'data-act="proposal-new"'), qKey: 'props', qPh: 'Buscar proposta',
    };
};
VIEWS.pipeline = () => quadro(QCFG.deals());
VIEWS.clients = () => quadro(QCFG.clients());
VIEWS.tasks = () => quadro(QCFG.tasks());
VIEWS.projects = () => quadro(QCFG.projects());
VIEWS.proposals = () => quadro(QCFG.proposals());
/* ---------------- menu lateral por seções (área de trabalho + quadros) ---------------- */
NAV.forEach(n => { if (n[0] === 'tasks')
    n[2] = 'Meu trabalho'; if (n[0] === 'clients')
    n[2] = 'Prospecção'; });
const Q_TOP = ['dashboard', 'tasks', 'agenda'];
const Q_BOARDS = ['clients', 'pipeline', 'projects', 'proposals'];
function qNav(v, badgeFor) {
    const item = (id, boardIco = false) => {
        const n = NAV.find(x => x[0] === id);
        if (!n)
            return '';
        return `<button class="side-item ${v === id ? 'active' : ''}" data-act="nav" data-view="${id}">${ic(boardIco ? 'board' : n[1])}<span>${n[2]}</span>${badgeFor(id)}</button>`;
    };
    const rest = NAV.filter(n => !Q_TOP.includes(n[0]) && !Q_BOARDS.includes(n[0])).map(n => n[0]);
    return Q_TOP.map(id => item(id)).join('')
        + `<div class="side-label side-label-row qws"><span class="qws-ico">${esc((db.settings.company || 'K')[0].toUpperCase())}</span>Área de trabalho<button class="tree-add show" data-act="tab-new" title="Novo quadro" aria-label="Novo quadro">${ic('plus', 14)}</button></div>`
        + Q_BOARDS.map(id => item(id, true)).join('') + (typeof tabsNav === 'function' ? tabsNav(v) : '')
        + `<div class="side-label">Ferramentas</div>` + rest.map(id => item(id)).join('')
        + (typeof docsSidebar === 'function' ? docsSidebar() : '');
}
/* ---------------- Início: quadros + "Meu trabalho" ---------------- */
function qHomeBoards() {
    const cards = [
        ['clients', 'Prospecção', 'contatos', QCFG.clients()], ['pipeline', 'Pipeline', 'negócios', QCFG.deals()],
        ['projects', 'Projetos', 'projetos', QCFG.projects()], ['proposals', 'Propostas', 'propostas', QCFG.proposals()],
    ];
    return `<section class="qhome-sec"><div class="qhome-h"><h3>Quadros</h3></div><div class="qhome-boards">${cards.map(([view, name, unit, cfg]) => {
        const col = cfg.cols.find(c => c.kind === 'status'), n = cfg.all.length;
        return `<button class="qhb" data-act="nav" data-view="${view}"><span class="qhb-top">${ic('board', 16)}<b>${name}</b></span>
      <span class="qhb-n">${n} ${unit}</span>${n ? qBattery(cfg.all, col) : '<span class="qbat empty"></span>'}
      <span class="qhb-leg">${col.opts.map(o => { const k = cfg.all.filter(it => (col.get ? col.get(it) : it[col.k]) === o.id).length; return k ? `<span><i class="dot c-${o.color}"></i>${esc(o.name)} ${k}</span>` : ''; }).join('')}</span></button>`;
    }).join('')}</div></section>`;
}
function qMyWork() {
    const t0 = today(), wk = addDays(7);
    const items = [
        ...db.tasks.filter(t => !t.done && t.due).map(t => ({ id: t.id, title: t.title, sub: ['Tarefa', cname(t.clientId)].filter(Boolean).join(' · '), date: t.due,
            st: { id: '', name: t.priority || 'Média', color: PRIORITY[t.priority] === 'gray' ? 'blue' : PRIORITY[t.priority] || 'orange' }, attrs: `data-act="edit" data-type="tasks" data-id="${t.id}"` })),
        ...db.deals.filter(d => !['ganho', 'perdido'].includes(d.stage) && d.close).map(d => ({ id: d.id, title: d.title, sub: ['Fechamento previsto', cname(d.clientId)].filter(Boolean).join(' · '), date: d.close,
            st: { id: '', name: stage(d.stage).name, color: stage(d.stage).color }, attrs: `data-act="edit" data-type="deals" data-id="${d.id}"` })),
        ...db.projects.filter(p => p.status !== 'Entregue' && p.deadline).map(p => ({ id: p.id, title: p.name, sub: ['Entrega de projeto', cname(p.clientId)].filter(Boolean).join(' · '), date: p.deadline,
            st: { id: '', name: pstatus(p.status).name, color: pstatus(p.status).color }, attrs: `data-act="edit" data-type="projects" data-id="${p.id}"` })),
    ].sort((a, b) => a.date.localeCompare(b.date));
    const groups = [
        ['Atrasado', 'red', items.filter(i => i.date < t0)], ['Hoje', 'blue', items.filter(i => i.date === t0)],
        ['Esta semana', 'purple', items.filter(i => i.date > t0 && i.date <= wk)], ['Mais tarde', 'gray', items.filter(i => i.date > wk).slice(0, 8)],
    ];
    const any = groups.some(g => g[2].length);
    return `<section class="qhome-sec"><div class="qhome-h"><h3>Meu trabalho</h3><button class="link" data-act="nav" data-view="tasks">Ver tudo ${ic('arrowRight', 13)}</button></div>
    ${any ? groups.filter(g => g[2].length).map(([name, color, list]) => `<div class="qgrp qmw c-${color}"><div class="qgrp-h"><span class="qgrp-name">${name}</span><span class="qgrp-n">${list.length} ${list.length === 1 ? 'item' : 'itens'}</span></div>
      <div class="qtbl" style="--qcols:minmax(220px, 2fr) minmax(140px, 1.4fr) 150px 110px">${list.map(i => `<div class="qrow"><div class="qc qc-name" ${i.attrs}><span class="qname">${esc(i.title)}</span><span class="qopen">${ic('arrowRight', 13)}</span></div>
        <div class="qc qc-text"><span class="faint">${esc(i.sub)}</span></div><div class="qc qc-status"><span class="qpill c-${i.st.color}">${esc(i.st.name)}</span></div><div class="qc qc-date"><span class="qdate ${i.date < t0 ? 'late' : ''}">${i.date === t0 ? 'Hoje' : fmtDate(i.date)}</span></div></div>`).join('')}</div></div>`).join('')
        : empty('checkCircle', 'Nada com prazo por enquanto. Bom trabalho!')}</section>`;
}
const _qDash = VIEWS.dashboard;
VIEWS.dashboard = () => {
    const html = _qDash();
    let extra = '';
    try {
        extra = qHomeBoards() + qMyWork();
    }
    catch (e) {
        console.error(e);
    }
    // depois do topo (saudação + meta): quadros e "Meu trabalho"; KPIs e gráficos continuam abaixo
    const i = html.indexOf('</section>');
    return i < 0 ? html : html.slice(0, i + 10) + extra + `<div class="qhome-h qhome-more"><h3>Números</h3></div>` + html.slice(i + 10);
};

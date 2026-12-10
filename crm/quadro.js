'use strict';
/* =========================================================
   Quadros no padrão Monday: tabela com grupos coloridos que
   recolhem, status em pílula que muda na hora, células que
   se editam ali mesmo, seleção em massa com barra flutuante,
   "+ Adicionar item", rodapé com barra de status e somas,
   resumo no topo, visões Tabela / Kanban / Calendário /
   Gráfico, e item aberto em painel lateral com Atualizações.
   Carregado por último: substitui Pipeline, Prosp.Ativa,
   Tarefas, Projetos e Propostas. Nada de animação contínua.
   ========================================================= */
ICONS.board = '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9.5h18M9 9.5V20"/>';
ICONS.chevD = '<path d="m6 9 6 6 6-6"/>';
ICONS.chevR = '<path d="m9 6 6 6-6 6"/>';
ICONS.chevL = '<path d="m15 6-6 6 6 6"/>';
ICONS.funnel = '<path d="M3 5h18l-7 8.5V19l-4 2v-7.5z"/>';
ICONS.sortI = '<path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4"/>';
ICONS.groupI = '<rect x="3" y="4" width="18" height="6" rx="1.5"/><rect x="3" y="14" width="18" height="6" rx="1.5"/>';
ICONS.table = '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M10 4v16"/>';
ICONS.pie = '<path d="M21 12A9 9 0 1 1 12 3v9z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15z"/>';
ICONS.bubble = '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.6A8 8 0 1 1 21 12z"/>';
ICONS.pencil = '<path d="M16.5 3.5a2.1 2.1 0 1 1 3 3L8 18l-4 1 1-4z"/>';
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
const QSEL = {};
const qSel = (type) => type === 'clients' ? state.sel : (QSEL[type] = QSEL[type] || new Set());
const qVal = (c, it) => c.get ? c.get(it) : it[c.k];
let QCUR = '';
const qCell = (c, it) => {
    const v = qVal(c, it);
    switch (c.kind) {
        case 'status': {
            const o = c.opts.find(x => x.id === v) || { id: '', name: '', color: 'gray' };
            return `<button class="qpill c-${o.color}" data-act="q-st" data-type="${QCUR}" data-id="${it.id}" data-k="${c.k}">${esc(o.name)}</button>`;
        }
        case 'client': {
            const n = cname(v);
            return n ? `<span class="qcli">${avatar(n)}<span>${esc(n)}</span></span>` : `<span class="qnone">${c.edit ? '<i class="qadd-ico">+</i>' : ''}</span>`;
        }
        case 'money': return Number(v) ? brl(v) : '<span class="qnone"></span>';
        case 'date': return v ? `<span class="qdate ${c.late && c.late(it) ? 'late' : ''}">${ic('calendar', 12)}${v === today() ? 'Hoje' : fmtDate(v)}</span>` : '<span class="qnone"></span>';
        case 'pct': return `${Number(v) || 0}%`;
        case 'progress': {
            const n = Math.max(0, Math.min(100, Number(v) || 0));
            return `<span class="qprog ${n >= 100 ? 'full' : ''}"><i style="width:${n}%"></i></span><b class="qprog-n">${n}%</b>`;
        }
        case 'tag': return v ? tag(v, c.color ? c.color(it) : hashColor(v)) : '<span class="qnone"></span>';
        case 'html': return v ?? '';
        default: return v ? esc(v) : '<span class="qnone"></span>';
    }
};
const qCount = (items, c, id) => items.filter(it => qVal(c, it) === id).length;
const qBattery = (items, c) => {
    if (!items.length)
        return '';
    const n = items.length;
    return `<span class="qbat" title="${c.opts.map(o => { const k = qCount(items, c, o.id); return k ? `${o.name}: ${k}` : ''; }).filter(Boolean).join(' · ')}">${c.opts.map(o => {
        const k = qCount(items, c, o.id);
        return k ? `<i class="c-${o.color}" style="flex:${k / n}"></i>` : '';
    }).join('')}</span>`;
};
function qGroups(cfg, items) {
    const S = qs(cfg.type), by = S.group || cfg.groupBy;
    if (by === 'custom' && cfg.custom)
        return cfg.custom.groups(items);
    const col = cfg.cols.find(c => c.k === by && c.kind === 'status') || cfg.cols.find(c => c.kind === 'status');
    return col.opts.map(o => ({ id: o.id, name: o.name, color: o.color, items: items.filter(it => qVal(col, it) === o.id), add: { [col.k]: o.id } }));
}
function qSorted(cfg, items) {
    const S = qs(cfg.type);
    if (!S.sort)
        return items;
    const [k, dir] = S.sort.split(':'), m = dir === 'desc' ? -1 : 1;
    const col = cfg.cols.find(c => c.k === k);
    const val = it => k === '_name' ? cfg.name(it).toLowerCase() : col ? qVal(col, it) : '';
    return [...items].sort((a, b) => { const x = val(a), y = val(b); return (typeof x === 'number' || typeof y === 'number' ? (Number(x) || 0) - (Number(y) || 0) : String(x || '').localeCompare(String(y || ''))) * m; });
}
/* itens visíveis (busca + filtro) */
function qItems(cfg) {
    const S = qs(cfg.type), by = S.group || cfg.groupBy;
    const gcol = cfg.cols.find(c => c.k === by && c.kind === 'status');
    let items = cfg.all;
    if (S.only && S.only.length && gcol)
        items = items.filter(it => S.only.includes(qVal(gcol, it)));
    return { items, gcol, nFilt: S.only && S.only.length && gcol ? S.only.length : 0 };
}
/* ---------- resumo no topo ---------- */
function qSummary(cfg, items) {
    const sc = cfg.cols.find(c => c.kind === 'status'), S = qs(cfg.type);
    const sums = cfg.cols.filter(c => c.sum);
    return `<div class="qsumm">
    <div class="qsumm-card"><small>Itens</small><b>${items.length}</b></div>
    ${sums.map(c => `<div class="qsumm-card"><small>${c.l}</small><b>${brl(sum(items, it => qVal(c, it)))}</b></div>`).join('')}
    ${sc ? `<div class="qsumm-card qsumm-wide"><small>${sc.l}</small>${items.length ? qBattery(items, sc) : '<span class="qbat empty"></span>'}
      <div class="qsumm-leg">${sc.opts.map(o => { const k = qCount(items, sc, o.id); return k ? `<button class="qleg ${S.only.includes(o.id) ? 'on' : ''}" data-act="q-only" data-type="${cfg.type}" data-v="${esc(o.id)}" data-quiet="1"><i class="dot c-${o.color}"></i>${esc(o.name)} <b>${k}</b></button>` : ''; }).join('')}</div></div>` : ''}
  </div>`;
}
/* ---------- visão Calendário ---------- */
function qCalendar(cfg, items) {
    const S = qs(cfg.type), ym = S.month || today().slice(0, 7);
    const [y, m] = ym.split('-').map(Number), first = new Date(y, m - 1, 1), days = new Date(y, m, 0).getDate();
    const lead = (first.getDay() + 6) % 7, sc = cfg.cols.find(c => c.kind === 'status'), t0 = today();
    const byDay = {};
    items.forEach(it => { const d = it[cfg.dateKey]; if (d && d.startsWith(ym))
        (byDay[d] = byDay[d] || []).push(it); });
    const cells = [];
    for (let i = 0; i < lead; i++)
        cells.push('<div class="qcal-c out"></div>');
    for (let d = 1; d <= days; d++) {
        const iso = `${ym}-${String(d).padStart(2, '0')}`, list = byDay[iso] || [];
        const wk = new Date(y, m - 1, d).getDay();
        cells.push(`<div class="qcal-c ${iso === t0 ? 'today' : ''} ${wk === 0 || wk === 6 ? 'we' : ''}"><span class="qcal-n">${d}</span>
      ${list.slice(0, 4).map(it => { const o = sc ? sc.opts.find(x => x.id === qVal(sc, it)) : null; return `<button class="qcal-it c-${o ? o.color : 'gray'}" ${cfg.open(it)} title="${esc(cfg.name(it))}">${esc(cfg.name(it))}</button>`; }).join('')}
      ${list.length > 4 ? `<span class="qcal-more">+${list.length - 4}</span>` : ''}</div>`);
    }
    while (cells.length % 7)
        cells.push('<div class="qcal-c out"></div>');
    const title = first.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
    const noDate = items.filter(it => !it[cfg.dateKey]).length;
    return `<div class="qcal">
    <div class="qcal-bar"><h3>${title[0].toUpperCase() + title.slice(1)}</h3>
      <button class="icon-btn" data-act="q-month" data-type="${cfg.type}" data-d="-1" aria-label="Mês anterior">${ic('chevL', 18)}</button>
      <button class="btn sm" data-act="q-month" data-type="${cfg.type}" data-d="0">Hoje</button>
      <button class="icon-btn" data-act="q-month" data-type="${cfg.type}" data-d="1" aria-label="Próximo mês">${ic('chevR', 18)}</button>
      ${noDate ? `<span class="faint qcal-nd">${noDate} sem data</span>` : ''}</div>
    <div class="qcal-g">${['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map(d => `<div class="qcal-h">${d}</div>`).join('')}${cells.join('')}</div></div>`;
}
/* ---------- visão Gráfico ---------- */
function qChart(cfg, items) {
    const S = qs(cfg.type), by = S.group || cfg.groupBy;
    const sc = cfg.cols.find(c => c.k === by && c.kind === 'status') || cfg.cols.find(c => c.kind === 'status');
    const n = items.length || 1, money = cfg.cols.find(c => c.sum);
    let acc = 0;
    const segs = sc.opts.map(o => { const k = qCount(items, sc, o.id), a0 = acc; acc += k / n * 360; return k ? `var(--q-${o.color}) ${a0}deg ${acc}deg` : ''; }).filter(Boolean);
    const rows = sc.opts.map(o => ({ o, k: qCount(items, sc, o.id), v: money ? sum(items.filter(it => qVal(sc, it) === o.id), it => qVal(money, it)) : 0 }));
    const maxK = Math.max(1, ...rows.map(r => r.k)), maxV = Math.max(1, ...rows.map(r => r.v));
    return `<div class="qchart">
    <section class="qch-card"><h3>${sc.l}: distribuição</h3>
      <div class="qdonut-w"><div class="qdonut" style="background:${items.length ? `conic-gradient(${segs.join(',')})` : 'var(--bg-hover)'}"><div><b>${items.length}</b><small>itens</small></div></div>
      <div class="qdonut-leg">${rows.map(r => `<div><i class="dot c-${r.o.color}"></i><span>${esc(r.o.name)}</span><b>${r.k}</b><small>${items.length ? Math.round(r.k / items.length * 100) : 0}%</small></div>`).join('')}</div></div></section>
    <section class="qch-card"><h3>${money ? `${money.l} por ${sc.l.toLowerCase()}` : `Itens por ${sc.l.toLowerCase()}`}</h3>
      <div class="qbars">${rows.map(r => `<div class="qbar-r"><span class="qbar-l">${esc(r.o.name)}</span><span class="qbar-t"><i class="c-${r.o.color}" style="width:${Math.max(r.k ? 3 : 0, (money ? r.v / maxV : r.k / maxK) * 100)}%"></i></span><b>${money ? brl(r.v) : r.k}</b></div>`).join('')}</div></section>
  </div>`;
}
function quadro(cfg) {
    QCUR = cfg.type;
    const S = qs(cfg.type);
    if (!S.closed)
        S.closed = Object.fromEntries((cfg.closedDefault || []).map(id => [id, true]));
    const views0 = ['table', ...(cfg.kanban ? ['kanban'] : []), ...(cfg.dateKey ? ['calendar'] : []), 'chart'];
    const view = views0.includes(S.view) ? S.view : 'table';
    const { items, gcol, nFilt } = qItems(cfg);
    const sel = qSel(cfg.type);
    [...sel].forEach(id => { if (!(db[cfg.type] || []).some(x => x.id === id))
        sel.delete(id); });
    const tpl = `40px minmax(210px, 2.4fr) ${cfg.cols.map(c => c.w).join(' ')}`;
    const qmin = 40 + 210 + cfg.cols.reduce((a, c) => a + (Number((c.w.match(/(\d+)px/) || [])[1]) || 100), 0);
    const head = (g, list) => {
        const on = list.length && list.every(it => sel.has(it.id)), some = list.some(it => sel.has(it.id));
        return `<div class="qrow qth"><div class="qc qc-sel"><button class="check ${on ? 'on' : some ? 'some' : ''}" data-act="q-selg" data-type="${cfg.type}" data-g="${esc(g.id)}" aria-label="Selecionar o grupo"></button></div><div class="qc qc-name">${cfg.nameL || 'Item'}</div>${cfg.cols.map(c => `<div class="qc qc-${c.kind}">${c.l}</div>`).join('')}</div>`;
    };
    const row = it => {
        const on = sel.has(it.id), nu = cfg.updates ? (it.updates || []).length : 0;
        return `<div class="qrow ${cfg.rowCls ? cfg.rowCls(it) : ''} ${on ? 'sel' : ''}">
    <div class="qc qc-sel"><button class="check ${on ? 'on' : ''}" data-act="q-sel" data-type="${cfg.type}" data-id="${it.id}" aria-label="Selecionar"></button></div>
    <div class="qc qc-name" ${cfg.open(it)}><span class="qname">${esc(cfg.name(it))}</span>${cfg.nameSub && cfg.nameSub(it) ? `<span class="qname-sub">${esc(cfg.nameSub(it))}</span>` : ''}
      <span class="qnm-act">${cfg.nameKey ? `<button class="qnm-b" data-act="q-rename" data-type="${cfg.type}" data-id="${it.id}" title="Renomear" aria-label="Renomear">${ic('pencil', 13)}</button>` : ''}
      ${cfg.updates ? `<span class="qupd-b ${nu ? 'has' : ''}" title="Atualizações">${ic('bubble', 15)}${nu ? `<b>${nu}</b>` : ''}</span>` : `<span class="qopen">${ic('arrowRight', 13)}</span>`}</span></div>
    ${cfg.cols.map(c => `<div class="qc qc-${c.kind} ${c.edit ? 'qc-ed' : ''}" data-l="${esc(c.l)}" ${c.edit ? `data-act="q-edit" data-type="${cfg.type}" data-id="${it.id}" data-k="${c.k}"` : ''}>${qCell(c, it)}</div>`).join('')}</div>`;
    };
    let body;
    if (view === 'kanban')
        body = cfg.kanban(items);
    else if (view === 'calendar')
        body = qCalendar(cfg, items);
    else if (view === 'chart')
        body = qChart(cfg, items);
    else {
        let shown = 0;
        const lim = cfg.limit || 1e9;
        const groups = qGroups(cfg, items);
        const statusCol = cfg.cols.find(c => c.kind === 'status');
        body = groups.map(g => {
            const closed = !!S.closed[g.id];
            const list = qSorted(cfg, g.items);
            const vis = list.slice(0, Math.max(0, lim - shown));
            shown += vis.length;
            const foot = `<div class="qrow qfoot"><div class="qc"></div><div class="qc qc-name"></div>${cfg.cols.map(c => `<div class="qc qc-${c.kind}">${c.kind === 'status' && c === statusCol ? qBattery(list, c) : c.sum ? `<span class="qsum">${brl(sum(list, it => qVal(c, it)))}<small>soma</small></span>` : ''}</div>`).join('')}</div>`;
            return `<section class="qgrp c-${g.color} ${closed ? 'closed' : ''}">
        <div class="qgrp-h"><button class="qgrp-tog" data-act="q-grp" data-type="${cfg.type}" data-g="${esc(g.id)}" aria-label="${closed ? 'Abrir' : 'Recolher'} grupo">${ic(closed ? 'chevR' : 'chevD', 18)}</button>
          <span class="qgrp-name" data-act="q-grp" data-type="${cfg.type}" data-g="${esc(g.id)}">${esc(g.name)}</span><span class="qgrp-n">${list.length} ${list.length === 1 ? 'item' : 'itens'}</span>
          ${closed ? `${statusCol ? qBattery(list, statusCol) : ''}${cfg.cols.filter(c => c.sum).slice(0, 1).map(c => `<span class="qgrp-sum">${brl(sum(list, it => qVal(c, it)))}</span>`).join('')}` : ''}</div>
        ${closed ? '' : `<div class="qscroll"><div class="qtbl" style="--qcols:${tpl};--qmin:${qmin}px">${head(g, list)}${vis.map(row).join('')}
          ${list.length > vis.length ? `<div class="qrow qmore"><button class="link" data-act="more">Carregar mais (${list.length - vis.length})</button></div>` : ''}
          ${cfg.add && g.add !== null ? `<form class="qrow qadd" data-form="qadd" data-type="${cfg.type}" data-g="${esc(g.id)}"><div class="qc"></div><div class="qc qc-name"><input name="t" placeholder="+ Adicionar item" autocomplete="off" aria-label="Adicionar item em ${esc(g.name)}"></div></form>` : ''}
          ${foot}</div></div>`}
      </section>`;
        }).join('') || empty('inbox', 'Nada por aqui ainda.');
    }
    const statusCols = cfg.cols.filter(c => c.kind === 'status');
    const vb = (v, i, l) => `<button class="qview ${view === v ? 'on' : ''}" data-act="q-view" data-type="${cfg.type}" data-v="${v}">${ic(i, 15)}${l}</button>`;
    const views = `<div class="qviews">${vb('table', 'table', 'Tabela principal')}${cfg.kanban ? vb('kanban', 'columns', 'Kanban') : ''}${cfg.dateKey ? vb('calendar', 'calendar', 'Calendário') : ''}${vb('chart', 'pie', 'Gráfico')}</div>`;
    const tools = `<div class="qtools">${cfg.newBtn}${searchBox(cfg.qKey, cfg.qPh)}
    ${gcol ? `<button class="qtool ${nFilt ? 'on' : ''}" data-act="q-filter" data-type="${cfg.type}">${ic('funnel', 15)}Filtro${nFilt ? ` <b>${nFilt}</b>` : ''}</button>` : ''}
    ${view === 'table' ? `<button class="qtool ${S.sort ? 'on' : ''}" data-act="q-sort" data-type="${cfg.type}">${ic('sortI', 15)}Ordenar</button>` : ''}
    ${view === 'table' && (statusCols.length > 1 || cfg.custom) ? `<button class="qtool" data-act="q-group" data-type="${cfg.type}">${ic('groupI', 15)}Agrupar</button>` : ''}
    ${cfg.tools || ''}</div>`;
    const nSel = cfg.type === 'clients' ? 0 : sel.size, pc = cfg.cols.find(c => c.kind === 'status');
    const bulk = nSel ? `<div class="qbulk" role="toolbar"><span class="qbulk-n">${nSel}</span><span class="qbulk-l">${nSel === 1 ? 'item selecionado' : 'itens selecionados'}</span>
    ${pc ? `<button class="qbulk-b" data-act="q-bulk-st" data-type="${cfg.type}">${ic('status', 17)}<span>${pc.l}</span></button>` : ''}
    <button class="qbulk-b" data-act="q-bulk-del" data-type="${cfg.type}">${ic('trash', 17)}<span>Excluir</span></button>
    <button class="qbulk-x" data-act="q-bulk-clear" data-type="${cfg.type}" aria-label="Limpar seleção">${ic('x', 18)}</button></div>` : '';
    return `<div class="page qpage">
    <div class="qhead"><div class="qhead-l"><span class="qhead-ico">${ic('board', 20)}</span><div><h1 class="page-title">${cfg.title}</h1>${cfg.sub ? `<p class="page-sub">${cfg.sub}</p>` : ''}</div></div><div class="qhead-r">${cfg.extraHead || ''}</div></div>
    ${views}${cfg.top || ''}${tools}${view === 'table' || view === 'kanban' ? qSummary(cfg, items) : ''}
    <div class="qbody ${view}">${body}</div>${bulk}</div>`;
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
        if (v && !a.dataset.quiet) {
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
        name: d => d.title || 'Sem título', nameKey: 'title', updates: true, dateKey: 'close', open: d => `data-act="edit" data-type="deals" data-id="${d.id}"`,
        cols: [
            { k: 'stage', l: 'Etapa', w: '150px', kind: 'status', opts: qStageOpts, set: (d, v) => { setDealStage(d, v); save(); render(); } },
            { k: 'clientId', l: 'Cliente', w: 'minmax(140px, 1.2fr)', kind: 'client', edit: 'client' },
            { k: 'value', l: 'Valor', w: '120px', kind: 'money', sum: true, edit: 'money' },
            { k: 'prob', l: 'Prob.', w: '80px', kind: 'pct', get: d => Number(d.prob) || 0, edit: 'num', setv: (d, v) => { d.prob = Math.max(0, Math.min(100, Number(v) || 0)); } },
            { k: 'close', l: 'Previsão', w: '120px', kind: 'date', edit: 'date', late: d => !['ganho', 'perdido'].includes(d.stage) && d.close && d.close < today() },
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
        type: 'clients', title: 'Prospecção', sub: 'Contatos chegando do seu scraper — aborde, qualifique e converta.', all: rows, nameL: 'Contato', nameKey: 'company',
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
        name: t => t.title, nameKey: 'title', updates: true, dateKey: 'due', open: t => `data-act="edit" data-type="tasks" data-id="${t.id}"`, rowCls: t => t.done ? 'done' : '',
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
            { k: 'clientId', l: 'Cliente', w: 'minmax(140px, 1.2fr)', kind: 'client', edit: 'client' },
            { k: 'due', l: 'Prazo', w: '120px', kind: 'date', edit: 'date', late: t => !t.done && t.due && t.due < t0 },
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
        { k: 'status', l: 'Status', w: '140px', kind: 'status', opts: PROJECT_STATUS.map(s => ({ id: s.id, name: s.name, color: s.color })), set: setStatus },
        { k: 'clientId', l: 'Cliente', w: 'minmax(140px, 1.2fr)', kind: 'client', edit: 'client' },
        { k: 'progress', l: 'Progresso', w: '120px', kind: 'progress', edit: 'num', setv: (p, v) => { p.progress = Math.max(0, Math.min(100, Number(v) || 0)); } },
        { k: 'deadline', l: 'Prazo', w: '110px', kind: 'date', edit: 'date', late: p => p.status !== 'Entregue' && p.deadline && p.deadline < today() },
        { k: 'value', l: 'Valor', w: '110px', kind: 'money', sum: true, edit: 'money' },
    ];
    if (hasStages)
        cols.splice(2, 0, { k: 'etapa', l: 'Etapa atual', w: '120px', kind: 'html', get: p => p.stages ? `<span class="qtxt">${esc(projectStage(p))}</span>` : '' }, { k: 'horas', l: 'Horas', w: '80px', kind: 'html', get: p => { const m = p.stages ? projMinutes(p) : 0; return m ? `${fmtHM(m)}${p.timerStart ? ` <span class="pj-live">${ic('timer', 12)}</span>` : ''}` : ''; } });
    return {
        type: 'projects', title: 'Projetos', sub: `${active.length} em andamento · ${brl(sum(active, 'value'))} em produção`, all: items, nameL: 'Projeto',
        name: p => p.name, nameKey: 'name', dateKey: 'deadline', nameSub: p => p.type || '', open: p => `data-act="edit" data-type="projects" data-id="${p.id}"`,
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
        name: p => p.title || 'Sem título', nameKey: 'title', dateKey: 'validUntil', nameSub: p => pnum(p), open: p => `data-act="proposal" data-id="${p.id}"`,
        cols: [
            { k: 'status', l: 'Status', w: '130px', kind: 'status', opts: Object.entries(PROPOSAL_STATUS).map(([k, c]) => ({ id: k, name: k, color: c })),
                set: (p, v) => { p.status = v; onProposalStatus(p); save(); render(); } },
            { k: 'clientId', l: 'Cliente', w: 'minmax(140px, 1.2fr)', kind: 'client', edit: 'client' },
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
/* ---------------- seleção, edição na célula, calendário, massa ---------------- */
const qGroupIds = (type, gid) => { const cfg = QCFG[type](); const g = qGroups(cfg, qItems(cfg).items).find(x => x.id === gid); return g ? g.items.map(it => it.id) : []; };
function qCommit(type, id, k, raw) {
    const cfg = QCFG[type](), col = cfg.cols.find(c => c.k === k), it = qItem(type, id);
    if (!col || !it)
        return render();
    let v = raw;
    if (col.edit === 'money' || col.edit === 'num')
        v = raw === '' ? 0 : Number(String(raw).replace(',', '.')) || 0;
    if (col.setv)
        col.setv(it, v);
    else
        it[col.k] = v;
    if (type === 'projects' && k === 'progress' && it.progress >= 100 && it.status !== 'Entregue')
        toast('Progresso em 100% — marque como Entregue pelo status');
    save();
    render();
}
Object.assign(ACTIONS, {
    'q-sel': a => { const S = qSel(a.dataset.type), id = a.dataset.id; S.has(id) ? S.delete(id) : S.add(id); render(); },
    'q-selg': a => { const S = qSel(a.dataset.type), ids = qGroupIds(a.dataset.type, a.dataset.g), all = ids.length && ids.every(i => S.has(i)); ids.forEach(i => all ? S.delete(i) : S.add(i)); render(); },
    'q-bulk-clear': a => { qSel(a.dataset.type).clear(); render(); },
    'q-bulk-del': a => {
        const type = a.dataset.type, ids = new Set(qSel(type)), n = ids.size;
        if (!n)
            return;
        const go2 = () => { db[type] = db[type].filter(x => !ids.has(x.id)); };
        if (typeof undoable === 'function')
            undoable(`${n} ${n === 1 ? 'item excluído' : 'itens excluídos'}`, go2);
        else {
            if (!confirm(`Excluir ${n} itens?`))
                return;
            go2();
            save();
        }
        qSel(type).clear();
        render();
    },
    'q-bulk-st': a => {
        const cfg = QCFG[a.dataset.type](), col = cfg.cols.find(c => c.kind === 'status');
        if (!col)
            return;
        const m = popover('qpop', `<div class="qpop-h">Mudar ${col.l.toLowerCase()} de ${qSel(cfg.type).size} itens</div><div class="qpop-st">${col.opts.map(o => `<button class="qpill c-${o.color}" data-act="q-bulk-set" data-type="${cfg.type}" data-v="${esc(o.id)}">${esc(o.name)}</button>`).join('')}</div>`, a);
        m.classList.add('qpop');
        const r = a.getBoundingClientRect();
        m.style.top = Math.max(8, r.top - m.offsetHeight - 8) + 'px';
    },
    'q-bulk-set': a => {
        const type = a.dataset.type, cfg = QCFG[type](), col = cfg.cols.find(c => c.kind === 'status'), v = a.dataset.v;
        qPopClose();
        if (!col)
            return;
        const ids = [...qSel(type)], _r = render;
        render = () => { }; // um único desenho no fim
        try {
            ids.forEach(id => { const it = qItem(type, id); if (it && qVal(col, it) !== v) {
                if (col.set)
                    col.set(it, v);
                else
                    it[col.k] = v;
            } });
        }
        finally {
            render = _r;
        }
        qSel(type).clear();
        save();
        render();
        toast(`${ids.length} ${ids.length === 1 ? 'item atualizado' : 'itens atualizados'}`);
    },
    'q-month': a => { const S = qs(a.dataset.type), d = Number(a.dataset.d); if (!d)
        S.month = today().slice(0, 7);
    else {
        const [y, m] = (S.month || today().slice(0, 7)).split('-').map(Number), x = new Date(y, m - 1 + d, 1);
        S.month = `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}`;
    } qsSave(); render(); },
    'q-edit': (a, e) => {
        if (a.querySelector('input, select'))
            return;
        const type = a.dataset.type, id = a.dataset.id, k = a.dataset.k, cfg = QCFG[type](), col = cfg.cols.find(c => c.k === k), it = qItem(type, id);
        if (!col || !it)
            return;
        const cur = col.get ? col.get(it) : it[k];
        let done = false;
        const fin = (v) => { if (done)
            return; done = true; if (v === undefined)
            render();
        else
            qCommit(type, id, k, v); };
        if (col.edit === 'client') {
            a.innerHTML = `<select class="qed-in">${optionList([['', '— Sem cliente —'], ...db.clients.filter(c => c.pstage === 'convertido' || ['Ativo', 'Recorrente'].includes(c.status) || c.id === cur).map(c => [c.id, c.company || c.name]), ...[['__all', 'Mostrar todos os contatos…']]], cur)}</select>`;
            const s2 = a.querySelector('select');
            s2.addEventListener('change', () => { if (s2.value === '__all') {
                s2.innerHTML = optionList([['', '— Sem cliente —'], ...db.clients.map(c => [c.id, c.company || c.name])], cur);
                return;
            } fin(s2.value); });
            s2.addEventListener('blur', () => setTimeout(() => fin(), 120));
            s2.focus();
            try {
                s2.showPicker?.();
            }
            catch (x) { /* sem suporte */ }
            return;
        }
        const tp = col.edit === 'date' ? 'date' : col.edit === 'text' ? 'text' : 'number';
        a.innerHTML = `<input class="qed-in" type="${tp}" ${tp === 'number' ? 'step="any" inputmode="decimal"' : ''} value="${esc(cur ?? '')}">`;
        const inp = a.querySelector('input');
        inp.focus();
        if (tp !== 'date')
            inp.select();
        inp.addEventListener('keydown', ev => { if (ev.key === 'Enter') {
            ev.preventDefault();
            fin(inp.value);
        } if (ev.key === 'Escape') {
            ev.stopPropagation();
            fin();
        } });
        inp.addEventListener('blur', () => fin(inp.value));
        if (tp === 'date')
            inp.addEventListener('change', () => { if (inp.value)
                fin(inp.value); });
    },
    'q-rename': a => {
        const type = a.dataset.type, id = a.dataset.id, cfg = QCFG[type](), it = qItem(type, id);
        if (!it || !cfg.nameKey)
            return;
        const cell = a.closest('.qc-name'), nm = cell.querySelector('.qname');
        nm.innerHTML = `<input class="qed-in qed-name" value="${esc(it[cfg.nameKey] || '')}">`;
        const inp = nm.querySelector('input');
        inp.focus();
        inp.select();
        ['click', 'mousedown'].forEach(evn => inp.addEventListener(evn, ev => ev.stopPropagation()));
        let done = false;
        const fin = (ok) => { if (done)
            return; done = true; const v = inp.value.trim(); if (ok && v && v !== it[cfg.nameKey]) {
            it[cfg.nameKey] = v;
            save();
        } render(); };
        inp.addEventListener('keydown', ev => { if (ev.key === 'Enter') {
            ev.preventDefault();
            fin(true);
        } if (ev.key === 'Escape') {
            ev.stopPropagation();
            fin(false);
        } });
        inp.addEventListener('blur', () => fin(true));
    },
});
// cliques dentro do campo de edição não reabrem nada
document.addEventListener('click', e => { if (e.target.classList?.contains('qed-in'))
    e.stopPropagation(); }, true);
/* ---------------- item em painel lateral + Atualizações ---------------- */
const Q_DRAWER = ['deals', 'tasks'];
const qUpdatesHtml = (type, it) => {
    const ups = it.updates || [], me = db.settings.userName || db.settings.company || 'Você';
    return `<section class="qupd-sec"><div class="qupd-tabs"><span class="on">${ic('bubble', 15)}Atualizações${ups.length ? ` <b>${ups.length}</b>` : ''}</span></div>
    <form class="qupd-form" data-form="qupd" data-type="${type}" data-id="${it.id}"><textarea name="t" rows="3" placeholder="Escreva uma atualização… (o que foi falado, próximo passo)"></textarea><div class="qupd-f"><span class="faint">Fica salva no histórico deste item</span><button class="btn primary sm">Atualizar</button></div></form>
    ${ups.length ? ups.map(u => `<article class="qupd"><div class="qupd-h">${avatar(me)}<b>${esc(me)}</b><time>${ago(u.at)}</time><button class="icon-btn" data-act="q-upd-del" data-type="${type}" data-id="${it.id}" data-u="${u.id}" title="Apagar" aria-label="Apagar atualização">${ic('trash', 14)}</button></div><p>${esc(u.text).replace(/\n/g, '<br>')}</p></article>`).join('')
        : `<div class="qupd-empty">${ic('bubble', 26)}<b>Nenhuma atualização ainda</b><span>Registre conversas, decisões e próximos passos — tudo fica aqui, em ordem.</span></div>`}
  </section>`;
};
function qDrawer(type, id) {
    const it = qItem(type, id), m = document.querySelector('#modalRoot .modal');
    if (!it || !m)
        return;
    m.classList.add('peek', 'qdrawer');
    m.parentElement.classList.add('ov-peek');
    if (!m.querySelector('.qupd-sec'))
        m.insertAdjacentHTML('beforeend', qUpdatesHtml(type, it));
}
const _qOpenForm = openForm;
openForm = function (type, id, defaults) {
    _qOpenForm(type, id, defaults);
    if (id && Q_DRAWER.includes(type))
        qDrawer(type, id);
};
FORMS.qupd = (f) => {
    const type = f.dataset.type, id = f.dataset.id, it = qItem(type, id), t = f.elements.t.value.trim();
    if (!it || !t)
        return;
    it.updates = [{ id: uid(), at: Date.now(), text: t }, ...(it.updates || [])];
    log('chat', `Atualização em ${it.title || it.name}`);
    save();
    const sec = f.closest('.qupd-sec');
    if (sec)
        sec.outerHTML = qUpdatesHtml(type, it);
    render();
};
ACTIONS['q-upd-del'] = a => {
    const it = qItem(a.dataset.type, a.dataset.id);
    if (!it)
        return;
    it.updates = (it.updates || []).filter(u => u.id !== a.dataset.u);
    save();
    const sec = a.closest('.qupd-sec');
    if (sec)
        sec.outerHTML = qUpdatesHtml(a.dataset.type, it);
    render();
};
/* ---------------- Ferramentas: Financeiro e Serviços como quadros ---------------- */
QCFG.finance = () => {
    const now = new Date(), fm = state.fm || (state.fm = { y: now.getFullYear(), m: now.getMonth() });
    const mk = `${fm.y}-${String(fm.m + 1).padStart(2, '0')}`, t0 = today();
    const late = (f) => isLate(f);
    const all = db.finance.filter(f => ((f.due || '').startsWith(mk) || late(f)) && matchQ('fin', f.desc, cname(f.clientId), f.category));
    const inMonth = db.finance.filter(f => (f.due || '').startsWith(mk));
    const recPrev = sum(inMonth.filter(f => f.kind !== 'out'), 'value'), recOk = sum(inMonth.filter(f => f.kind !== 'out' && isPaid(f)), 'value');
    const desp = sum(inMonth.filter(f => f.kind === 'out'), 'value'), despOk = sum(inMonth.filter(f => f.kind === 'out' && isPaid(f)), 'value');
    const mrr = sum(db.finance.filter(f => f.kind !== 'out' && String(f.recurring) === '1' && !f.spawned), 'value');
    const saldo = recOk - despOk, monthName = cap(new Date(fm.y, fm.m, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }));
    const groups = (items) => [
        { id: 'late', name: 'Atrasados', color: 'red', items: items.filter(late), add: null },
        { id: 'in', name: 'A receber', color: 'blue', items: items.filter(f => f.kind !== 'out' && !isPaid(f) && !late(f)), add: { kind: 'in' } },
        { id: 'out', name: 'A pagar', color: 'orange', items: items.filter(f => f.kind === 'out' && !isPaid(f) && !late(f)), add: { kind: 'out' } },
        { id: 'done', name: 'Pagos e recebidos', color: 'green', items: items.filter(isPaid), add: { kind: 'in', paid: '1' } },
    ];
    return {
        type: 'finance', title: 'Financeiro', sub: `Contas a receber e a pagar · recorrência ativa ${brl(mrr)}/mês`, all, nameL: 'Lançamento', nameKey: 'desc', dateKey: 'due', updates: true,
        name: f => f.desc || 'Sem descrição', nameSub: f => String(f.recurring) === '1' ? 'mensal' : '', open: f => `data-act="edit" data-type="finance" data-id="${f.id}"`,
        rowCls: f => isPaid(f) ? 'done-soft' : '',
        cols: [
            { k: 'sit', l: 'Situação', w: '130px', kind: 'status', get: f => isPaid(f) ? 'paid' : late(f) ? 'late' : 'open',
                opts: [{ id: 'open', name: 'Pendente', color: 'orange' }, { id: 'late', name: 'Atrasado', color: 'red' }, { id: 'paid', name: 'Pago', color: 'green' }],
                set: (f, v) => { if ((v === 'paid') !== isPaid(f))
                    togglePaid(f.id);
                else if (v === 'open' && late(f)) {
                    f.due = t0;
                    save();
                    render();
                } } },
            { k: 'kind', l: 'Tipo', w: '120px', kind: 'status', get: f => f.kind === 'out' ? 'out' : 'in',
                opts: [{ id: 'in', name: 'Receita', color: 'green' }, { id: 'out', name: 'Despesa', color: 'red' }], set: (f, v) => { f.kind = v; save(); render(); } },
            { k: 'value', l: 'Valor', w: '130px', kind: 'money', get: f => (f.kind === 'out' ? -1 : 1) * (Number(f.value) || 0), sum: true, edit: 'money', setv: (f, v) => { f.value = Math.abs(Number(v) || 0); } },
            { k: 'due', l: 'Vencimento', w: '120px', kind: 'date', edit: 'date', late: f => late(f) },
            { k: 'clientId', l: 'Cliente', w: 'minmax(140px, 1.2fr)', kind: 'client', edit: 'client' },
            { k: 'category', l: 'Categoria', w: '130px', kind: 'tag' },
            { k: 'pix', l: '', w: '56px', kind: 'html', get: f => typeof pixable === 'function' && pixable(f.id) ? pixBtn(f.id) : '' },
        ],
        groupBy: 'custom', custom: { l: 'Situação do mês', groups }, closedDefault: ['done'],
        add: (title, g) => { db.finance.push({ id: uid(), desc: title, kind: g.add?.kind || 'in', value: 0, due: (t0.startsWith(mk) ? t0 : mk + '-10'), paid: g.add?.paid || '0', paidAt: g.add?.paid === '1' ? t0 : '', category: g.add?.kind === 'out' ? 'Outros' : 'Projeto', recurring: '0', clientId: '', createdAt: t0 }); log('dollar', 'Novo lançamento: ' + title); },
        newBtn: qNew('Nova receita', 'data-act="new" data-type="finance" data-k="kind" data-v="in"') + `<button class="btn qnew" data-act="new" data-type="finance" data-k="kind" data-v="out">${ic('minus', 15)}<span>Despesa</span></button>`,
        qKey: 'fin', qPh: 'Buscar lançamento',
        top: `<div class="qmonth"><button class="icon-btn" data-act="fin-move" data-v="-1" aria-label="Mês anterior">${ic('chevL', 18)}</button><h3>${monthName}</h3>
        <button class="icon-btn" data-act="fin-move" data-v="1" aria-label="Próximo mês">${ic('chevR', 18)}</button><button class="btn sm" data-act="fin-today">Mês atual</button></div>
      <div class="qsumm qkpis">
        <div class="qsumm-card qk c-blue"><small>Receita prevista</small><b>${brl(recPrev)}</b><span>${brl(recPrev - recOk)} a receber</span></div>
        <div class="qsumm-card qk c-green"><small>Recebido</small><b>${brl(recOk)}</b><span>${recPrev ? Math.round(recOk / recPrev * 100) + '% do previsto' : 'nada previsto'}</span></div>
        <div class="qsumm-card qk c-red"><small>Despesas</small><b>${brl(desp)}</b><span>${brl(desp - despOk)} a pagar</span></div>
        <div class="qsumm-card qk c-${saldo >= 0 ? 'purple' : 'orange'}"><small>Caixa do mês</small><b>${brl(saldo)}</b><span>recebido − pago</span></div>
      </div>`,
    };
};
QCFG.services = () => {
    const stats = typeof svcStats === 'function' ? svcStats() : {};
    const all = db.services.filter(s => matchQ('svc', s.name, s.desc, s.category));
    return {
        type: 'services', title: 'Serviços', sub: 'Seu catálogo — usado para montar propostas em segundos.', all, nameL: 'Serviço', nameKey: 'name',
        name: s => s.name, nameSub: s => s.desc || '', open: s => `data-act="edit" data-type="services" data-id="${s.id}"`,
        cols: [
            { k: 'category', l: 'Categoria', w: '130px', kind: 'status', opts: Object.entries(CATEGORY).map(([k, c]) => ({ id: k, name: k, color: c })), set: (s, v) => { s.category = v; save(); render(); } },
            { k: 'recurring', l: 'Cobrança', w: '150px', kind: 'status', get: s => isRec(s) ? '1' : '0', opts: [{ id: '0', name: 'Pagamento único', color: 'blue' }, { id: '1', name: 'Mensal', color: 'purple' }], set: (s, v) => { s.recurring = v; save(); render(); } },
            { k: 'price', l: 'Preço base', w: '130px', kind: 'money', edit: 'money' },
            { k: 'sold', l: 'Vendido', w: '100px', kind: 'html', get: s => { const st = stats[s.id] || {}; return st.sold ? `<b>${st.sold}x</b>` : '<span class="faint">—</span>'; } },
            { k: 'rev', l: 'Faturado', w: '130px', kind: 'money', get: s => (stats[s.id] || {}).revenue || 0, sum: true },
            { k: 'quoted', l: 'Em propostas', w: '120px', kind: 'html', get: s => { const q = (stats[s.id] || {}).quoted || 0; return q ? String(q) : '<span class="faint">—</span>'; } },
        ],
        groupBy: 'category',
        add: (title, g) => { db.services.push({ id: uid(), name: title, category: g.id, price: 0, recurring: '0', desc: '' }); log('grid', 'Novo serviço: ' + title); },
        newBtn: qNew('Novo serviço', 'data-act="new" data-type="services"'), qKey: 'svc', qPh: 'Buscar serviço',
    };
};
VIEWS.finance = () => quadro(QCFG.finance());
VIEWS.services = () => quadro(QCFG.services());
Q_DRAWER.push('finance');
/* ---------------- demais Ferramentas: cabeçalho com ícone, como os quadros ---------------- */
const Q_TOOL_ICON = { agenda: 'calendar', mapa: 'map', relatorios: 'chart', docs: 'book', suporte: 'headset', settings: 'settings', profile: 'user' };
Object.entries(Q_TOOL_ICON).forEach(([v, icon]) => {
    const orig = VIEWS[v];
    if (typeof orig !== 'function')
        return;
    VIEWS[v] = (...args) => {
        const html = orig(...args);
        if (v === 'docs' && state.arg)
            return html; // editor de página: sem cabeçalho extra
        const i = html.indexOf('<h1 class="page-title">');
        if (i < 0)
            return html;
        return html.slice(0, i) + `<span class="qhead-ico qtool-ico">${ic(icon, 20)}</span>` + html.slice(i);
    };
});

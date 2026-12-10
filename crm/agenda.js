'use strict';
/* =========================================================
   Agenda: compromissos + tudo que tem data no CRM
   (tarefas, previsões de fechamento, entregas, contas).
   Visões: Mês e Semana (grade de horários).
   ========================================================= */
const EVENT_TYPES = { 'Reunião': 'purple', 'Ligação': 'blue', 'Follow-up': 'orange', 'Entrega': 'green', 'Outro': 'gray' };
SCHEMAS.events = {
    title: 'Compromisso', icon: 'calendar',
    fields: [
        { k: 'title', l: 'Título', req: 1, full: 1 },
        { k: 'date', l: 'Data', t: 'date', req: 1 }, { k: 'type', l: 'Tipo', t: 'select', o: Object.keys(EVENT_TYPES) },
        { k: 'time', l: 'Início', t: 'time' }, { k: 'end', l: 'Término', t: 'time' },
        { k: 'clientId', l: 'Contato / cliente', t: 'client', full: 1 },
        { k: 'link', l: 'Local ou link da chamada', full: 1 },
        { k: 'notes', l: 'Pauta / notas', t: 'textarea' },
    ],
    defaults: () => ({ date: state.calDay || today(), time: '10:00', type: 'Reunião' }),
};
function calItems() {
    const out = [];
    db.events.forEach(e => out.push({ date: e.date, time: e.time || '', end: e.end || '', title: e.title, color: EVENT_TYPES[e.type] || 'gray', kind: e.type || 'Compromisso', sub: cname(e.clientId), act: `data-act="edit" data-type="events" data-id="${e.id}"` }));
    db.tasks.filter(t => t.due && !t.done).forEach(t => out.push({ date: t.due, title: t.title, color: 'yellow', kind: 'Tarefa', sub: cname(t.clientId), act: `data-act="edit" data-type="tasks" data-id="${t.id}"` }));
    db.deals.filter(d => d.close && !['ganho', 'perdido'].includes(d.stage)).forEach(d => out.push({ date: d.close, title: d.title, color: 'brown', kind: 'Previsão de fechamento', sub: cname(d.clientId), act: `data-act="edit" data-type="deals" data-id="${d.id}"` }));
    db.projects.filter(p => p.deadline && p.status !== 'Entregue').forEach(p => out.push({ date: p.deadline, title: 'Entrega · ' + p.name, color: 'pink', kind: 'Prazo de projeto', sub: cname(p.clientId), act: `data-act="edit" data-type="projects" data-id="${p.id}"` }));
    db.finance.filter(f => f.due && String(f.paid) !== '1').forEach(f => out.push({ date: f.due, title: (f.kind === 'out' ? 'Pagar · ' : 'Receber · ') + f.desc, color: f.kind === 'out' ? 'red' : 'green', kind: brl(f.value), sub: cname(f.clientId), act: `data-act="edit" data-type="finance" data-id="${f.id}"` }));
    return out.sort((a, b) => (a.date + (a.time || '99')).localeCompare(b.date + (b.time || '99')));
}
// linha compacta (usada no Início e no painel do contato)
const evRow = (i, withDate) => `<div class="ev c-${i.color}" ${i.act}><span class="ev-bar"></span><div class="ev-body">
  <div class="ev-t">${esc(i.title)}</div>
  <div class="ev-s">${withDate ? (i.date === today() ? 'Hoje' : fmtDate(i.date)) + ' · ' : ''}${i.time ? i.time + ' · ' : ''}${esc(i.kind)}${i.sub ? ' · ' + esc(i.sub) : ''}</div></div></div>`;
/* ---------- utilidades de calendário ---------- */
const WD = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
const HOUR0 = 7, HOUR1 = 22, HH = 52; // grade da semana: 7h–22h, 52px por hora
const p2 = n => String(n).padStart(2, '0');
const dt = k => new Date(k + 'T12:00:00');
const tmin = t => { const m = /^(\d{1,2}):(\d{2})/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : null; };
const monday = k => { const d = dt(k); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; };
const shiftDay = (k, n) => { const d = dt(k); d.setDate(d.getDate() + n); return iso(d); };
const dayName = k => k === today() ? 'Hoje' : k === shiftDay(today(), 1) ? 'Amanhã' : k === shiftDay(today(), -1) ? 'Ontem'
    : cap(dt(k).toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, ''));
const calMode = () => matchMedia('(max-width: 860px)').matches ? 'month' : (state.calView || 'month');
const chip = i => `<div class="cal-chip c-${i.color}" ${i.act} title="${esc(i.title)}"><span>${i.time ? `<b>${i.time}</b>` : ''}${esc(i.title)}</span></div>`;
const dayItem = i => `<div class="dv c-${i.color}" ${i.act}>
  <div class="dv-time">${i.time ? `<b>${i.time}</b>${i.end ? `<span>${i.end}</span>` : ''}` : '<span>Dia todo</span>'}</div>
  <div class="dv-card"><b>${esc(i.title)}</b><span>${esc(i.kind)}${i.sub ? ' · ' + esc(i.sub) : ''}</span></div></div>`;
/* ---------- visão Mês ---------- */
function monthGrid(cal, sel, byDate) {
    const first = new Date(cal.y, cal.m, 1);
    const start = new Date(first);
    start.setDate(1 - ((first.getDay() + 6) % 7));
    const cells = Array.from({ length: 42 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
    const count = cells[35].getMonth() !== cal.m ? 35 : 42;
    return `<div class="cal">
    <div class="cal-head">${WD.map((d, i) => `<div class="${i > 4 ? 'we' : ''}">${d}</div>`).join('')}</div>
    <div class="cal-grid">${cells.slice(0, count).map((d, idx) => {
        const k = iso(d), its = byDate[k] || [];
        const cls = [d.getMonth() !== cal.m && 'out', k === today() && 'today', k === sel && 'sel', idx % 7 > 4 && 'we'].filter(Boolean).join(' ');
        return `<div class="cal-cell ${cls}" data-act="cal-day" data-v="${k}">
        <div class="cal-top"><span class="cal-num">${d.getDate()}</span>${d.getDate() === 1 ? `<span class="cal-mon">${d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}</span>` : ''}
          <button class="cal-add" data-act="cal-new" data-d="${k}" title="Novo compromisso" aria-label="Novo compromisso">${ic('plus', 13)}</button></div>
        <div class="cal-items">${its.slice(0, 3).map(chip).join('')}${its.length > 3 ? `<div class="cal-more">+${its.length - 3} mais</div>` : ''}</div>
        <div class="cal-dots">${its.slice(0, 4).map(i => `<i class="dot c-${i.color}"></i>`).join('')}</div>
      </div>`;
    }).join('')}</div>
  </div>`;
}
/* ---------- visão Semana ---------- */
function weekGrid(sel, byDate) {
    const m = monday(sel);
    const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(m); d.setDate(m.getDate() + i); return iso(d); });
    const hours = Array.from({ length: HOUR1 - HOUR0 }, (_, i) => HOUR0 + i);
    const n = new Date(), nowMin = n.getHours() * 60 + n.getMinutes();
    const col = k => {
        const timed = (byDate[k] || []).filter(i => tmin(i.time) !== null)
            .map(i => { const s = Math.max(HOUR0 * 60, tmin(i.time)), e = Math.max(s + 25, tmin(i.end) || s + 60); return { ...i, s, e: Math.min(e, HOUR1 * 60) }; })
            .sort((a, b) => a.s - b.s);
        // divide lado a lado só dentro de cada grupo de horários sobrepostos
        let group = [], lanes = [], gEnd = -1;
        const close = () => group.forEach(ev => { ev.nl = lanes.length; });
        timed.forEach(ev => {
            if (ev.s >= gEnd) {
                close();
                group = [];
                lanes = [];
            }
            let l = lanes.findIndex(end => end <= ev.s);
            if (l < 0) {
                l = lanes.length;
                lanes.push(0);
            }
            lanes[l] = ev.e;
            ev.lane = l;
            group.push(ev);
            gEnd = Math.max(gEnd, ev.e);
        });
        close();
        return `<div class="wk-col ${k === today() ? 'today' : ''} ${k === sel ? 'sel' : ''}">
      ${hours.map(h => `<div class="wk-slot" data-act="cal-new" data-d="${k}" data-t="${p2(h)}:00" title="Novo compromisso ${p2(h)}:00"></div>`).join('')}
      ${timed.map(ev => `<div class="wk-ev c-${ev.color}" ${ev.act} style="top:${((ev.s - HOUR0 * 60) / 60) * HH + 1}px;height:${((ev.e - ev.s) / 60) * HH - 3}px;left:calc(${(ev.lane / ev.nl) * 100}% + 3px);width:calc(${100 / ev.nl}% - 6px)">
        <b>${esc(ev.title)}</b><span>${ev.time}${ev.end ? '–' + ev.end : ''}${ev.sub ? ' · ' + esc(ev.sub) : ''}</span></div>`).join('')}
      ${k === today() && nowMin >= HOUR0 * 60 && nowMin <= HOUR1 * 60 ? `<div class="wk-now" style="top:${((nowMin - HOUR0 * 60) / 60) * HH}px"></div>` : ''}
    </div>`;
    };
    return `<div class="wk">
    <div class="wk-head"><div class="wk-gut"></div>${days.map((k, i) => `<div class="wk-day ${k === today() ? 'today' : ''} ${k === sel ? 'sel' : ''}" data-act="cal-day" data-v="${k}"><span>${WD[i]}</span><b>${dt(k).getDate()}</b></div>`).join('')}</div>
    <div class="wk-allday"><div class="wk-gut">Dia todo</div>${days.map(k => `<div class="wk-ad">${(byDate[k] || []).filter(i => tmin(i.time) === null).map(chip).join('')}</div>`).join('')}</div>
    <div class="wk-scroll"><div class="wk-body" style="height:${hours.length * HH}px">
      <div class="wk-gut wk-hours">${hours.map(h => `<div class="wk-h"><span>${p2(h)}:00</span></div>`).join('')}</div>
      ${days.map(col).join('')}
    </div></div>
  </div>`;
}
VIEWS.agenda = () => {
    const now = new Date();
    const cal = state.cal || (state.cal = { y: now.getFullYear(), m: now.getMonth() });
    const sel = state.calDay || today();
    const mode = calMode();
    const items = calItems(), byDate = {};
    items.forEach(i => (byDate[i.date] = byDate[i.date] || []).push(i));
    let title;
    if (mode === 'week') {
        const a = monday(sel), b = new Date(a);
        b.setDate(a.getDate() + 6);
        const mon = d => d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');
        title = a.getMonth() === b.getMonth() ? `${a.getDate()} – ${b.getDate()} de ${mon(b)} ${b.getFullYear()}` : `${a.getDate()} ${mon(a)} – ${b.getDate()} ${mon(b)} ${b.getFullYear()}`;
    }
    else
        title = cap(new Date(cal.y, cal.m, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }));
    const dayItems = byDate[sel] || [];
    const upcoming = items.filter(i => i.date > sel && i.date <= shiftDay(sel, 21));
    const groups = [];
    upcoming.forEach(i => { const g = groups[groups.length - 1]; if (g && g.k === i.date)
        g.list.push(i);
    else
        groups.push({ k: i.date, list: [i] }); });
    const sd = dt(sel);
    const legend = [['Compromisso', 'purple'], ['Tarefa', 'yellow'], ['Fechamento', 'brown'], ['Entrega', 'pink'], ['A receber', 'green'], ['A pagar', 'red']];
    return `<div class="page wide agenda">
    ${pageHead('Agenda', 'Reuniões, follow-ups, prazos, fechamentos e contas num só calendário.', btnI('plus', 'Novo compromisso', `data-act="cal-new" data-d="${sel}"`, 'primary'))}
    <div class="cal-bar">
      <div class="cal-nav">
        <h2>${title}</h2>
        <div class="cal-arrows">
          <button class="icon-btn" data-act="cal-move" data-v="-1" aria-label="Anterior">${ic('chevL', 17)}</button>
          <button class="btn sm cal-today" data-act="cal-today">Hoje</button>
          <button class="icon-btn" data-act="cal-move" data-v="1" aria-label="Próximo">${ic('chevR', 17)}</button>
        </div>
      </div>
      <div class="seg cal-mode"><button class="${mode === 'month' ? 'on' : ''}" data-act="cal-view" data-v="month">Mês</button><button class="${mode === 'week' ? 'on' : ''}" data-act="cal-view" data-v="week">Semana</button></div>
    </div>
    <div class="cal-wrap">
      <div class="cal-main">
        ${mode === 'week' ? weekGrid(sel, byDate) : monthGrid(cal, sel, byDate)}
        <div class="cal-legend">${legend.map(([l, c]) => `<span class="c-${c}"><i class="dot"></i>${l}</span>`).join('')}</div>
      </div>
      <aside class="cal-side">
        <div class="day-head">
          <div class="day-big ${sel === today() ? 'today' : ''}"><span>${sd.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}</span><b>${sd.getDate()}</b></div>
          <div class="day-info"><b>${cap(sd.toLocaleDateString('pt-BR', { weekday: 'long' }))}</b><span>${sd.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })}</span></div>
          <button class="icon-btn day-add" data-act="cal-new" data-d="${sel}" title="Agendar neste dia" aria-label="Agendar neste dia">${ic('plus', 17)}</button>
        </div>
        ${dayItems.length ? `<div class="dv-list">${dayItems.map(dayItem).join('')}</div>`
        : `<div class="day-empty"><span class="day-empty-ico">${ic('calendar', 20)}</span><b>Dia livre</b><span>Nada marcado para este dia.</span>${btnI('plus', 'Agendar', `data-act="cal-new" data-d="${sel}"`, 'sm')}</div>`}
        <div class="up-h">Próximos dias</div>
        ${groups.length ? groups.map(g => `<div class="up-g"><div class="up-d">${dayName(g.k)}</div>${g.list.map(i => evRow(i)).join('')}</div>`).join('')
        : '<div class="faint cal-none">Nada nas próximas 3 semanas.</div>'}
      </aside>
    </div>
  </div>`;
};
/* ---------- ações ---------- */
const syncCalMonth = k => { const d = dt(k); state.cal = { y: d.getFullYear(), m: d.getMonth() }; };
ACTIONS['cal-move'] = a => {
    const dir = Number(a.dataset.v);
    if (calMode() === 'week') {
        state.calDay = shiftDay(state.calDay || today(), 7 * dir);
        syncCalMonth(state.calDay);
    }
    else {
        const c = state.cal, d = new Date(c.y, c.m + dir, 1);
        state.cal = { y: d.getFullYear(), m: d.getMonth() };
    }
    render();
};
ACTIONS['cal-today'] = () => { state.calDay = today(); syncCalMonth(today()); render(); };
ACTIONS['cal-view'] = a => { state.calView = a.dataset.v; syncCalMonth(state.calDay || today()); render(); };
ACTIONS['cal-day'] = a => {
    state.calDay = a.dataset.v;
    render();
    if (matchMedia('(max-width: 860px)').matches)
        $('.cal-side')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
};
ACTIONS['cal-new'] = a => {
    const date = a.dataset.d || state.calDay || today();
    state.calDay = date;
    openForm('events', null, { date, time: a.dataset.t || '10:00', ...(a.dataset.t ? { end: p2(Math.min(23, +a.dataset.t.slice(0, 2) + 1)) + ':00' } : {}) });
};
/* ---------- integrações ---------- */
DASH.push(() => {
    const its = calItems().filter(i => i.date >= today() && i.date <= addDays(3)).slice(0, 6);
    return `<section class="block"><div class="block-h"><h3>Agenda</h3><button class="link" data-act="nav" data-view="agenda">Abrir ${ic('arrowRight', 13)}</button></div>
    ${its.length ? its.map(i => evRow(i, true)).join('') : empty('calendar', 'Nada nos próximos dias.')}</section>`;
});
SEARCH.push((m, res) => db.events.forEach(e => m(e.title, cname(e.clientId), e.notes) && res.push(['calendar', e.title, fmtDate(e.date) + (e.time ? ' · ' + e.time : ''), `data-act="edit" data-type="events" data-id="${e.id}"`])));
PEEK.push(c => {
    const list = db.events.filter(e => e.clientId === c.id).sort((a, b) => b.date.localeCompare(a.date));
    return `<div class="peek-sec"><h3>Compromissos <span class="faint">${list.length}</span><button class="link" style="margin-left:auto" data-act="new" data-type="events" data-client="${c.id}">${ic('plus', 13)} Agendar</button></h3>
    ${list.map(e => evRow({ date: e.date, time: e.time, title: e.title, color: EVENT_TYPES[e.type] || 'gray', kind: e.type, act: `data-act="edit" data-type="events" data-id="${e.id}"` }, true)).join('') || '<div class="faint" style="font-size:13px;padding:4px 6px">Nenhum ainda.</div>'}</div>`;
});

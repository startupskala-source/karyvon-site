'use strict';
/* =========================================================
   Notificações (sininho): leads novos, follow-ups de leads
   abordados, respostas, tarefas, agenda, propostas e contas.
   ========================================================= */
ICONS.bell = '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>';
const FOLLOWUP_DAYS = 2;
const notifRead = () => (db.settings.notifRead = db.settings.notifRead || {});
function buildNotifs() {
    const out = [], now = Date.now(), day = 864e5, t0 = today();
    const push = n => out.push({ ...n, read: !!notifRead()[n.id] });
    // leads novos (agrupa quando chegam muitos)
    const fresh = db.clients.filter(c => c.unseen).sort((a, b) => arrived(b) - arrived(a));
    if (fresh.length > 3)
        push({ id: `new:${fresh.length}:${arrived(fresh[0])}`, kind: 'lead', icon: 'radar', color: 'blue', at: arrived(fresh[0]), title: `${fresh.length} novos leads chegaram`, sub: fresh.slice(0, 3).map(c => c.company || c.name).join(', ') + '…', act: 'data-act="nav" data-view="clients"' });
    else
        fresh.forEach(c => push({ id: `new:${c.id}`, kind: 'lead', icon: 'radar', color: 'blue', at: arrived(c), title: `Novo lead: ${c.company || c.name}`, sub: [c.segment, c.city].filter(Boolean).join(' · ') || 'Chegou agora na Prosp.Ativa', act: `data-act="client" data-id="${c.id}"` }));
    // follow-up: abordado e sem resposta
    db.clients.filter(c => c.pstage === 'contatado' && c.contactedAt && now - c.contactedAt > FOLLOWUP_DAYS * day).forEach(c => {
        const d = Math.floor((now - c.contactedAt) / day);
        push({ id: `fu:${c.id}:${d}`, kind: 'lead', icon: 'chat', color: 'orange', at: c.contactedAt + FOLLOWUP_DAYS * day, title: `Follow-up: ${c.company || c.name}`, sub: `Abordado há ${d} dias e ainda sem resposta`, act: `data-act="client" data-id="${c.id}"` });
    });
    // respondeu: hora de agendar
    db.clients.filter(c => c.pstage === 'respondeu').forEach(c => push({ id: `resp:${c.id}`, kind: 'lead', icon: 'checkCircle', color: 'green', at: c.lastTouch || arrived(c), title: `${c.company || c.name} respondeu`, sub: 'Agende a reunião enquanto o lead está quente', act: `data-act="client" data-id="${c.id}"` }));
    // em reunião sem compromisso marcado
    db.clients.filter(c => c.pstage === 'reuniao' && !db.events.some(e => e.clientId === c.id && e.date >= t0)).forEach(c => push({ id: `meet:${c.id}`, kind: 'lead', icon: 'calendar', color: 'purple', at: c.lastTouch || arrived(c), title: `Marque a reunião com ${c.company || c.name}`, sub: 'Lead em "Reunião" sem compromisso na Agenda', act: `data-act="cal-new" data-d="${t0}"` }));
    // tarefas atrasadas e de hoje
    db.tasks.filter(t => !t.done && t.due && t.due <= t0).forEach(t => push({ id: `task:${t.id}:${t.due}`, kind: 'work', icon: t.due < t0 ? 'alert' : 'tasks', color: t.due < t0 ? 'red' : 'yellow', at: Date.parse(t.due + 'T08:00:00'), title: t.due < t0 ? `Tarefa atrasada: ${t.title}` : `Tarefa para hoje: ${t.title}`, sub: cname(t.clientId) || fmtDate(t.due), act: `data-act="edit" data-type="tasks" data-id="${t.id}"` }));
    // compromissos de hoje
    db.events.filter(e => e.date === t0).forEach(e => push({ id: `ev:${e.id}:${e.date}`, kind: 'work', icon: 'calendar', color: 'purple', at: Date.parse(`${e.date}T${e.time || '08:00'}:00`), title: `Hoje${e.time ? ' às ' + e.time : ''}: ${e.title}`, sub: cname(e.clientId) || e.type || 'Compromisso', act: `data-act="edit" data-type="events" data-id="${e.id}"` }));
    // propostas enviadas perto de vencer
    db.proposals.filter(p => p.status === 'Enviada' && p.validUntil && p.validUntil <= addDays(2)).forEach(p => push({ id: `prop:${p.id}:${p.validUntil}`, kind: 'work', icon: 'file', color: 'orange', at: Date.parse(p.validUntil + 'T08:00:00') - 2 * day, title: `Proposta ${p.validUntil < t0 ? 'vencida' : 'vencendo'}: ${p.title}`, sub: `${cname(p.clientId)} · válida até ${fmtDate(p.validUntil)}`, act: `data-act="proposal" data-id="${p.id}"` }));
    // contas a receber atrasadas
    db.finance.filter(f => f.kind === 'in' && String(f.paid) !== '1' && f.due && f.due < t0).forEach(f => push({ id: `fin:${f.id}`, kind: 'work', icon: 'dollar', color: 'red', at: Date.parse(f.due + 'T08:00:00'), title: `Recebimento atrasado: ${brl(f.value)}`, sub: `${f.desc}${f.clientId ? ' · ' + cname(f.clientId) : ''}`, act: `data-act="edit" data-type="finance" data-id="${f.id}"` }));
    return out.sort((a, b) => (a.read - b.read) || (b.at - a.at));
}
/* ---------- sino no topo ---------- */
let lastUnread = null;
function updateBell() {
    const n = buildNotifs().filter(x => !x.read).length, b = $('#bellBadge'), btn = $('.bell-btn');
    if (!b || !btn)
        return;
    b.textContent = n > 9 ? '9+' : n;
    b.classList.toggle('on', n > 0);
    if (lastUnread !== null && n > lastUnread) {
        btn.classList.remove('ring');
        void btn.offsetWidth;
        btn.classList.add('ring');
    }
    lastUnread = n;
    if ($('#notifPanel'))
        fillNotifs();
}
/* ---------- painel ---------- */
const notifItem = n => `<button class="nt ${n.read ? '' : 'unread'} c-${n.color}" data-act="notif-open" data-nid="${esc(n.id)}" ${n.act.replace('data-act=', 'data-go=')}>
  <span class="nt-ico">${ic(n.icon, 16)}</span>
  <span class="nt-body"><b>${esc(n.title)}</b><small>${esc(n.sub || '')}</small><time>${ago(Math.min(n.at, Date.now()))}</time></span>
  ${n.read ? '' : '<i class="nt-dot"></i>'}</button>`;
function notifHtml() {
    const all = buildNotifs(), tab = state.notifTab || 'all';
    const list = tab === 'lead' ? all.filter(n => n.kind === 'lead') : all;
    const unread = all.filter(n => !n.read).length;
    return `<div class="np-head"><div><b>Notificações</b><span>${unread ? `${unread} não lida${unread > 1 ? 's' : ''}` : 'Tudo em dia'}</span></div>
      ${unread ? `<button class="link" data-act="notif-readall">${ic('check', 13)}Marcar tudo como lido</button>` : ''}</div>
    <div class="np-tabs"><button class="${tab === 'all' ? 'on' : ''}" data-act="notif-tab" data-v="all">Todas <span>${all.length}</span></button><button class="${tab === 'lead' ? 'on' : ''}" data-act="notif-tab" data-v="lead">Leads <span>${all.filter(n => n.kind === 'lead').length}</span></button></div>
    <div class="np-list">${list.map(notifItem).join('') || `<div class="np-empty"><span>${ic('bell', 22)}</span><b>Nenhuma notificação</b><small>Avisaremos quando um lead chegar ou precisar de follow-up.</small></div>`}</div>`;
}
function fillNotifs() { const p = $('#notifPanel .np-inner'); if (p)
    p.innerHTML = notifHtml(); }
function openNotifs() {
    if (matchMedia('(max-width: 860px)').matches) {
        modal(`<div id="notifPanel" class="np-sheet"><div class="np-inner">${notifHtml()}</div></div>`, 'small');
        return;
    }
    closeNotifs();
    const p = document.createElement('div');
    p.id = 'notifPanel';
    p.className = 'np-pop';
    p.innerHTML = `<div class="np-inner">${notifHtml()}</div>`;
    document.body.appendChild(p);
    const r = $('.bell-btn').getBoundingClientRect();
    p.style.top = r.bottom + 10 + 'px';
    p.style.right = Math.max(12, innerWidth - r.right - 8) + 'px';
}
function closeNotifs() { const p = $('#notifPanel.np-pop'); if (p)
    p.remove(); }
ACTIONS.bell = () => { if ($('#notifPanel.np-pop'))
    closeNotifs();
else
    openNotifs(); };
ACTIONS['notif-tab'] = a => { state.notifTab = a.dataset.v; fillNotifs(); };
ACTIONS['notif-readall'] = () => { buildNotifs().forEach(n => { notifRead()[n.id] = Date.now(); }); save(); updateBell(); fillNotifs(); };
ACTIONS['notif-open'] = a => {
    notifRead()[a.dataset.nid] = Date.now();
    save();
    closeNotifs();
    closeModal();
    // dispara a ação do aviso (abrir contato, tarefa, agenda…)
    const go = document.createElement('button');
    [...a.attributes].forEach(at => { if (at.name.startsWith('data-') && !['data-act', 'data-nid'].includes(at.name))
        go.setAttribute(at.name === 'data-go' ? 'data-act' : at.name, at.value); });
    go.hidden = true;
    document.body.appendChild(go);
    go.click();
    go.remove();
    updateBell();
};
document.addEventListener('mousedown', e => { if ($('#notifPanel.np-pop') && !e.target.closest('#notifPanel, .bell-btn'))
    closeNotifs(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape')
    closeNotifs(); });
// limpa marcas de lido antigas (mantém o armazenamento leve)
setTimeout(() => { const r = notifRead(), lim = Date.now() - 60 * 864e5; Object.keys(r).forEach(k => { if (r[k] < lim)
    delete r[k]; }); }, 3000);

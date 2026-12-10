'use strict';
/* =========================================================
   Acabamento: números animados, chips "Hoje", desfazer,
   perfil no menu, ações rápidas na busca e atalhos.
   ========================================================= */
/* ---------- desfazer (aviso com botão) ---------- */
let undoSnap = null;
function toastAction(msg, label, fn) {
    $$('#toast .toast.has-action').forEach(t => t.remove());
    const el = document.createElement('div');
    el.className = 'toast has-action';
    el.innerHTML = `${ic('check', 15)}<span>${esc(msg)}</span><button class="toast-btn">${esc(label)}</button>`;
    el.querySelector('button').onclick = () => { fn(); el.remove(); };
    $('#toast').appendChild(el);
    setTimeout(() => el.remove(), 6000);
}
// executa uma exclusão guardando o estado anterior para desfazer
function undoable(msg, fn) {
    undoSnap = JSON.stringify(db);
    fn();
    save();
    toastAction(msg, 'Desfazer', () => {
        if (!undoSnap)
            return;
        db = JSON.parse(undoSnap);
        undoSnap = null;
        save();
        render();
        toast('Restaurado');
    });
}
/* ---------- números animados ---------- */
const NUM_RE = /^(\D*?)(\d[\d.]*(?:,\d+)?)(\D*)$/;
function countUp(root) {
    root.querySelectorAll('.kpi-val, .chart-kpi b, .donut-center b').forEach(el => {
        const m = NUM_RE.exec(el.textContent.trim());
        if (!m)
            return;
        const dec = (m[2].split(',')[1] || '').length;
        const target = parseFloat(m[2].replace(/\./g, '').replace(',', '.'));
        if (!target)
            return;
        const fmt = v => m[1] + v.toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + m[3];
        const t0 = performance.now(), dur = 750;
        const step = now => {
            const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
            el.textContent = fmt(dec ? target * e : Math.round(target * e));
            if (p < 1)
                requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
    });
}
new MutationObserver(() => { const v = $('#view'); if (v.classList.contains('enter'))
    countUp(v); })
    .observe($('#view'), { attributes: true, attributeFilter: ['class'] });
/* ---------- chips "Hoje" no Início ---------- */
function insights() {
    const t0 = new Date();
    t0.setHours(0, 0, 0, 0);
    const newToday = db.clients.filter(c => arrived(c) >= t0.getTime()).length;
    const late = db.tasks.filter(t => !t.done && t.due && t.due < today()).length;
    const todayTasks = db.tasks.filter(t => !t.done && t.due === today()).length;
    const evToday = db.events.filter(e => e.date === today()).length;
    const week = addDays(7);
    const toRec = sum(db.finance.filter(f => f.kind === 'in' && String(f.paid) !== '1' && f.due && f.due <= week), 'value');
    const unseen = db.clients.filter(c => c.unseen).length;
    const chipsList = [
        newToday && [`${newToday} contato${newToday > 1 ? 's' : ''} novo${newToday > 1 ? 's' : ''} hoje`, 'radar', 'blue', 'clients'],
        unseen && !newToday && [`${unseen} contato${unseen > 1 ? 's' : ''} não visto${unseen > 1 ? 's' : ''}`, 'radar', 'blue', 'clients'],
        evToday && [`${evToday} compromisso${evToday > 1 ? 's' : ''} hoje`, 'calendar', 'purple', 'agenda'],
        todayTasks && [`${todayTasks} tarefa${todayTasks > 1 ? 's' : ''} para hoje`, 'tasks', 'orange', 'tasks'],
        late && [`${late} tarefa${late > 1 ? 's' : ''} atrasada${late > 1 ? 's' : ''}`, 'alert', 'red', 'tasks'],
        toRec && [`${brl(toRec)} a receber em 7 dias`, 'dollar', 'green', 'finance'],
    ].filter(Boolean);
    if (!chipsList.length)
        chipsList.push(['Tudo em dia por aqui', 'checkCircle', 'green', 'dashboard']);
    return `<div class="insights">${chipsList.map(([l, i, c, v]) => `<button class="insight c-${c}" data-act="nav" data-view="${v}">${ic(i, 14)}<span>${l}</span>${ic('arrowRight', 12)}</button>`).join('')}</div>`;
}
/* (rodapé do menu: ver sideFoot() em profile.ts) */
/* ---------- ações rápidas na busca (Ctrl+K) ---------- */
window.QUICK = [
    ['radar', 'Novo contato', 'Ação', 'data-act="new" data-type="clients"'],
    ['pipeline', 'Novo negócio', 'Ação', 'data-act="new" data-type="deals"'],
    ['file', 'Nova proposta', 'Ação', 'data-act="proposal-new"'],
    ['calendar', 'Novo compromisso', 'Ação', 'data-act="cal-new"'],
    ['tasks', 'Nova tarefa', 'Ação', 'data-act="new" data-type="tasks"'],
    ['dollar', 'Novo lançamento financeiro', 'Ação', 'data-act="new" data-type="finance"'],
    ['page', 'Nova página', 'Ação', 'data-act="doc-new"'],
    ['grid', 'Nova aba no Workspace', 'Ação', 'data-act="tab-new"'],
    ['search', 'Buscar leads na Apify', 'Ação', 'data-act="apify-run"'],
    ['moon', 'Alternar tema claro / escuro', 'Ação', 'data-act="theme-close"'],
];
ACTIONS['theme-close'] = () => { closeModal(); toggleTheme(); };
/* ---------- atalhos de teclado ---------- */
const typing = () => { const a = document.activeElement; return a && (a.matches('input, textarea, select') || a.isContentEditable); };
function openShortcuts() {
    const k = (keys, l) => `<div class="sc-row"><span>${l}</span><span>${keys.map(x => `<kbd>${x}</kbd>`).join('')}</span></div>`;
    modal(`${modalHead('settings', 'Atalhos de teclado')}<div class="shortcuts">
    ${k(['Ctrl', 'K'], 'Buscar e ações rápidas')}${k(['/'], 'Buscar')}${k(['N'], 'Criar novo')}${k(['Ctrl', '\\'], 'Mostrar / ocultar menu')}
    ${k(['?'], 'Esta lista de atalhos')}${k(['Esc'], 'Fechar janela')}
    <div class="sc-sep">No editor de páginas</div>
    ${k(['/'], 'Menu de blocos')}${k(['#', 'espaço'], 'Título')}${k(['-', 'espaço'], 'Lista')}${k(['[', ']', 'espaço'], 'Tarefa')}${k(['Ctrl', 'B'], 'Negrito')}
  </div>`, 'small');
}
document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || typing() || $('#modalRoot').innerHTML)
        return;
    if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        openQuick();
    }
    else if (e.key === '/') {
        e.preventDefault();
        openPalette();
    }
    else if (e.key === '?') {
        e.preventDefault();
        openShortcuts();
    }
});

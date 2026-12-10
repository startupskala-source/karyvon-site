'use strict';
/* =========================================================
   Kanban (Pipeline e Projetos): arrastar cards entre colunas
   e reordenar — mouse (clicar e arrastar) e toque (segurar e
   arrastar), com auto-rolagem nas bordas.
   ========================================================= */
function moveCard(type, id, colId, ids) {
    const list = db[type], item = list.find(x => x.id === id);
    if (!item)
        return;
    ids.forEach((cid, i) => { const it = list.find(x => x.id === cid); if (it)
        it.ord = i; });
    if (type === 'deals')
        setDealStage(item, colId);
    else if (item.status !== colId) {
        item.status = colId;
        if (colId === 'Entregue') {
            item.progress = 100;
            toast('Projeto entregue');
        }
        log('layers', `${item.name} → ${colId}`);
    }
    save();
    render();
}
(() => {
    const LONG_PRESS = 280;
    let d = null, start = null, pressTimer = null, suppressClick = false;
    const begin = (card, x, y) => {
        const r = card.getBoundingClientRect();
        const ghost = card.cloneNode(true);
        ghost.classList.add('kb-ghost');
        ghost.style.width = r.width + 'px';
        document.body.appendChild(ghost);
        const ph = document.createElement('div');
        ph.className = 'kb-ph';
        ph.style.height = r.height + 'px';
        card.after(ph);
        card.classList.add('kb-src');
        const board = card.closest('.board');
        d = { card, ghost, ph, board, type: card.dataset.drag, id: card.dataset.id, dx: x - r.left, dy: y - r.top, x, y };
        board.classList.add('kb-active');
        document.body.classList.add('kb-dragging');
        try {
            if (navigator.vibrate)
                navigator.vibrate(12);
        }
        catch (e) { /* sem vibração */ }
        place(x, y);
        requestAnimationFrame(autoScroll);
    };
    const place = (x, y) => {
        d.x = x;
        d.y = y;
        d.ghost.style.transform = `translate3d(${x - d.dx}px, ${y - d.dy}px, 0) rotate(2.5deg)`;
        const el = document.elementFromPoint(x, y), col = el && el.closest('.col');
        if (!col || col.dataset.drop !== d.type)
            return;
        $$('.col.over').forEach(c => c !== col && c.classList.remove('over'));
        col.classList.add('over');
        const body = col.querySelector('.col-body');
        const before = [...body.querySelectorAll('.card:not(.kb-src)')].find(c => { const r = c.getBoundingClientRect(); return y < r.top + r.height / 2; });
        const ref = before || body.querySelector('.col-add');
        if (d.ph.nextSibling !== ref)
            body.insertBefore(d.ph, ref);
    };
    const autoScroll = () => {
        if (!d)
            return;
        const b = d.board.getBoundingClientRect(), edge = 72;
        if (d.x < b.left + edge)
            d.board.scrollLeft -= Math.ceil((b.left + edge - d.x) / 5);
        else if (d.x > b.right - edge)
            d.board.scrollLeft += Math.ceil((d.x - (b.right - edge)) / 5);
        if (d.y < 100)
            scrollBy(0, -10);
        else if (d.y > innerHeight - 70)
            scrollBy(0, 10);
        place(d.x, d.y);
        requestAnimationFrame(autoScroll);
    };
    const finish = () => {
        if (!d)
            return;
        const { ph, card, ghost, board, type, id } = d;
        const col = ph.closest('.col');
        const ids = col ? [...col.querySelectorAll('.col-body > .card:not(.kb-src), .col-body > .kb-ph')].map((e) => e === ph ? id : e.dataset.id) : null;
        ghost.remove();
        ph.remove();
        card.classList.remove('kb-src');
        board.classList.remove('kb-active');
        document.body.classList.remove('kb-dragging');
        $$('.col.over').forEach(c => c.classList.remove('over'));
        d = null;
        suppressClick = true;
        setTimeout(() => { suppressClick = false; }, 80);
        if (col && ids)
            moveCard(type, id, col.dataset.col, ids);
    };
    const cardFrom = t => t.closest && !t.closest('button:not(.card), a, input, select') ? t.closest('.board .card[data-drag]') : null;
    /* mouse: clicar e arrastar */
    document.addEventListener('mousedown', e => {
        if (e.button !== 0)
            return;
        const card = cardFrom(e.target);
        if (!card)
            return;
        start = { card, x: e.clientX, y: e.clientY };
    });
    document.addEventListener('mousemove', e => {
        if (d) {
            place(e.clientX, e.clientY);
            return;
        }
        if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6) {
            begin(start.card, start.x, start.y);
            place(e.clientX, e.clientY);
            start = null;
        }
    });
    document.addEventListener('mouseup', () => { start = null; finish(); });
    /* toque: segurar e arrastar (rolagem normal continua funcionando) */
    document.addEventListener('touchstart', e => {
        const card = cardFrom(e.target);
        if (!card || e.touches.length > 1)
            return;
        const t = e.touches[0];
        start = { card, x: t.clientX, y: t.clientY };
        card.classList.add('kb-press');
        pressTimer = setTimeout(() => { if (start) {
            start.card.classList.remove('kb-press');
            begin(start.card, start.x, start.y);
            start = null;
        } }, LONG_PRESS);
    }, { passive: true });
    document.addEventListener('touchmove', e => {
        const t = e.touches[0];
        if (d) {
            e.preventDefault();
            place(t.clientX, t.clientY);
            return;
        }
        if (start && Math.hypot(t.clientX - start.x, t.clientY - start.y) > 10) {
            clearTimeout(pressTimer);
            start.card.classList.remove('kb-press');
            start = null;
        }
    }, { passive: false });
    const touchEnd = () => { clearTimeout(pressTimer); if (start) {
        start.card.classList.remove('kb-press');
        start = null;
    } finish(); };
    document.addEventListener('touchend', touchEnd);
    document.addEventListener('touchcancel', touchEnd);
    /* depois de arrastar, não abre o card; segurar não abre o menu do sistema */
    document.addEventListener('click', e => { if (suppressClick && e.target.closest('.card')) {
        e.preventDefault();
        e.stopPropagation();
    } }, true);
    document.addEventListener('contextmenu', e => { if (e.target.closest('.board .card'))
        e.preventDefault(); });
})();

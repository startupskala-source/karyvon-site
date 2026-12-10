'use strict';
/* =========================================================
   Extras: ícones compartilhados, histórico de interações do
   contato e compartilhamento nativo (app Android).
   ========================================================= */
Object.assign(ICONS, {
    chevL: '<path d="m15 18-6-6 6-6"/>',
    chevR: '<path d="m9 18 6-6-6-6"/>',
    chevDown: '<path d="m6 9 6 6 6-6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    minus: '<path d="M5 12h14"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
    page: '<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5z"/><path d="M14 2v6h6"/>',
    note: '<path d="M4 4h16v11l-5 5H4z"/><path d="M15 20v-5h5"/>',
    phoneCall: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
    video: '<rect x="2" y="6" width="14" height="12" rx="2"/><path d="m22 8-6 4 6 4z"/>',
});
const cap = x => x ? x[0].toUpperCase() + x.slice(1) : '';
/* ---------- histórico de interações ---------- */
const NOTE_KINDS = {
    nota: ['Nota', 'note', 'gray'],
    ligacao: ['Ligação', 'phoneCall', 'blue'],
    whatsapp: ['WhatsApp', 'chat', 'green'],
    reuniao: ['Reunião', 'video', 'purple'],
    email: ['E-mail', 'mail', 'orange'],
};
function addNote(clientId, kind, text) {
    db.notes.unshift({ id: uid(), clientId, kind, text, at: Date.now() });
    const c = client(clientId);
    if (c)
        c.lastTouch = Date.now();
    save();
}
PEEK.push(c => {
    const list = db.notes.filter(n => n.clientId === c.id);
    return `<div class="peek-sec"><h3>Interações <span class="faint">${list.length}</span></h3>
    <form class="note-add" data-form="note" data-id="${c.id}">
      <div class="note-kinds">${Object.entries(NOTE_KINDS).map(([k, [l, i, col]], n) => `<label class="nk c-${col}"><input type="radio" name="kind" value="${k}" ${n === 0 ? 'checked' : ''}><span>${ic(i, 13)}${l}</span></label>`).join('')}</div>
      <div class="note-row"><textarea name="text" rows="2" placeholder="O que aconteceu? Retorno, objeção, próximo passo…" required></textarea><button class="btn primary sm">Registrar</button></div>
    </form>
    <div class="timeline">${list.map(n => {
        const [l, i, col] = NOTE_KINDS[n.kind] || NOTE_KINDS.nota;
        return `<div class="tl-item c-${col}"><span class="tl-ico">${ic(i, 13)}</span><div class="tl-body">
        <div class="tl-head"><b>${l}</b><time>${ago(n.at)}</time><button class="icon-btn tl-del" data-act="note-del" data-id="${n.id}" aria-label="Excluir">${ic('x', 13)}</button></div>
        <div class="tl-text">${esc(n.text)}</div></div></div>`;
    }).join('') || '<div class="faint" style="font-size:13px;padding:4px 2px">Nenhuma interação registrada ainda.</div>'}</div>
  </div>`;
});
FORMS.note = f => {
    const text = f.elements.text.value.trim();
    if (!text)
        return;
    addNote(f.dataset.id, f.elements.kind.value, text);
    log('note', `Interação registrada · ${cname(f.dataset.id)}`);
    save();
    openClient(f.dataset.id);
    toast('Interação registrada');
};
ACTIONS['note-del'] = a => {
    db.notes = db.notes.filter(n => n.id !== a.dataset.id);
    save();
    if (state.peek)
        openClient(state.peek);
};
/* ---------- boas-vindas: pergunta o nome na primeira abertura ---------- */
function openWelcome() {
    modal(`<form data-form="welcome" class="welcome">
    <div class="welcome-mark">${MARK}</div>
    <h2>Bem-vindo ao ${esc(db.settings.company)}</h2>
    <p class="muted">Como você quer ser chamado? Seu nome aparece na saudação do Início.</p>
    <input name="name" id="welcomeName" autocomplete="given-name" placeholder="Seu nome" required>
    <button class="btn primary">Começar</button>
    <button type="button" class="link" data-act="welcome-skip">Agora não</button>
  </form>`, 'small');
    setTimeout(() => $('#welcomeName')?.focus(), 80);
}
FORMS.welcome = f => {
    const name = f.elements.name.value.trim();
    if (!name)
        return;
    db.settings.userName = name;
    db.settings.askedName = true;
    save();
    closeModal();
    render();
    toast(`Prazer, ${firstName()}!`);
};
ACTIONS['welcome-skip'] = () => { db.settings.askedName = true; save(); closeModal(); };
document.addEventListener('DOMContentLoaded', () => {
    if (!db.settings.userName && !db.settings.askedName)
        setTimeout(openWelcome, 350);
});
/* ---------- celular: esconde barra inferior com o teclado aberto ---------- */
const typingTarget = el => el && el.matches && el.matches('input:not([type=checkbox]):not([type=radio]), textarea, select, [contenteditable="true"]');
document.addEventListener('focusin', e => { if (typingTarget(e.target))
    document.body.classList.add('kb-open'); });
document.addEventListener('focusout', () => setTimeout(() => { if (!typingTarget(document.activeElement))
    document.body.classList.remove('kb-open'); }, 80));
/* ---------- ocultar / mostrar o menu lateral ---------- */
const setSideHidden = hide => {
    $('.app').classList.toggle('side-hidden', hide);
    localStorage.setItem('side-hidden', hide ? '1' : '');
};
setSideHidden(localStorage.getItem('side-hidden') === '1');
ACTIONS['side-toggle'] = () => {
    if (matchMedia('(max-width: 860px)').matches)
        return closeMenu();
    setSideHidden(!$('.app').classList.contains('side-hidden'));
};
ACTIONS['menu-btn'] = () => {
    if (matchMedia('(max-width: 860px)').matches)
        return toggleMenu();
    setSideHidden(false);
};
document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key === '\\') {
        e.preventDefault();
        ACTIONS[matchMedia('(max-width: 860px)').matches ? 'menu-btn' : 'side-toggle']();
    }
});
/* ---------- gestos e acabamento no celular ---------- */
const mobileQ = matchMedia('(max-width: 860px)');
const NO_SWIPE = '.board, .dbt-wrap, .chips, .ptabs, .kpis.k5, .cal, .pfilters, input, textarea, select, [contenteditable="true"], .pop';
// menu lateral acompanha o dedo: arraste para a direita abre, para a esquerda fecha
(() => {
    const app = $('.app'), sb = $('#sidebar'), scrim = $('.scrim');
    let g = null;
    document.addEventListener('touchstart', e => {
        if (!mobileQ.matches || $('#modalRoot').innerHTML)
            return;
        const t = e.touches[0], open = app.classList.contains('menu-open');
        if (!open && (t.clientX > innerWidth * 0.6 || e.target.closest(NO_SWIPE)))
            return;
        g = { x0: t.clientX, y0: t.clientY, t0: Date.now(), open, dx: 0, lock: null };
    }, { passive: true });
    document.addEventListener('touchmove', e => {
        if (!g)
            return;
        const t = e.touches[0], dx = t.clientX - g.x0, dy = t.clientY - g.y0;
        if (g.lock === null) {
            if (Math.abs(dx) < 10 && Math.abs(dy) < 10)
                return;
            g.lock = Math.abs(dx) > Math.abs(dy) * 1.2 && (g.open ? dx < 0 : dx > 0) ? 'x' : 'y';
            if (g.lock === 'x')
                app.classList.add('menu-drag');
        }
        if (g.lock !== 'x')
            return;
        const w = sb.offsetWidth, pos = Math.max(-w, Math.min(0, (g.open ? 0 : -w) + dx));
        g.dx = dx;
        sb.style.transform = `translateX(${pos}px)`;
        scrim.style.opacity = String(1 + pos / w);
    }, { passive: true });
    document.addEventListener('touchend', () => {
        if (!g)
            return;
        if (g.lock === 'x') {
            const w = sb.offsetWidth, v = g.dx / Math.max(1, Date.now() - g.t0);
            const open = g.open ? !(g.dx < -w * 0.3 || v < -0.45) : (g.dx > w * 0.3 || v > 0.45);
            app.classList.remove('menu-drag');
            sb.style.transform = '';
            scrim.style.opacity = '';
            toggleMenu(open);
        }
        g = null;
    });
    // trava a rolagem da página com o menu aberto
    new MutationObserver(() => document.documentElement.classList.toggle('no-scroll', app.classList.contains('menu-open')))
        .observe(app, { attributes: true, attributeFilter: ['class'] });
})();
// janelas (bottom sheets): puxe para baixo para fechar
(() => {
    let s = null;
    document.addEventListener('touchstart', e => {
        if (!mobileQ.matches)
            return;
        const m = e.target.closest && e.target.closest('#modalRoot .modal');
        if (!m || m.classList.contains('palette') || e.target.closest('input, textarea, select, [contenteditable="true"]'))
            return;
        const y = e.touches[0].clientY, fromHead = y - m.getBoundingClientRect().top < 72;
        if (m.scrollTop > 0 && !fromHead)
            return;
        s = { m, y0: y, t0: Date.now(), dy: 0, drag: false };
    }, { passive: true });
    document.addEventListener('touchmove', e => {
        if (!s)
            return;
        const dy = e.touches[0].clientY - s.y0;
        if (!s.drag) {
            if (dy < -4) {
                s = null;
                return;
            }
            if (dy < 8)
                return;
            s.drag = true;
            s.m.style.transition = 'none';
        }
        s.dy = Math.max(0, dy);
        s.m.style.transform = `translateY(${s.dy}px)`;
        s.m.parentElement.style.background = `rgba(10,10,10,${Math.max(0, .45 - s.dy / 900)})`;
    }, { passive: true });
    document.addEventListener('touchend', () => {
        if (!s || !s.drag) {
            s = null;
            return;
        }
        const { m, dy } = s, v = dy / Math.max(1, Date.now() - s.t0);
        s = null;
        if (dy > 110 || v > 0.6) {
            m.style.transition = 'transform .22s cubic-bezier(.32,.72,0,1)';
            m.style.transform = 'translateY(105%)';
            setTimeout(backOrClose, 190);
        }
        else {
            m.style.transition = 'transform .3s cubic-bezier(.32,.72,0,1)';
            m.style.transform = '';
            m.parentElement.style.background = '';
        }
    });
})();
// topo ganha uma linha sutil ao rolar
addEventListener('scroll', () => document.body.classList.toggle('scrolled', scrollY > 4), { passive: true });
/* ---------- app Android (Capacitor) ---------- */
if (isNative()) {
    document.documentElement.classList.add('native');
    const P = window.Capacitor.Plugins;
    const syncBars = () => {
        try {
            if (P.SystemBars)
                P.SystemBars.setStyle({ style: document.documentElement.dataset.theme === 'dark' ? 'DARK' : 'LIGHT' });
        }
        catch (e) { /* sem suporte */ }
    };
    syncBars();
    new MutationObserver(syncBars).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    // botão voltar: fecha menus/modais antes de sair do app
    if (P.App)
        P.App.addListener('backButton', () => {
            if (document.querySelector('.pop'))
                return typeof closePops === 'function' && closePops();
            if ($('#modalRoot').innerHTML)
                return backOrClose();
            if ($('.app').classList.contains('menu-open'))
                return closeMenu();
            if (state.view !== 'dashboard' || state.arg)
                return history.length > 1 ? history.back() : go('dashboard');
            P.App.exitApp();
        });
}
/* ---------- compartilhar proposta (app Android) ---------- */
ACTIONS['share-doc'] = async (a) => {
    const txt = proposalText(a.dataset.id);
    if (!txt)
        return;
    const P = window.Capacitor && window.Capacitor.Plugins;
    try {
        if (P && P.Share)
            await P.Share.share({ title: 'Proposta', text: txt });
        else
            copyWA(a.dataset.id);
    }
    catch (e) { /* cancelado */ }
};

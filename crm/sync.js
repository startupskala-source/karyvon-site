'use strict';
/* =========================================================
   Karyvon Nuvem: login + sincronização por item (celular ⇄ PC).
   - localStorage continua sendo o cache offline (save() do app.js).
   - A cada save(), compara cada item com a última versão conhecida
     e manda só o que mudou; vence a edição mais recente por item.
   - Antes do 1º sync completo NADA é enviado (o catálogo padrão de
     um aparelho novo nunca sobrescreve a nuvem).
   ========================================================= */
ICONS.cloud = '<path d="M17.5 19a4.5 4.5 0 1 0-1.3-8.8A6 6 0 0 0 4.5 12.5 3.5 3.5 0 0 0 6 19z"/>';
ICONS.cloudOff = '<path d="m2 2 20 20M8.6 5.6A6 6 0 0 1 16.2 10.2a4.5 4.5 0 0 1 4.6 6.6M18 19H6a3.5 3.5 0 0 1-1.5-6.5 6 6 0 0 1 .9-3.4"/>';
ICONS.logout = '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>';
const KS = (() => {
    const L = { tok: 'kv-cloud-token', user: 'kv-cloud-user', meta: 'kv-cloud-meta', base: 'kv-cloud-base', off: 'kv-cloud-offline' };
    const COLS = ['services', 'clients', 'deals', 'proposals', 'projects', 'tasks', 'activities', 'events', 'finance', 'docs', 'notes', 'tabs'];
    const USER_COLS = ['clients', 'deals', 'proposals', 'projects', 'tasks', 'events', 'finance', 'docs', 'notes', 'tabs'];
    const DEFAULT_BASE = ''; // endereço da nuvem para o app Android (preenchido na publicação)
    const SEP = '\u0001';
    let base = null, status = 'local', lastSync = 0, busy = false, needRender = false;
    let timer, pullTimer;
    let meta = readMeta(); // { cursor, shadow: {key: hash}, pending: {key: {u, d}} , ready }
    function readMeta() { try {
        const m = JSON.parse(localStorage.getItem(L.meta));
        if (m && m.shadow)
            return m;
    }
    catch (e) { /* noop */ } return { cursor: 0, shadow: {}, pending: {}, ready: false }; }
    const writeMeta = () => localStorage.setItem(L.meta, JSON.stringify(meta));
    const token = () => localStorage.getItem(L.tok);
    const user = () => { try {
        return JSON.parse(localStorage.getItem(L.user)) || null;
    }
    catch (e) {
        return null;
    } };
    // hash curto (FNV-1a) só para saber se o item mudou
    function hash(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 0x01000193);
    } return (h >>> 0).toString(36) + s.length.toString(36); }
    function snapshot() {
        const m = new Map();
        m.set('settings' + SEP + 'main', { col: 'settings', id: 'main', data: db.settings });
        for (const col of COLS)
            for (const it of db[col] || [])
                if (it && it.id)
                    m.set(col + SEP + it.id, { col, id: String(it.id), data: it });
        return m;
    }
    /* ---------- rede ---------- */
    async function api(method, path, body) {
        const r = await fetch(base + path, {
            method, headers: { 'content-type': 'application/json', ...(token() ? { authorization: 'Bearer ' + token() } : {}) },
            body: body ? JSON.stringify(body) : undefined,
        });
        const data = await r.json().catch(() => ({}));
        if (r.status === 401 && path !== '/api/login') {
            forget();
            showGate('Sua sessão terminou. Entre de novo.');
            throw new Error('login');
        }
        if (!r.ok)
            throw new Error(data.error || 'Erro ' + r.status);
        return data;
    }
    async function findServer() {
        const native = typeof isNative === 'function' && isNative();
        const cands = [localStorage.getItem(L.base), native ? null : '', DEFAULT_BASE].filter(x => x !== null && x !== undefined);
        for (const b of [...new Set(cands)]) {
            if (b === '' && !/^https?:/.test(location.protocol))
                continue;
            if (native && b === '')
                continue;
            try {
                const r = await fetch(b + '/api/health', { signal: AbortSignal.timeout(6000) });
                const j = r.ok && (r.headers.get('content-type') || '').includes('json') ? await r.json() : null;
                if (j && j.ok)
                    return b;
            }
            catch (e) { /* tenta o próximo */ }
        }
        return null;
    }
    /* ---------- envio ---------- */
    function changed() {
        if (!meta.ready)
            return;
        diff(); // compara na hora: cada item ganha a hora exata da edição (timers atrasam em aba de fundo/app em 2º plano)
        clearTimeout(timer);
        timer = setTimeout(push, 1200);
    }
    function diff() {
        const snap = snapshot(), now = Date.now(), seen = new Set();
        for (const [k, r] of snap) {
            seen.add(k);
            const h = hash(JSON.stringify(r.data));
            if (meta.shadow[k] !== h) {
                meta.shadow[k] = h;
                meta.pending[k] = { u: now };
            }
        }
        for (const k of Object.keys(meta.shadow))
            if (!seen.has(k)) {
                delete meta.shadow[k];
                if (!k.startsWith('activities' + SEP))
                    meta.pending[k] = { u: now, d: true }; // atividades só "saem da lista", não são apagadas
            }
        writeMeta();
        return snap;
    }
    async function diffAndPush() {
        diff();
        await push();
    }
    async function push() {
        const keys = Object.keys(meta.pending);
        if (!keys.length || base === null || !token() || busy) {
            setStatus();
            return;
        }
        busy = true;
        setStatus('sync');
        try {
            const snap = snapshot(), sent = {};
            const changes = keys.slice(0, 5000).map(k => {
                const p = meta.pending[k], [col, id] = k.split(SEP);
                sent[k] = p.u;
                const r = snap.get(k);
                return p.d || !r ? { col, id, d: true, u: p.u } : { col, id, data: r.data, u: p.u };
            });
            await api('POST', '/api/sync', { changes });
            for (const k of Object.keys(sent))
                if (meta.pending[k] && meta.pending[k].u === sent[k])
                    delete meta.pending[k];
            writeMeta();
            lastSync = Date.now();
            busy = false;
            if (Object.keys(meta.pending).length)
                return push();
            setStatus('ok');
        }
        catch (e) {
            busy = false;
            setStatus(navigator.onLine === false ? 'offline' : 'erro');
        }
    }
    /* ---------- recebimento ---------- */
    function apply(rows) {
        let touched = false;
        for (const row of rows) {
            const k = row.col + SEP + row.id, p = meta.pending[k];
            if (p && p.u > row.u)
                continue; // a edição deste aparelho é mais nova: ela vai subir
            delete meta.pending[k];
            if (row.col === 'settings') {
                if (!row.d && row.data) {
                    db.settings = { ...row.data, api: row.data.api || {} };
                    meta.shadow[k] = hash(JSON.stringify(db.settings));
                    touched = true;
                }
                continue;
            }
            const list = db[row.col] || (db[row.col] = []), i = list.findIndex(x => x && x.id === row.id);
            if (row.d) {
                if (i >= 0) {
                    list.splice(i, 1);
                    touched = true;
                }
                delete meta.shadow[k];
                continue;
            }
            if (i >= 0) {
                if (JSON.stringify(list[i]) !== JSON.stringify(row.data)) {
                    list[i] = row.data;
                    touched = true;
                }
            }
            else {
                list.push(row.data);
                touched = true;
            }
            meta.shadow[k] = hash(JSON.stringify(row.data));
        }
        if (db.activities && db.activities.length > 60) {
            db.activities.sort((a, b) => (b.at || 0) - (a.at || 0));
            db.activities.length = 60;
        }
        return touched;
    }
    async function pullAll(since) {
        let cursor = since, rows = [], total = null;
        for (;;) {
            const r = await api('GET', '/api/sync?since=' + cursor);
            rows = rows.concat(r.rows);
            cursor = r.cursor;
            if (total === null)
                total = r.total;
            if (!r.more)
                break;
        }
        return { rows, cursor, total };
    }
    async function pull() {
        if (!meta.ready || base === null || !token() || busy)
            return;
        try {
            const { rows, cursor } = await pullAll(meta.cursor || 0);
            const touched = apply(rows);
            meta.cursor = cursor;
            writeMeta();
            if (touched) {
                persistLocal();
                rerender();
            }
            lastSync = Date.now();
            if (Object.keys(meta.pending).length)
                await push();
            else
                setStatus('ok');
        }
        catch (e) {
            if (e.message !== 'login')
                setStatus(navigator.onLine === false ? 'offline' : 'erro');
        }
    }
    const persistLocal = () => localStorage.setItem(KEY, JSON.stringify(db));
    function rerender() {
        const a = document.activeElement;
        if (a && a.closest && a.closest('#view, .modal') && /INPUT|TEXTAREA|SELECT/.test(a.tagName) || (a && a.isContentEditable)) {
            needRender = true;
            return;
        }
        render();
    }
    document.addEventListener('focusout', () => { if (needRender)
        setTimeout(() => { if (needRender) {
            needRender = false;
            rerender();
        } }, 300); });
    /* ---------- primeiro sync deste aparelho ---------- */
    const hasUserData = () => USER_COLS.some(c => (db[c] || []).length);
    function emptyDb(settings) {
        const s = seed();
        COLS.forEach(c => { s[c] = []; });
        s.settings = settings || s.settings;
        return s;
    }
    async function bootstrap() {
        setStatus('sync');
        const { rows, cursor, total } = await pullAll(0);
        const live = rows.filter(r => !r.d);
        if (!live.length && !total) {
            // nuvem vazia
            if (hasUserData())
                return askUpload(cursor);
            return finishFirst(cursor, 'all'); // só o catálogo padrão: sobe tudo
        }
        if (!hasUserData()) { // aparelho novo: usa a nuvem
            db = emptyDb();
            meta.shadow = {};
            meta.pending = {};
            apply(rows);
            if (!live.some(r => r.col === 'settings'))
                db.settings = seed().settings;
            return finishFirst(cursor, 'none');
        }
        return askMerge(rows, cursor);
    }
    function finishFirst(cursor, mode) {
        meta.cursor = cursor;
        meta.ready = true;
        const snap = snapshot(), now = Date.now();
        for (const [k, r] of snap) {
            const h = hash(JSON.stringify(r.data));
            if (mode === 'all' || (mode === 'missing' && meta.shadow[k] === undefined))
                meta.pending[k] = { u: now };
            meta.shadow[k] = h;
        }
        writeMeta();
        persistLocal();
        closeModal();
        render();
        push().then(() => { setStatus(); toast('Nuvem conectada'); });
        startLoops();
    }
    async function backupFirst() { try {
        await exportData();
    }
    catch (e) { /* segue */ } }
    function askUpload(cursor) {
        modal(`<div class="welcome cloud-ask">
      <div class="cloud-ask-ico">${ic('cloud', 26)}</div>
      <h2>Enviar seus dados para a nuvem</h2>
      <p class="muted">A nuvem ainda está vazia. Vamos baixar um backup deste aparelho por segurança e depois enviar tudo, para aparecer também no celular e no PC.</p>
      <button class="btn primary" data-act="cloud-upload">Fazer backup e enviar</button>
    </div>`, 'small');
        KS._cursor = cursor;
    }
    function askMerge(rows, cursor) {
        KS._rows = rows;
        KS._cursor = cursor;
        const n = USER_COLS.reduce((a, c) => a + (db[c] || []).length, 0), m = rows.filter(r => !r.d && USER_COLS.includes(r.col)).length;
        modal(`<div class="welcome cloud-ask">
      <div class="cloud-ask-ico">${ic('cloud', 26)}</div>
      <h2>A nuvem já tem dados</h2>
      <p class="muted">Este aparelho tem <b>${n}</b> ite${n === 1 ? 'm' : 'ns'} e a nuvem tem <b>${m}</b>. Antes de qualquer coisa, baixamos um backup deste aparelho.</p>
      <button class="btn primary" data-act="cloud-merge">Juntar os dois</button>
      <button class="btn" data-act="cloud-use-remote">Usar só o que está na nuvem</button>
    </div>`, 'small');
    }
    Object.assign(ACTIONS, {
        'cloud-upload': async () => { await backupFirst(); finishFirst(KS._cursor, 'all'); },
        'cloud-merge': async () => {
            await backupFirst();
            meta.shadow = {};
            meta.pending = {};
            apply(KS._rows); // nuvem por cima nos itens com o mesmo id
            finishFirst(KS._cursor, 'missing'); // o resto deste aparelho sobe
        },
        'cloud-use-remote': async () => {
            await backupFirst();
            db = emptyDb();
            meta.shadow = {};
            meta.pending = {};
            apply(KS._rows);
            if (!KS._rows.some(r => r.col === 'settings' && !r.d))
                db.settings = seed().settings;
            finishFirst(KS._cursor, 'none');
        },
        'cloud-panel': () => openPanel(),
        'cloud-sync': async () => { toast('Sincronizando…'); diff(); await push(); await pull(); render(); if (status === 'ok')
            toast('Tudo em dia na nuvem'); },
        'cloud-logout': async () => {
            if (Object.keys(meta.pending).length && !confirm('Há alterações que ainda não subiram para a nuvem. Sair mesmo assim?'))
                return;
            try {
                await api('POST', '/api/logout', {});
            }
            catch (e) { /* sai assim mesmo */ }
            forget();
            closeModal();
            showGate();
        },
    });
    /* ---------- login ---------- */
    function forget() { localStorage.removeItem(L.tok); localStorage.removeItem(L.user); meta = { cursor: 0, shadow: {}, pending: {}, ready: false }; writeMeta(); stopLoops(); setStatus('local'); }
    function showGate(msg = '', askBase = false) {
        let g = document.getElementById('authGate');
        if (!g) {
            g = document.createElement('div');
            g.id = 'authGate';
            document.body.appendChild(g);
        }
        g.innerHTML = `<form class="gate-card" id="gateForm" autocomplete="on">
      <div class="gate-mark">${MARK}</div>
      <h1>Karyvon <span>CRM</span></h1>
      <p class="muted">Entre para ver seus dados em qualquer aparelho.</p>
      ${msg ? `<div class="gate-msg">${esc(msg)}</div>` : ''}
      ${askBase ? `<label class="field"><span>Endereço do servidor</span><input name="base" inputmode="url" placeholder="https://crm.suaempresa.com.br" value="${esc(localStorage.getItem(L.base) || DEFAULT_BASE)}"></label>` : ''}
      <label class="field"><span>E-mail</span><input name="email" type="email" autocomplete="username" required value="${esc((user() || {}).email || '')}"></label>
      <label class="field"><span>Senha</span><input name="password" type="password" autocomplete="current-password" required></label>
      <button class="btn primary gate-btn">Entrar</button>
      <button type="button" class="btn ghost gate-skip" id="gateOffline">Continuar só neste aparelho</button>
    </form>`;
        document.documentElement.classList.add('gate-on');
        setTimeout(() => g.querySelector(askBase ? '[name=base]' : (user() ? '[name=password]' : '[name=email]'))?.focus(), 50);
        g.querySelector('#gateOffline').onclick = () => { sessionStorage.setItem(L.off, '1'); hideGate(); setStatus('local'); };
        g.querySelector('#gateForm').onsubmit = async (e) => {
            e.preventDefault();
            const f = e.target, btn = f.querySelector('.gate-btn');
            btn.disabled = true;
            btn.textContent = 'Entrando…';
            try {
                if (f.elements.base) {
                    const b = f.elements.base.value.trim().replace(/\/+$/, '');
                    localStorage.setItem(L.base, b);
                    base = await findServer();
                    if (base === null)
                        throw new Error('Não achei o servidor nesse endereço.');
                }
                const r = await api('POST', '/api/login', { email: f.elements.email.value, password: f.elements.password.value });
                localStorage.setItem(L.tok, r.token);
                localStorage.setItem(L.user, JSON.stringify(r.user));
                if (!db.settings.userName && r.user.name)
                    db.settings.userName = r.user.name;
                hideGate();
                await bootstrap();
            }
            catch (err) {
                btn.disabled = false;
                btn.textContent = 'Entrar';
                let m = f.querySelector('.gate-msg');
                if (!m) {
                    m = document.createElement('div');
                    m.className = 'gate-msg';
                    f.querySelector('p').after(m);
                }
                m.textContent = err.message === 'Failed to fetch' ? 'Sem conexão com o servidor.' : err.message;
            }
        };
    }
    function hideGate() { document.getElementById('authGate')?.remove(); document.documentElement.classList.remove('gate-on'); }
    /* ---------- status (rodapé do menu) e painel ---------- */
    const LABEL = { ok: 'Salvo na nuvem', sync: 'Sincronizando…', offline: 'Offline · salvo aqui', erro: 'Falha ao sincronizar', local: 'Só neste aparelho', pending: 'Alterações a enviar' };
    function setStatus(s) {
        if (s)
            status = s;
        else if (meta.ready && token())
            status = Object.keys(meta.pending).length ? (navigator.onLine === false ? 'offline' : 'pending') : 'ok';
        let el = document.getElementById('cloudStat');
        const side = document.getElementById('sideFoot');
        if (!el && side) {
            el = document.createElement('button');
            el.id = 'cloudStat';
            el.dataset.act = 'cloud-panel';
            side.before(el);
        }
        if (!el)
            return;
        el.className = 'cloud-stat cs-' + status;
        el.innerHTML = `${ic(status === 'local' || status === 'offline' ? 'cloudOff' : 'cloud', 15)}<span>${LABEL[status]}</span><i></i>`;
    }
    function openPanel() {
        const u = user(), pend = Object.keys(meta.pending).length;
        if (!token()) {
            closeModal();
            if (base !== null)
                showGate();
            else
                showGate('', true);
            return;
        }
        modal(`${modalHead('cloud', 'Nuvem')}
      <div class="cloud-panel">
        <div class="set-row"><div><h4>${esc(u.name || u.email)}</h4><p>${esc(u.email)}</p></div><span class="tag c-${status === 'ok' ? 'green' : status === 'erro' ? 'red' : 'yellow'}">${LABEL[status]}</span></div>
        <div class="set-row"><div><h4>Última sincronização</h4><p>${lastSync ? new Date(lastSync).toLocaleString('pt-BR') : 'ainda não nesta abertura'}${pend ? ` · ${pend} alteraç${pend === 1 ? 'ão' : 'ões'} na fila` : ''}</p></div>${btnI('rotate', 'Sincronizar agora', 'data-act="cloud-sync"', 'sm')}</div>
        <div class="set-row"><div><h4>Sair desta conta</h4><p>Os dados continuam salvos na nuvem.</p></div>${btnI('logout', 'Sair', 'data-act="cloud-logout"', 'sm danger')}</div>
      </div>`, 'small');
    }
    /* ---------- laços ---------- */
    function startLoops() {
        stopLoops();
        pullTimer = setInterval(() => { if (document.visibilityState === 'visible')
            pull(); }, 20000);
    }
    function stopLoops() { clearInterval(pullTimer); pullTimer = undefined; }
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible')
        pull();
    else if (meta.ready) {
        clearTimeout(timer);
        diffAndPush();
    } });
    window.addEventListener('online', () => { if (meta.ready) {
        diff();
        push().then(pull);
    } });
    window.addEventListener('offline', () => setStatus());
    window.addEventListener('pagehide', () => { if (meta.ready) {
        clearTimeout(timer);
        diff();
    } });
    /* ---------- início ---------- */
    async function init() {
        setStatus('local');
        base = await findServer();
        if (base === null) {
            // sem servidor: navegador local ou app sem internet — segue como antes; se já logou, fica tudo na fila
            setStatus(token() ? 'offline' : 'local');
            // app sem nuvem configurada ainda: segue local; o login fica no botão "Só neste aparelho" do menu
            if (isNative() && !token() && (localStorage.getItem(L.base) || DEFAULT_BASE) && !sessionStorage.getItem(L.off))
                showGate('Sem conexão com o servidor agora.', true);
            return;
        }
        if (!token()) {
            if (!sessionStorage.getItem(L.off))
                showGate();
            return;
        }
        try {
            if (!meta.ready)
                await bootstrap();
            else {
                diff();
                await push();
                await pull();
                startLoops();
            }
        }
        catch (e) {
            if (e.message !== 'login')
                setStatus('erro');
        }
    }
    // Ajustes: linha da nuvem
    const _settings = VIEWS.settings;
    VIEWS.settings = () => _settings()
        .replace('<p class="faint" style="margin-top:24px;font-size:13px">Os dados ficam salvos neste navegador. Exporte backups com frequência.</p>', `<div class="set-row"><div><h4>Nuvem</h4><p>${token() ? 'Dados sincronizados entre celular e PC (' + esc((user() || {}).email || '') + ').' : 'Entre para usar os mesmos dados em todos os aparelhos.'}</p></div>${btnI('cloud', token() ? 'Ver nuvem' : 'Entrar', 'data-act="cloud-panel"')}</div>
       <p class="faint" style="margin-top:24px;font-size:13px">${token() ? 'Os dados ficam na nuvem e numa cópia neste aparelho (funciona sem internet).' : 'Os dados ficam salvos neste navegador. Exporte backups com frequência.'}</p>`);
    document.addEventListener('DOMContentLoaded', () => setTimeout(init, 0));
    return { changed, status: () => status, pull, push: () => { diff(); return push(); }, api, base: () => base, token, _cursor: 0, _rows: [] };
})();

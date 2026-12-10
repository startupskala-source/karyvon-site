'use strict';
/* =========================================================
   Suporte (10/11/2026): mensagens do chat "Suporte Karyvon"
   do Sistema BTL (sistemabtl.com.br). Entra com a conta de
   atendimento do BTL (sidinei), lista as conversas, mostra
   mensagens e anexos e responde — tudo pela API do BTL.
   ========================================================= */
const SUP_API = 'https://sistemabtl.com.br/api/auth?a=';
const SUP_KEY = 'kv-btl-sessao';
const SUP_POLL_LISTA = 3000, SUP_POLL_CONVERSA = 3000; // SUP_TEMPO_REAL_V1: quase instantâneo
ICONS.headset = '<path d="M3 14v-2a9 9 0 0 1 18 0v2"/><path d="M21 15a2 2 0 0 1-2 2h-1v-6h1a2 2 0 0 1 2 2z"/><path d="M3 15a2 2 0 0 0 2 2h1v-6H5a2 2 0 0 0-2 2z"/><path d="M18 17v1a3 3 0 0 1-3 3h-3"/>';
ICONS.paperclip = '<path d="m21.4 11.1-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5"/>';
ICONS.send = '<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>';
const SUP = {
    sess: (() => { try {
        return JSON.parse(localStorage.getItem(SUP_KEY) || 'null');
    }
    catch (e) {
        return null;
    } })(),
    users: [], peer: '', msgs: [], peerNome: '', erro: '', carregando: false, enviando: false,
    draft: '', anexo: null, todos: false, filtro: '', lidos: {}, timer: 0, ultimaLista: 0,
};
try {
    SUP.lidos = JSON.parse(localStorage.getItem('kv-btl-lidos') || '{}');
}
catch (e) {
    SUP.lidos = {};
}
const supSalvarLidos = () => localStorage.setItem('kv-btl-lidos', JSON.stringify(SUP.lidos));
async function supApi(a, body) {
    const headers = { 'content-type': 'application/json' };
    if (SUP.sess && SUP.sess.token)
        headers['x-btl-session'] = SUP.sess.token;
    const r = await fetch(SUP_API + a, { method: 'POST', headers, body: JSON.stringify(body || {}) });
    const j = await r.json().catch(() => ({}));
    if (r.status === 401 && a !== 'login') {
        supSair(true);
        throw new Error('Sessão do BTL expirou — entre de novo.');
    }
    if (!r.ok || !j.ok)
        throw new Error(j.error || 'Falha ao falar com o BTL (HTTP ' + r.status + ').');
    return j;
}
/* conversas aguardando resposta = a última mensagem veio do usuário e ainda não foi aberta */
const supAguardando = u => u.last_id && u.last_from && u.last_from !== 'sidinei' && Number(SUP.lidos[u.usuario] || 0) < Number(u.last_id);
const supPendentes = () => SUP.users.filter(supAguardando).length;
async function supCarregarLista(silencioso) {
    if (!SUP.sess)
        return;
    try {
        const antes = new Set(SUP.users.filter(supAguardando).map(u => u.usuario + ':' + u.last_id));
        const j = await supApi('chat', { action: 'list' });
        if (!Array.isArray(j.users)) {
            SUP.erro = 'Esta conta não é a de atendimento. Entre com o usuário sidinei do BTL.';
            SUP.users = [];
        }
        else {
            SUP.users = j.users;
            SUP.erro = '';
            if (SUP.ultimaLista) {
                const novos = SUP.users.filter(supAguardando).filter(u => !antes.has(u.usuario + ':' + u.last_id) && u.usuario !== SUP.peer);
                novos.forEach(u => toast('Nova mensagem no Suporte: ' + (u.nome || u.usuario)));
            }
            // nenhuma conversa aberta (computador): abre sozinha a mais recente que espera resposta
            const prox = !SUP.peer && state.view === 'suporte' && matchMedia('(min-width: 900px)').matches && SUP.users.find(supAguardando);
            if (prox) {
                SUP.ultimaLista = Date.now();
                return supAbrir(prox.usuario);
            }
            SUP.ultimaLista = Date.now();
        }
    }
    catch (e) {
        if (!silencioso)
            SUP.erro = e.message;
    }
    supRedesenhar();
}
async function supAbrir(usuario) {
    SUP.peer = usuario;
    SUP.msgs = [];
    SUP.anexo = null;
    SUP.draft = '';
    SUP.carregando = true;
    supRedesenhar();
    await supCarregarConversa();
    setTimeout(() => { const t = $('#supTexto'); if (t && matchMedia('(min-width: 900px)').matches)
        t.focus(); }, 30);
}
async function supCarregarConversa() {
    if (!SUP.peer)
        return;
    const peer = SUP.peer;
    try {
        const j = await supApi('chat', { action: 'list', usuario: peer });
        if (SUP.peer !== peer)
            return;
        const mudou = (j.messages || []).length !== SUP.msgs.length || ((j.messages || []).slice(-1)[0] || {}).id !== (SUP.msgs.slice(-1)[0] || {}).id;
        SUP.msgs = j.messages || [];
        SUP.peerNome = (j.peer && j.peer.nome) || peer;
        SUP.erro = '';
        const ult = SUP.msgs.slice(-1)[0];
        if (ult) {
            SUP.lidos[peer] = Math.max(Number(SUP.lidos[peer] || 0), Number(ult.id));
            supSalvarLidos();
        }
        SUP.carregando = false;
        supRedesenhar(mudou);
    }
    catch (e) {
        SUP.carregando = false;
        SUP.erro = e.message;
        supRedesenhar();
    }
}
async function supEnviar() {
    const texto = SUP.draft.trim();
    if (SUP.enviando || !SUP.peer || (!texto && !SUP.anexo))
        return;
    SUP.enviando = true;
    supRedesenhar();
    try {
        await supApi('chat', { action: 'send', usuario: SUP.peer, texto, anexo: SUP.anexo || undefined });
        SUP.draft = '';
        SUP.anexo = null;
        await supCarregarConversa();
        supCarregarLista(true);
    }
    catch (e) {
        toast(e.message, 'warn');
    }
    SUP.enviando = false;
    supRedesenhar(true);
}
async function supBaixarAnexo(id) {
    try {
        const j = await supApi('chat', { action: 'attachment', usuario: SUP.peer, id: Number(id) });
        const a = document.createElement('a');
        a.href = j.anexo_data;
        a.download = j.anexo_nome || 'anexo';
        document.body.appendChild(a);
        a.click();
        a.remove();
    }
    catch (e) {
        toast(e.message, 'warn');
    }
}
async function supEntrar() {
    const u = ($('#supUser') || {}).value || '', p = ($('#supPass') || {}).value || '';
    if (!u.trim() || !p) {
        SUP.erro = 'Preencha usuário e senha do BTL.';
        return supRedesenhar();
    }
    SUP.carregando = true;
    SUP.erro = '';
    supRedesenhar();
    try {
        const j = await supApi('login', { u: u.trim(), p });
        SUP.sess = { token: j.token, usuario: j.usuario, nome: j.nome };
        localStorage.setItem(SUP_KEY, JSON.stringify(SUP.sess));
        SUP.carregando = false;
        await supCarregarLista();
        supAgendar();
    }
    catch (e) {
        SUP.carregando = false;
        SUP.erro = e.message;
        supRedesenhar();
    }
}
function supSair(expirou) {
    const tk = SUP.sess && SUP.sess.token;
    if (tk && !expirou)
        fetch(SUP_API + 'logout', { method: 'POST', headers: { 'content-type': 'application/json', 'x-btl-session': tk }, body: '{}' }).catch(() => { });
    SUP.sess = null;
    SUP.users = [];
    SUP.peer = '';
    SUP.msgs = [];
    SUP.ultimaLista = 0;
    localStorage.removeItem(SUP_KEY);
    supRedesenhar();
}
/* atualização automática: conversa aberta a cada 6 s, lista a cada 20 s (só com a aba visível) */
function supAgendar() {
    clearTimeout(SUP.timer);
    if (!SUP.sess)
        return;
    SUP.timer = setTimeout(async () => {
        const naTela = state.view === 'suporte' && !document.hidden;
        try {
            if (naTela && SUP.peer)
                await supCarregarConversa();
            // lista: 3 s com a aba Suporte aberta; 15 s em outras abas ou com o CRM em segundo plano (avisa mensagem nova)
            if (Date.now() - SUP.ultimaLista >= (naTela ? SUP_POLL_LISTA : 15000) - 200)
                await supCarregarLista(true);
        }
        finally {
            supAgendar();
        }
    }, SUP_POLL_CONVERSA);
}
/* ---------- tela ---------- */
const supHora = iso => { const d = new Date(iso); if (isNaN(+d))
    return ''; const h = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); return d.toDateString() === new Date().toDateString() ? h : d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) + ' ' + h; };
const supIniciais = n => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0]).join('').toUpperCase();
const supKb = n => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
const supTexto = t => esc(t).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>').replace(/\n/g, '<br>');
function supTelaLogin() {
    return `<div class="sup-login block">
    <div class="sup-login-ico">${ic('headset', 22)}</div>
    <h3>Conectar ao Sistema BTL</h3>
    <p>Entre com a conta de atendimento do BTL (<b>sidinei</b>) para receber aqui as mensagens que os usuários mandam pelo botão <b>Karyvon › Suporte</b>.</p>
    <label class="field"><span>Usuário ou e-mail do BTL</span><input id="supUser" autocomplete="username" value="sidinei"></label>
    <label class="field"><span>Senha</span><input id="supPass" type="password" autocomplete="current-password"></label>
    ${SUP.erro ? `<div class="sup-erro">${esc(SUP.erro)}</div>` : ''}
    <button class="btn primary" data-act="sup-entrar" ${SUP.carregando ? 'disabled' : ''}>${ic('headset', 15)}<span>${SUP.carregando ? 'Entrando…' : 'Entrar'}</span></button>
    <small>A senha vai direto para o BTL; o CRM guarda só a sessão neste aparelho.</small>
  </div>`;
}
function supTelaLista() {
    const q = SUP.filtro.trim().toLowerCase();
    let lista = SUP.users.filter(u => SUP.todos || u.last_id);
    if (q)
        lista = SUP.users.filter(u => (u.nome + ' ' + u.usuario).toLowerCase().includes(q));
    const itens = lista.map(u => {
        const pend = supAguardando(u);
        return `<button class="sup-conv ${SUP.peer === u.usuario ? 'on' : ''} ${pend ? 'pend' : ''}" data-act="sup-abrir" data-id="${esc(u.usuario)}">
      <span class="sup-av">${esc(supIniciais(u.nome || u.usuario))}</span>
      <span class="sup-conv-tx"><b>${esc(u.nome || u.usuario)}</b><small>${u.last_id ? (u.last_from === 'sidinei' ? 'Você respondeu' : 'Aguardando resposta') : esc(u.usuario)}</small></span>
      ${pend ? '<i class="sup-dot"></i>' : ''}</button>`;
    }).join('');
    return `<aside class="sup-lista">
    <label class="search">${ic('search', 15)}<input id="supFiltro" value="${esc(SUP.filtro)}" placeholder="Buscar usuário" autocomplete="off"></label>
    <div class="sup-lista-tabs">
      <button class="chip ${!SUP.todos ? 'on' : ''}" data-act="sup-todos" data-v="0">Conversas</button>
      <button class="chip ${SUP.todos ? 'on' : ''}" data-act="sup-todos" data-v="1">Todos os usuários</button>
    </div>
    <div class="sup-convs">${itens || `<div class="sup-vazio">${SUP.todos || q ? 'Nenhum usuário.' : 'Nenhuma conversa ainda. Quando alguém escrever no Suporte do BTL, aparece aqui.'}</div>`}</div>
  </aside>`;
}
function supTelaConversa() {
    if (!SUP.peer)
        return `<section class="sup-chat sup-chat-vazio">${empty('chat', 'Escolha uma conversa à esquerda.')}</section>`;
    const bolhas = SUP.msgs.map(m => {
        const meu = m.de_usuario === 'sidinei';
        const anexo = m.anexo_nome ? `<button class="sup-anexo" data-act="sup-anexo" data-id="${m.id}">${ic('paperclip', 14)}<span>${esc(m.anexo_nome)}</span><small>${m.anexo_tamanho ? supKb(m.anexo_tamanho) : ''}</small></button>` : '';
        return `<div class="sup-msg ${meu ? 'eu' : 'ele'}"><div class="sup-bolha">${m.texto ? `<div>${supTexto(m.texto)}</div>` : ''}${anexo}<time>${supHora(m.criado_em)}</time></div></div>`;
    }).join('');
    return `<section class="sup-chat">
    <header class="sup-chat-h">
      <button class="sup-voltar" data-act="sup-voltar" aria-label="Voltar">${ic('arrowLeft', 16)}</button>
      <span class="sup-av">${esc(supIniciais(SUP.peerNome || SUP.peer))}</span>
      <div><b>${esc(SUP.peerNome || SUP.peer)}</b><small>${esc(SUP.peer)} · Sistema BTL</small></div>
    </header>
    <div class="sup-msgs" id="supMsgs">${SUP.carregando && !SUP.msgs.length ? '<div class="sup-vazio">Carregando…</div>' : bolhas || '<div class="sup-vazio">Sem mensagens ainda. Escreva abaixo para iniciar.</div>'}</div>
    <footer class="sup-composer">
      ${SUP.anexo ? `<div class="sup-anexo-sel">${ic('paperclip', 14)}<span>${esc(SUP.anexo.nome)}</span><button data-act="sup-anexo-tirar" aria-label="Remover anexo">×</button></div>` : ''}
      <div class="sup-comp-row">
        <label class="sup-clip" title="Anexar arquivo ou imagem">${ic('paperclip', 17)}<input id="supArquivo" type="file" hidden></label>
        <textarea id="supTexto" rows="1" placeholder="Responder ${esc((SUP.peerNome || SUP.peer).split(' ')[0])}…">${esc(SUP.draft)}</textarea>
        <button class="sup-enviar" data-act="sup-enviar" ${SUP.enviando ? 'disabled' : ''} aria-label="Enviar">${ic('send', 17)}</button>
      </div>
    </footer>
  </section>`;
}
VIEWS.suporte = () => {
    if (!SUP.sess)
        return `<div class="page sup-page">${pageHead('Suporte', 'Mensagens do chat de suporte do Sistema BTL.')}${supTelaLogin()}</div>`;
    const pend = supPendentes();
    return `<div class="page sup-page">
    ${pageHead('Suporte', `Sistema BTL · ${pend ? `<b class="sup-pend">${pend} aguardando resposta</b>` : 'tudo respondido'}`, btnI('refresh', 'Atualizar', 'data-act="sup-atualizar"') + btnI('logout', 'Sair do BTL', 'data-act="sup-sair"'))}
    ${SUP.erro ? `<div class="sup-erro">${esc(SUP.erro)}</div>` : ''}
    <div class="sup-wrap ${SUP.peer ? 'com-conversa' : ''}">${supTelaLista()}${supTelaConversa()}</div>
  </div>`;
};
/* redesenha só se a aba Suporte estiver aberta; mantém a rolagem das mensagens */
function supRedesenhar(rolarFim) {
    if (state.view !== 'suporte') {
        supBadge();
        return;
    }
    const box = $('#supMsgs');
    const noFim = !box || box.scrollHeight - box.scrollTop - box.clientHeight < 60;
    const topo = box ? box.scrollTop : 0;
    render();
    const nb = $('#supMsgs');
    if (nb)
        nb.scrollTop = (rolarFim || noFim) ? nb.scrollHeight : topo;
    supAjustarTexto();
}
function supAjustarTexto() { const t = $('#supTexto'); if (t) {
    t.style.height = 'auto';
    t.style.height = Math.min(140, t.scrollHeight) + 'px';
} }
/* bolinha no menu com o nº de conversas aguardando resposta */
function supBadge() {
    const b = document.querySelector('#nav [data-view="suporte"]');
    if (!b)
        return;
    let s = b.querySelector('.badge');
    const n = supPendentes();
    if (!n) {
        if (s)
            s.remove();
        return;
    }
    if (!s) {
        s = document.createElement('span');
        s.className = 'badge';
        b.appendChild(s);
    }
    s.textContent = String(n);
}
/* entra no menu antes de "Ajustes" */
if (!NAV.some(n => n[0] === 'suporte'))
    NAV.splice(Math.max(0, NAV.findIndex(n => n[0] === 'settings')), 0, ['suporte', 'headset', 'Suporte']);
ICONS.arrowLeft = ICONS.arrowLeft || '<path d="M19 12H5M12 19l-7-7 7-7"/>';
ICONS.refresh = ICONS.refresh || '<path d="M21 12a9 9 0 1 1-2.6-6.4L21 8"/><path d="M21 3v5h-5"/>';
ICONS.logout = ICONS.logout || '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>';
const _supRender = render;
render = function () { _supRender(); supBadge(); };
/* eventos */
document.addEventListener('click', e => {
    const a = e.target.closest('[data-act^="sup-"]');
    if (!a)
        return;
    switch (a.dataset.act) {
        case 'sup-entrar':
            supEntrar();
            break;
        case 'sup-sair':
            if (confirm('Sair da conta do BTL neste CRM?'))
                supSair();
            break;
        case 'sup-atualizar':
            supCarregarLista();
            supCarregarConversa();
            break;
        case 'sup-abrir':
            supAbrir(a.dataset.id);
            break;
        case 'sup-voltar':
            SUP.peer = '';
            SUP.msgs = [];
            supRedesenhar();
            break;
        case 'sup-todos':
            SUP.todos = a.dataset.v === '1';
            supRedesenhar();
            break;
        case 'sup-enviar':
            supEnviar();
            break;
        case 'sup-anexo':
            supBaixarAnexo(a.dataset.id);
            break;
        case 'sup-anexo-tirar':
            SUP.anexo = null;
            supRedesenhar();
            break;
    }
});
document.addEventListener('input', e => {
    if (e.target.id === 'supTexto') {
        SUP.draft = e.target.value;
        supAjustarTexto();
    }
    if (e.target.id === 'supFiltro') {
        SUP.filtro = e.target.value;
        supRedesenhar();
    }
});
document.addEventListener('keydown', e => {
    if (e.target.id === 'supTexto' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        supEnviar();
    }
    if ((e.target.id === 'supPass' || e.target.id === 'supUser') && e.key === 'Enter') {
        e.preventDefault();
        supEntrar();
    }
});
document.addEventListener('change', e => {
    if (e.target.id !== 'supArquivo')
        return;
    const f = e.target.files && e.target.files[0];
    if (!f)
        return;
    if (f.size > 4 * 1024 * 1024)
        return toast('Anexo acima de 4 MB', 'warn');
    const r = new FileReader();
    r.onload = () => { SUP.anexo = { nome: f.name, tipo: f.type || 'application/octet-stream', data: String(r.result) }; supRedesenhar(); };
    r.readAsDataURL(f);
});
const supAoVoltar = () => { if (!document.hidden && SUP.sess) {
    supCarregarLista(true);
    if (state.view === 'suporte')
        supCarregarConversa();
} };
document.addEventListener('visibilitychange', supAoVoltar);
window.addEventListener('focus', supAoVoltar);
if (SUP.sess) {
    supCarregarLista(true);
    supAgendar();
}
render();

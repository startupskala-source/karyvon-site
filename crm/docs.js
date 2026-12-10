'use strict';
/* =========================================================
   Docs: páginas estilo Notion com editor de blocos,
   comando "/", atalhos markdown, subpáginas e modelos.
   ========================================================= */
Object.assign(ICONS, {
    grip: '<circle cx="9" cy="6" r="1.1"/><circle cx="15" cy="6" r="1.1"/><circle cx="9" cy="12" r="1.1"/><circle cx="15" cy="12" r="1.1"/><circle cx="9" cy="18" r="1.1"/><circle cx="15" cy="18" r="1.1"/>',
    text: '<path d="M4 7V5h16v2M9 19h6M12 5v14"/>',
    h1: '<path d="M4 6v12M12 6v12M4 12h8M17 10l3-2v10"/>',
    h2: '<path d="M4 6v12M12 6v12M4 12h8M16.5 10.5a2 2 0 1 1 3.4 1.6L16 18h4.5"/>',
    h3: '<path d="M4 6v12M12 6v12M4 12h8M16.5 8.5h4l-2.5 3.5a2.5 2.5 0 1 1-2 4"/>',
    bullets: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
    numbers: '<path d="M10 6h11M10 12h11M10 18h11M4 4.5h1.5V9M3.5 9h3M6.5 19.5h-3c0-1.5 3-2 3-3.5a1.5 1.5 0 0 0-3-.5"/>',
    todo: '<rect x="3" y="4" width="7" height="7" rx="1.5"/><path d="m3.5 17.5 2 2 4-4M14 7.5h7M14 17.5h7"/>',
    quote: '<path d="M6 17h3l2-4V7H5v6h3zM14 17h3l2-4V7h-6v6h3z"/>',
    callout: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M8 10h8M8 14h5"/>',
    divider: '<path d="M3 12h18"/><path d="M8 7h8M8 17h8" opacity=".35"/>',
    code: '<path d="m16 18 6-6-6-6M8 6l-6 6 6 6"/>',
    arrowUp: '<path d="M12 19V5M5 12l7-7 7 7"/>',
    arrowDown: '<path d="M12 5v14M19 12l-7 7-7-7"/>',
});
const BLOCKS = [
    ['p', 'Texto', 'text', 'Digite / para comandos'],
    ['h1', 'Título 1', 'h1', 'Título 1'],
    ['h2', 'Título 2', 'h2', 'Título 2'],
    ['h3', 'Título 3', 'h3', 'Título 3'],
    ['todo', 'Lista de tarefas', 'todo', 'Tarefa'],
    ['bullet', 'Lista com marcadores', 'bullets', 'Item'],
    ['number', 'Lista numerada', 'numbers', 'Item'],
    ['quote', 'Citação', 'quote', 'Citação'],
    ['callout', 'Destaque', 'callout', 'Destaque'],
    ['code', 'Código', 'code', 'Código'],
    ['divider', 'Divisor', 'divider', ''],
];
const btype = t => BLOCKS.find(b => b[0] === t) || BLOCKS[0];
const blk = (t = 'p', x = '') => ({ id: uid(), t, x, c: false });
const LISTS = ['bullet', 'number', 'todo'];
/* ---------- modelos (estrutura, sem dados) ---------- */
const T = (t, x = '') => [t, x];
const DOC_TPL = {
    blank: { name: 'Página em branco', desc: 'Comece do zero', icon: 'page', color: 'gray', title: '', blocks: () => [T('p')] },
    briefing: {
        name: 'Briefing de site', desc: 'Roteiro da reunião inicial', icon: 'globe', color: 'blue', title: 'Briefing de site',
        blocks: () => [T('callout', 'Preencha durante a reunião de briefing com o cliente.'),
            T('h2', 'Sobre o negócio'), T('bullet', 'O que a empresa faz e qual o diferencial?'), T('bullet', 'Quem é o cliente ideal?'), T('bullet', 'Principais concorrentes:'),
            T('h2', 'Objetivo do site'), T('todo', 'Gerar contatos pelo WhatsApp'), T('todo', 'Vender online'), T('todo', 'Passar credibilidade / portfólio'), T('todo', 'Aparecer no Google'),
            T('h2', 'Conteúdo'), T('bullet', 'Páginas necessárias:'), T('bullet', 'Textos e fotos: o cliente envia ou produzimos?'), T('bullet', 'Sites de referência:'),
            T('h2', 'Técnico'), T('bullet', 'Domínio e hospedagem atuais:'), T('bullet', 'Integrações (WhatsApp, pixel, pagamentos, CRM):'),
            T('h2', 'Prazo e investimento'), T('bullet', 'Data desejada de lançamento:'), T('bullet', 'Faixa de investimento:')],
    },
    software: {
        name: 'Briefing de software', desc: 'Escopo de sistema ou app', icon: 'code', color: 'purple', title: 'Briefing de software',
        blocks: () => [T('h2', 'Problema'), T('p', 'Qual dor o sistema resolve e como é feito hoje?'),
            T('h2', 'Usuários e perfis de acesso'), T('bullet', 'Quem usa:'), T('bullet', 'Permissões por perfil:'),
            T('h2', 'Funcionalidades do MVP'), T('todo', ''), T('h2', 'Para depois do MVP'), T('bullet', ''),
            T('h2', 'Integrações'), T('bullet', 'APIs, pagamentos, ERP, WhatsApp:'),
            T('h2', 'Plataforma'), T('todo', 'Web'), T('todo', 'Android'), T('todo', 'iOS'),
            T('h2', 'Prazo e investimento'), T('bullet', 'Prazo:'), T('bullet', 'Orçamento:')],
    },
    meeting: {
        name: 'Ata de reunião', desc: 'Pauta, decisões e próximos passos', icon: 'video', color: 'orange', title: 'Ata de reunião',
        blocks: () => [T('p', 'Data: '), T('p', 'Participantes: '), T('h2', 'Pauta'), T('bullet', ''), T('h2', 'Decisões'), T('bullet', ''), T('h2', 'Próximos passos'), T('todo', '')],
    },
    script: {
        name: 'Script de prospecção', desc: 'Abordagem e objeções', icon: 'radar', color: 'green', title: 'Script de prospecção',
        blocks: () => [T('callout', 'Use com os contatos da Prosp.Ativa. Personalize com o nome da empresa e da cidade.'),
            T('h2', 'Abertura'), T('quote', 'Olá! Encontrei a sua empresa no Google e tenho uma ideia para trazer mais clientes pelo digital. Posso te mostrar em 2 minutos?'),
            T('h2', 'Perguntas de diagnóstico'), T('number', 'Hoje, de onde vêm os seus clientes?'), T('number', 'Vocês têm site? Ele gera contatos?'), T('number', 'Quanto vale um cliente novo para vocês?'),
            T('h2', 'Objeções'), T('h3', '"Está caro"'), T('p', ''), T('h3', '"Já tenho Instagram"'), T('p', ''), T('h3', '"Vou pensar"'), T('p', ''),
            T('h2', 'Fechamento'), T('p', '')],
    },
    onboarding: {
        name: 'Onboarding de cliente', desc: 'Checklist do início do projeto', icon: 'checkCircle', color: 'yellow', title: 'Onboarding de cliente',
        blocks: () => [T('todo', 'Contrato assinado'), T('todo', 'Entrada recebida'), T('todo', 'Grupo no WhatsApp criado'), T('todo', 'Acessos recebidos (domínio, hospedagem, redes)'),
            T('todo', 'Materiais recebidos (logo, fotos, textos)'), T('todo', 'Reunião de kickoff'), T('todo', 'Cronograma enviado ao cliente')],
    },
    delivery: {
        name: 'Checklist de entrega', desc: 'Antes de publicar o site', icon: 'award', color: 'pink', title: 'Checklist de entrega de site',
        blocks: () => [T('h2', 'Qualidade'), T('todo', 'Testado no celular, tablet e desktop'), T('todo', 'Formulários e botão de WhatsApp funcionando'), T('todo', 'Textos revisados'),
            T('h2', 'Técnico'), T('todo', 'SSL ativo (https)'), T('todo', 'SEO básico: título, descrição, sitemap'), T('todo', 'Velocidade acima de 90 no PageSpeed'), T('todo', 'Analytics e pixel instalados'), T('todo', 'Backup configurado'),
            T('h2', 'Entrega'), T('todo', 'Treinamento do cliente'), T('todo', 'Acessos entregues'), T('todo', 'Saldo final recebido')],
    },
};
/* ---------- dados ---------- */
const doc = id => db.docs.find(d => d.id === id);
const curDoc = () => state.view === 'docs' && state.arg ? doc(state.arg) : state.view === 'tab' && typeof tabDoc === 'function' ? tabDoc() : null;
const docTitle = d => d.title || 'Sem título';
const strip = h => { const t = document.createElement('div'); t.innerHTML = h || ''; return t.textContent.trim(); };
const preview = d => esc((d.blocks.map(b => strip(b.x)).find(Boolean) || 'Página vazia').slice(0, 100));
function clean(html) {
    const tpl = document.createElement('template');
    tpl.innerHTML = html || '';
    const walk = node => [...node.childNodes].forEach(n => {
        if (n.nodeType === 3)
            return;
        if (n.nodeType !== 1) {
            n.remove();
            return;
        }
        walk(n);
        const tg = n.tagName.toLowerCase();
        if (['b', 'strong', 'i', 'em', 'u', 's', 'code', 'br', 'a'].includes(tg)) {
            [...n.attributes].forEach(at => { if (!(tg === 'a' && at.name === 'href' && /^(https?:|mailto:|tel:)/i.test(at.value)))
                n.removeAttribute(at.name); });
            if (tg === 'a') {
                n.setAttribute('target', '_blank');
                n.setAttribute('rel', 'noopener');
            }
        }
        else
            n.replaceWith(...n.childNodes);
    });
    walk(tpl.content);
    return tpl.innerHTML.replace(/^(<br>)+$/, '');
}
function createDoc({ parent = '', tpl = 'blank', clientId = '' } = {}) {
    const t = DOC_TPL[tpl] || DOC_TPL.blank, c = clientId && client(clientId);
    const d = {
        id: uid(), parentId: parent, clientId, fav: false, createdAt: Date.now(), updatedAt: Date.now(),
        title: t.title ? (c ? `${t.title} · ${c.company || c.name}` : t.title) : '',
        blocks: t.blocks().map(([ty, x]) => blk(ty, esc(x))),
    };
    db.docs.push(d);
    if (parent) {
        state.docOpen = state.docOpen || {};
        state.docOpen[parent] = true;
    }
    save();
    return d;
}
let docTimer = null;
function touchDoc(d) {
    d.updatedAt = Date.now();
    const sv = $('#docSaved');
    if (sv)
        sv.textContent = 'Salvando…';
    clearTimeout(docTimer);
    docTimer = setTimeout(() => { save(); const s2 = $('#docSaved'); if (s2)
        s2.textContent = 'Salvo'; refreshTree(); }, 450);
}
/* ---------- menu lateral: favoritos + árvore de páginas ---------- */
function docsSidebar() {
    const active = state.view === 'docs' ? state.arg : '';
    const open = state.docOpen || {};
    const node = (d, depth) => {
        const kids = db.docs.filter(x => x.parentId === d.id);
        return `<div class="tree-row ${active === d.id ? 'active' : ''}" style="padding-left:${4 + depth * 14}px">
      <button class="tree-tog" data-act="tree-tog" data-id="${d.id}" ${kids.length ? '' : 'style="visibility:hidden"'} aria-label="Expandir">${ic(open[d.id] ? 'chevDown' : 'chevR', 13)}</button>
      <button class="tree-link" data-act="nav" data-view="docs" data-arg="${d.id}">${ic('page', 14)}<span>${esc(docTitle(d))}</span></button>
      <button class="tree-add" data-act="doc-new" data-parent="${d.id}" title="Nova subpágina" aria-label="Nova subpágina">${ic('plus', 13)}</button>
    </div>${open[d.id] ? kids.map(k => node(k, depth + 1)).join('') : ''}`;
    };
    const favs = db.docs.filter(d => d.fav);
    const roots = db.docs.filter(d => !d.tabId && (!d.parentId || !doc(d.parentId))).sort((a, b) => a.createdAt - b.createdAt);
    return `<div id="docTree">
    ${favs.length ? `<div class="side-label">Favoritos</div>${favs.map(d => `<div class="tree-row ${active === d.id ? 'active' : ''}"><span class="tree-tog"></span><button class="tree-link" data-act="nav" data-view="docs" data-arg="${d.id}">${ic('star', 14)}<span>${esc(docTitle(d))}</span></button></div>`).join('')}` : ''}
    <div class="side-label side-label-row">Páginas<button class="tree-add show" data-act="doc-new" title="Nova página" aria-label="Nova página">${ic('plus', 14)}</button></div>
    ${roots.map(d => node(d, 0)).join('') || `<button class="side-item" data-act="doc-new">${ic('plus', 16)}<span>Nova página</span></button>`}
  </div>`;
}
function refreshTree() { const t = $('#docTree'); if (t)
    t.outerHTML = docsSidebar(); }
/* ---------- views ---------- */
const docCard = d => `<div class="doc-card" data-act="nav" data-view="docs" data-arg="${d.id}">
  <span class="doc-card-ico">${ic('page', 16)}</span><div class="doc-card-b"><b>${esc(docTitle(d))}</b><small>${preview(d)}</small></div>
  <span class="faint doc-card-t">${ago(d.updatedAt)}</span></div>`;
VIEWS.docs = () => {
    const d = state.arg && doc(state.arg);
    if (d)
        return docEditor(d);
    const all = db.docs.filter(x => !x.tabId && matchQ('docs', x.title, x.blocks.map(b => strip(b.x)).join(' '))).sort((a, b) => b.updatedAt - a.updatedAt);
    return `<div class="page">
    ${pageHead('Docs', 'A wiki da agência: briefings, scripts, atas e processos.', btnI('plus', 'Nova página', 'data-act="doc-new"', 'primary'))}
    <div class="tpl-h">Começar com um modelo</div>
    <div class="tpl-grid">${Object.entries(DOC_TPL).map(([k, t]) => `<button class="tpl c-${t.color}" data-act="doc-new" data-tpl="${k}"><span class="tpl-ico">${ic(t.icon, 17)}</span><b>${t.name}</b><small>${t.desc}</small></button>`).join('')}</div>
    <div class="tpl-h tpl-h-row"><span>Todas as páginas <span class="faint">${db.docs.length}</span></span>${db.docs.length ? searchBox('docs', 'Buscar nas páginas') : ''}</div>
    ${all.length ? `<div class="doc-list">${all.map(docCard).join('')}</div>` : empty('book', db.docs.length ? 'Nada encontrado.' : 'Nenhuma página ainda. Crie uma ou use um modelo.')}
  </div>`;
};
function blockHtml(b, n) {
    const t = b.t;
    const handle = `<span class="blk-handle" data-act="blk-menu" data-bid="${b.id}" draggable="true" title="Arraste para mover · clique para opções">${ic('grip', 14)}</span>`;
    if (t === 'divider')
        return `<div class="blk blk-divider" data-bid="${b.id}">${handle}<hr></div>`;
    const pre = t === 'todo' ? `<button class="check ${b.c ? 'on' : ''}" data-act="blk-check" data-bid="${b.id}" aria-label="Concluir"></button>`
        : t === 'bullet' ? '<span class="blk-bul"></span>'
            : t === 'number' ? `<span class="blk-num">${n}.</span>`
                : t === 'callout' ? `<span class="blk-cal">${ic('alert', 17)}</span>` : '';
    return `<div class="blk blk-${t} ${t === 'todo' && b.c ? 'done' : ''}" data-bid="${b.id}">${handle}${pre}<div class="blk-text" contenteditable="true" data-bid="${b.id}" data-ph="${btype(t)[3]}" spellcheck="${t === 'code' ? 'false' : 'true'}">${clean(b.x)}</div></div>`;
}
function blocksHtml(d) { let n = 0; return d.blocks.map(b => { n = b.t === 'number' ? n + 1 : 0; return blockHtml(b, n); }).join(''); }
function docEditor(d) {
    const kids = db.docs.filter(x => x.parentId === d.id);
    const trail = [];
    for (let p = d.parentId && doc(d.parentId); p; p = p.parentId && doc(p.parentId))
        trail.unshift(p);
    return `<div class="page doc-page" data-doc="${d.id}">
    <div class="doc-bar">
      <div class="doc-trail"><a data-act="nav" data-view="docs">Docs</a>${trail.map(t => `<span>/</span><a data-act="nav" data-view="docs" data-arg="${t.id}">${esc(docTitle(t))}</a>`).join('')}<span>/</span><b>${esc(docTitle(d))}</b></div>
      <div class="doc-tools"><span class="faint" id="docSaved">Salvo</span>
        <button class="icon-btn ${d.fav ? 'fav-on' : ''}" data-act="doc-fav" title="${d.fav ? 'Remover dos favoritos' : 'Favoritar'}" aria-label="Favoritar">${ic('star', 17)}</button>
        <button class="icon-btn" data-act="doc-menu" aria-label="Mais opções">${ic('more', 17)}</button></div>
    </div>
    <h1 class="doc-title" contenteditable="true" data-ph="Sem título" spellcheck="false">${esc(d.title)}</h1>
    <div class="doc-props">
      <label class="dprop"><span class="dprop-l">${ic('user', 14)}Cliente</span><select data-doc-client aria-label="Cliente">${optionList([['', 'Nenhum'], ...db.clients.map(c => [c.id, c.company || c.name])], d.clientId)}</select></label>
      <div class="dprop"><span class="dprop-l">${ic('clock', 14)}Editado</span><span>${ago(d.updatedAt)}</span></div>
    </div>
    <div class="blocks" id="blocks">${blocksHtml(d)}</div>
    <div class="add-block" data-act="blk-add-end">${ic('plus', 15)}<span>Adicionar bloco</span></div>
    <div class="subpages"><div class="tpl-h">Subpáginas <span class="faint">${kids.length}</span></div>
      ${kids.length ? `<div class="doc-list">${kids.map(docCard).join('')}</div>` : ''}
      <button class="link" data-act="doc-new" data-parent="${d.id}">${ic('plus', 13)} Nova subpágina</button></div>
  </div>`;
}
/* ---------- edição ---------- */
function redrawBlocks(focusId, pos) {
    const d = curDoc(), box = $('#blocks');
    if (!d || !box)
        return;
    box.innerHTML = blocksHtml(d);
    if (focusId)
        focusBlock(focusId, pos);
}
function focusBlock(id, pos = 'end') {
    const el = $(`.blk-text[data-bid="${id}"]`);
    if (!el)
        return;
    el.focus();
    if (typeof pos === 'number')
        return setCaret(el, pos);
    const r = document.createRange();
    r.selectNodeContents(el);
    r.collapse(pos === 'start');
    const s = getSelection();
    s.removeAllRanges();
    s.addRange(r);
}
function setCaret(el, off) {
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let n, left = off;
    while ((n = w.nextNode())) {
        if (left <= n.length) {
            const r = document.createRange();
            r.setStart(n, left);
            r.collapse(true);
            const s = getSelection();
            s.removeAllRanges();
            s.addRange(r);
            return;
        }
        left -= n.length;
    }
    focusBlock(el.dataset.bid, 'end');
}
function caretOffset(el) {
    const s = getSelection();
    if (!s.rangeCount)
        return 0;
    const r = s.getRangeAt(0), pre = r.cloneRange();
    pre.selectNodeContents(el);
    pre.setEnd(r.startContainer, r.startOffset);
    return pre.toString().length;
}
const blockOf = el => { const d = curDoc(); if (!d || !el)
    return {}; const i = d.blocks.findIndex(b => b.id === el.dataset.bid); return { d, i, b: d.blocks[i] }; };
const neighbor = (d, i, dir) => { for (let j = i + dir; j >= 0 && j < d.blocks.length; j += dir)
    if (d.blocks[j].t !== 'divider')
        return d.blocks[j].id; return null; };
function setType(d, b, type) {
    if (type === 'divider') {
        b.t = 'divider';
        b.x = '';
        const nb = blk();
        d.blocks.splice(d.blocks.indexOf(b) + 1, 0, nb);
        touchDoc(d);
        redrawBlocks(nb.id, 'start');
        return;
    }
    b.t = type;
    touchDoc(d);
    redrawBlocks(b.id, 'end');
}
/* menu "/" */
const slash = { open: false, bid: null, sel: 0, items: [] };
function popover(id, html, anchor) {
    let m = document.getElementById(id);
    if (!m) {
        m = document.createElement('div');
        m.id = id;
        m.className = 'pop';
        document.body.appendChild(m);
    }
    m.innerHTML = html;
    const r = anchor.getBoundingClientRect(), h = Math.min(m.scrollHeight, 340);
    m.style.left = Math.max(8, Math.min(r.left, innerWidth - 268)) + 'px';
    m.style.top = (r.bottom + 6 + h > innerHeight ? Math.max(8, r.top - h - 6) : r.bottom + 6) + 'px';
    return m;
}
function closePops() { slash.open = false; slash.sel = 0; ['slash', 'bmenu'].forEach(i => document.getElementById(i)?.remove()); }
function openSlash(el, q) {
    const qq = q.toLowerCase();
    slash.items = BLOCKS.filter(b => !qq || b[1].toLowerCase().includes(qq) || b[0].startsWith(qq));
    slash.open = true;
    slash.bid = el.dataset.bid;
    slash.sel = Math.min(slash.sel, Math.max(0, slash.items.length - 1));
    popover('slash', `<div class="pop-h">Blocos</div>${slash.items.map((b, i) => `<button class="pop-i ${i === slash.sel ? 'sel' : ''}" data-act="slash-pick" data-v="${b[0]}"><span class="pop-ico">${ic(b[2], 16)}</span>${b[1]}</button>`).join('') || '<div class="pop-h">Nenhum bloco encontrado</div>'}`, el);
}
function pickSlash(type) {
    const d = curDoc(), b = d && d.blocks.find(x => x.id === slash.bid);
    closePops();
    if (!b)
        return;
    b.x = '';
    setType(d, b, type);
}
/* entrada de texto: salva e aplica atalhos */
const MD = [['### ', 'h3'], ['## ', 'h2'], ['# ', 'h1'], ['- ', 'bullet'], ['* ', 'bullet'], ['1. ', 'number'], ['[] ', 'todo'], ['[ ] ', 'todo'], ['> ', 'quote'], ['``` ', 'code']];
document.addEventListener('input', e => {
    const t = e.target;
    if (t.classList && t.classList.contains('doc-title')) {
        const d = curDoc();
        if (!d)
            return;
        d.title = t.textContent.replace(/\s+/g, ' ').trim();
        const crumb = $('.doc-trail b');
        if (crumb)
            crumb.textContent = docTitle(d);
        touchDoc(d);
        return;
    }
    if (t.matches && t.matches('[data-doc-client]')) {
        const d = curDoc();
        if (d) {
            d.clientId = t.value;
            touchDoc(d);
        }
        return;
    }
    if (!t.classList || !t.classList.contains('blk-text'))
        return;
    const { d, b } = blockOf(t);
    if (!b)
        return;
    const txt = t.textContent.replace(/ /g, ' ');
    if (b.t === 'p') {
        const hit = MD.find(([k]) => txt.startsWith(k));
        if (hit) {
            const off = Math.max(0, caretOffset(t) - hit[0].length);
            b.x = esc(txt.slice(hit[0].length));
            setType(d, b, hit[1]);
            focusBlock(b.id, off);
            return;
        }
        if (txt === '---') {
            b.x = '';
            setType(d, b, 'divider');
            return;
        }
    }
    if (txt.startsWith('/'))
        openSlash(t, txt.slice(1));
    else if (slash.open)
        closePops();
    b.x = clean(t.innerHTML);
    touchDoc(d);
});
/* Enter / Backspace via beforeinput: funciona também no teclado do Android */
document.addEventListener('beforeinput', e => {
    const t = e.target;
    if (t.classList && t.classList.contains('doc-title') && e.inputType === 'insertParagraph') {
        e.preventDefault();
        const d = curDoc();
        if (!d)
            return;
        if (!d.blocks.length)
            d.blocks.push(blk());
        redrawBlocks(d.blocks[0].id, 'start');
        return;
    }
    if (!t.classList || !t.classList.contains('blk-text'))
        return;
    const { d, i, b } = blockOf(t);
    if (!b)
        return;
    if (e.inputType === 'insertParagraph') {
        e.preventDefault();
        if (slash.open) {
            const it = slash.items[slash.sel];
            if (it)
                pickSlash(it[0]);
            else
                closePops();
            return;
        }
        if (b.t === 'code') {
            document.execCommand('insertLineBreak');
            return;
        }
        if (!t.textContent.trim() && b.t !== 'p') {
            b.t = 'p';
            touchDoc(d);
            redrawBlocks(b.id, 'start');
            return;
        }
        const sel = getSelection();
        if (!sel.rangeCount)
            return;
        const r = sel.getRangeAt(0);
        r.deleteContents();
        const after = document.createRange();
        after.selectNodeContents(t);
        after.setStart(r.endContainer, r.endOffset);
        const box = document.createElement('div');
        box.appendChild(after.extractContents());
        b.x = clean(t.innerHTML);
        const nb = blk(LISTS.includes(b.t) ? b.t : 'p', clean(box.innerHTML));
        d.blocks.splice(i + 1, 0, nb);
        touchDoc(d);
        redrawBlocks(nb.id, 'start');
        return;
    }
    if (e.inputType === 'deleteContentBackward' && getSelection().isCollapsed && caretOffset(t) === 0) {
        if (b.t !== 'p') {
            e.preventDefault();
            b.t = 'p';
            b.x = clean(t.innerHTML);
            touchDoc(d);
            redrawBlocks(b.id, 'start');
            return;
        }
        if (i === 0)
            return;
        e.preventDefault();
        const prev = d.blocks[i - 1];
        if (prev.t === 'divider') {
            d.blocks.splice(i - 1, 1);
            touchDoc(d);
            redrawBlocks(b.id, 'start');
            return;
        }
        const off = strip(prev.x).length;
        prev.x = clean((prev.x || '') + t.innerHTML);
        d.blocks.splice(i, 1);
        touchDoc(d);
        redrawBlocks(prev.id, off);
    }
});
/* navegação por teclado + formatação */
document.addEventListener('keydown', e => {
    if (slash.open && document.getElementById('slash')) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            e.stopPropagation();
            slash.sel = (slash.sel + (e.key === 'ArrowDown' ? 1 : -1) + slash.items.length) % Math.max(1, slash.items.length);
            $$('#slash .pop-i').forEach((x, i) => x.classList.toggle('sel', i === slash.sel));
            return;
        }
        if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            closePops();
            return;
        }
    }
    const t = e.target;
    if (!t.classList || !t.classList.contains('blk-text'))
        return;
    const { d, i, b } = blockOf(t);
    if (!b)
        return;
    if (e.key === 'ArrowUp' && caretOffset(t) === 0) {
        const p = neighbor(d, i, -1);
        if (p) {
            e.preventDefault();
            focusBlock(p, 'end');
        }
    }
    if (e.key === 'ArrowDown' && caretOffset(t) >= t.textContent.length) {
        const n = neighbor(d, i, 1);
        if (n) {
            e.preventDefault();
            focusBlock(n, 'start');
        }
    }
    if ((e.ctrlKey || e.metaKey) && ['b', 'i', 'u'].includes(e.key.toLowerCase())) {
        e.preventDefault();
        e.stopPropagation();
        document.execCommand({ b: 'bold', i: 'italic', u: 'underline' }[e.key.toLowerCase()]);
        b.x = clean(t.innerHTML);
        touchDoc(d);
    }
    if (e.key === 'Escape') {
        t.blur();
        e.stopPropagation();
    }
}, true);
/* colar como texto simples */
document.addEventListener('paste', e => {
    const t = e.target.closest && e.target.closest('.blk-text, .doc-title');
    if (!t)
        return;
    e.preventDefault();
    const text = (e.clipboardData || window.clipboardData).getData('text/plain');
    const lines = text.replace(/\r/g, '').split('\n');
    if (lines.length === 1 || t.classList.contains('doc-title')) {
        document.execCommand('insertText', false, lines.join(' '));
        return;
    }
    const { d, i, b } = blockOf(t);
    if (!b)
        return;
    document.execCommand('insertText', false, lines.shift());
    b.x = clean(t.innerHTML);
    const added = lines.map(l => blk(LISTS.includes(b.t) ? b.t : 'p', esc(l)));
    d.blocks.splice(i + 1, 0, ...added);
    touchDoc(d);
    redrawBlocks(added[added.length - 1].id, 'end');
});
document.addEventListener('mousedown', e => { if (!e.target.closest('.pop') && !e.target.closest('.blk-handle') && !e.target.closest('[data-act="doc-menu"]'))
    closePops(); }, true);
document.addEventListener('scroll', e => { if (e.target.closest && e.target.closest('.pop'))
    return; if (document.getElementById('bmenu'))
    closePops(); }, true);
/* arrastar blocos pela alça */
let dragBid = null;
document.addEventListener('dragstart', e => {
    const h = e.target.closest && e.target.closest('.blk-handle');
    if (!h)
        return;
    dragBid = h.dataset.bid;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', dragBid);
    const row = h.closest('.blk');
    if (row) {
        e.dataTransfer.setDragImage(row, 20, 14);
        setTimeout(() => row.classList.add('dragging'), 0);
    }
});
document.addEventListener('dragover', e => {
    if (!dragBid)
        return;
    const row = e.target.closest && e.target.closest('.blk');
    if (!row)
        return;
    e.preventDefault();
    const below = e.clientY > row.getBoundingClientRect().top + row.offsetHeight / 2;
    $$('.blk.drop-a, .blk.drop-b').forEach(x => x.classList.remove('drop-a', 'drop-b'));
    row.classList.add(below ? 'drop-b' : 'drop-a');
});
document.addEventListener('drop', e => {
    if (!dragBid)
        return;
    const row = e.target.closest && e.target.closest('.blk');
    const d = curDoc();
    if (row && d && row.dataset.bid !== dragBid) {
        e.preventDefault();
        const below = row.classList.contains('drop-b');
        const from = d.blocks.findIndex(b => b.id === dragBid);
        const [mv] = d.blocks.splice(from, 1);
        let to = d.blocks.findIndex(b => b.id === row.dataset.bid);
        if (below)
            to += 1;
        d.blocks.splice(to, 0, mv);
        touchDoc(d);
        redrawBlocks();
    }
    dragBid = null;
});
document.addEventListener('dragend', () => { dragBid = null; $$('.blk.dragging, .blk.drop-a, .blk.drop-b').forEach(x => x.classList.remove('dragging', 'drop-a', 'drop-b')); });
/* ---------- ações ---------- */
ACTIONS['doc-new'] = a => {
    const d = createDoc({ parent: a.dataset.parent || '', tpl: a.dataset.tpl || 'blank', clientId: a.dataset.client || '' });
    closeModal();
    closeMenu();
    go('docs', d.id);
    setTimeout(() => { if (!d.title)
        $('.doc-title')?.focus(); }, 60);
};
ACTIONS['tree-tog'] = a => { state.docOpen = state.docOpen || {}; state.docOpen[a.dataset.id] = !state.docOpen[a.dataset.id]; refreshTree(); };
ACTIONS['doc-fav'] = () => { const d = curDoc(); if (!d)
    return; d.fav = !d.fav; save(); render(); toast(d.fav ? 'Adicionada aos favoritos' : 'Removida dos favoritos'); };
ACTIONS['slash-pick'] = a => pickSlash(a.dataset.v);
ACTIONS['blk-check'] = a => {
    const d = curDoc(), b = d && d.blocks.find(x => x.id === a.dataset.bid);
    if (!b)
        return;
    b.c = !b.c;
    touchDoc(d);
    const row = a.closest('.blk');
    row.classList.toggle('done', b.c);
    a.classList.toggle('on', b.c);
};
ACTIONS['blk-add-end'] = () => {
    const d = curDoc();
    if (!d)
        return;
    const last = d.blocks[d.blocks.length - 1];
    if (last && last.t === 'p' && !strip(last.x))
        return focusBlock(last.id, 'end');
    const nb = blk();
    d.blocks.push(nb);
    touchDoc(d);
    redrawBlocks(nb.id, 'start');
};
ACTIONS['blk-menu'] = a => {
    const bid = a.dataset.bid;
    closePops();
    popover('bmenu', `<div class="pop-h">Transformar em</div>
    ${BLOCKS.map(b => `<button class="pop-i" data-act="blk-turn" data-bid="${bid}" data-v="${b[0]}"><span class="pop-ico">${ic(b[2], 15)}</span>${b[1]}</button>`).join('')}
    <div class="pop-sep"></div>
    <button class="pop-i" data-act="blk-op" data-op="up" data-bid="${bid}"><span class="pop-ico">${ic('arrowUp', 15)}</span>Mover para cima</button>
    <button class="pop-i" data-act="blk-op" data-op="down" data-bid="${bid}"><span class="pop-ico">${ic('arrowDown', 15)}</span>Mover para baixo</button>
    <button class="pop-i" data-act="blk-op" data-op="dup" data-bid="${bid}"><span class="pop-ico">${ic('copy', 15)}</span>Duplicar</button>
    <button class="pop-i danger" data-act="blk-op" data-op="del" data-bid="${bid}"><span class="pop-ico">${ic('trash', 15)}</span>Excluir bloco</button>`, a);
};
ACTIONS['blk-turn'] = a => {
    const d = curDoc(), b = d && d.blocks.find(x => x.id === a.dataset.bid);
    closePops();
    if (!b)
        return;
    if (a.dataset.v === 'divider')
        b.x = '';
    setType(d, b, a.dataset.v);
};
ACTIONS['blk-op'] = a => {
    const d = curDoc();
    closePops();
    if (!d)
        return;
    const i = d.blocks.findIndex(b => b.id === a.dataset.bid);
    if (i < 0)
        return;
    const op = a.dataset.op, b = d.blocks[i];
    if (op === 'up' && i > 0)
        [d.blocks[i - 1], d.blocks[i]] = [d.blocks[i], d.blocks[i - 1]];
    if (op === 'down' && i < d.blocks.length - 1)
        [d.blocks[i + 1], d.blocks[i]] = [d.blocks[i], d.blocks[i + 1]];
    if (op === 'dup')
        d.blocks.splice(i + 1, 0, { ...b, id: uid() });
    if (op === 'del') {
        d.blocks.splice(i, 1);
        if (!d.blocks.length)
            d.blocks.push(blk());
    }
    touchDoc(d);
    redrawBlocks();
};
ACTIONS['doc-menu'] = a => {
    closePops();
    popover('bmenu', `<button class="pop-i" data-act="doc-op" data-op="dup"><span class="pop-ico">${ic('copy', 15)}</span>Duplicar página</button>
    <button class="pop-i" data-act="doc-op" data-op="copy"><span class="pop-ico">${ic('text', 15)}</span>Copiar como texto</button>
    <button class="pop-i" data-act="doc-op" data-op="sub"><span class="pop-ico">${ic('plus', 15)}</span>Nova subpágina</button>
    <div class="pop-sep"></div>
    <button class="pop-i danger" data-act="doc-op" data-op="del"><span class="pop-ico">${ic('trash', 15)}</span>Excluir página</button>`, a);
};
const docMarkdown = d => {
    let n = 0;
    return `# ${docTitle(d)}\n\n` + d.blocks.map(b => {
        n = b.t === 'number' ? n + 1 : 0;
        const x = strip(b.x);
        return { h1: `# ${x}`, h2: `## ${x}`, h3: `### ${x}`, bullet: `- ${x}`, number: `${n}. ${x}`, todo: `- [${b.c ? 'x' : ' '}] ${x}`, quote: `> ${x}`, callout: `> ${x}`, code: '```\n' + x + '\n```', divider: '---' }[b.t] || x;
    }).join('\n');
};
ACTIONS['doc-op'] = a => {
    const d = curDoc();
    closePops();
    if (!d)
        return;
    const op = a.dataset.op;
    if (op === 'dup') {
        const c = { ...d, id: uid(), title: docTitle(d) + ' (cópia)', fav: false, createdAt: Date.now(), updatedAt: Date.now(), blocks: d.blocks.map(b => ({ ...b, id: uid() })) };
        db.docs.push(c);
        save();
        go('docs', c.id);
        toast('Página duplicada');
    }
    if (op === 'copy') {
        const txt = docMarkdown(d);
        (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast('Texto copiado'), () => prompt('Copie o texto:', txt));
    }
    if (op === 'sub')
        ACTIONS['doc-new']({ dataset: { parent: d.id } });
    if (op === 'del') {
        const ids = new Set([d.id]);
        let grew = true;
        while (grew) {
            grew = false;
            db.docs.forEach(x => { if (x.parentId && ids.has(x.parentId) && !ids.has(x.id)) {
                ids.add(x.id);
                grew = true;
            } });
        }
        if (!confirm(ids.size > 1 ? `Excluir esta página e ${ids.size - 1} subpágina(s)?` : 'Excluir esta página?'))
            return;
        db.docs = db.docs.filter(x => !ids.has(x.id));
        save();
        go('docs', d.parentId && doc(d.parentId) ? d.parentId : '');
        toast('Página excluída');
    }
};
/* ---------- integrações ---------- */
SEARCH.push((m, res) => db.docs.forEach(d => m(d.title, d.blocks.map(b => strip(b.x)).join(' ')) && res.push(['page', docTitle(d), 'Página', `data-act="nav" data-view="docs" data-arg="${d.id}"`])));
PEEK.push(c => {
    const list = db.docs.filter(d => d.clientId === c.id);
    return `<div class="peek-sec"><h3>Docs <span class="faint">${list.length}</span><button class="link" style="margin-left:auto" data-act="doc-new" data-tpl="briefing" data-client="${c.id}">${ic('plus', 13)} Briefing</button></h3>
    ${list.map(d => `<div class="peek-row" data-act="nav" data-view="docs" data-arg="${d.id}">${ic('page', 15)}<span class="grow">${esc(docTitle(d))}</span><span class="faint">${ago(d.updatedAt)}</span></div>`).join('') || '<div class="faint" style="font-size:13px;padding:4px 6px">Nenhuma página ainda.</div>'}</div>`;
});

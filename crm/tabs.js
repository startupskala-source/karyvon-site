'use strict';
/* =========================================================
   Abas personalizadas do Workspace (estilo Notion):
   - Página: documento com editor de blocos (usa o Docs)
   - Tabela: banco de dados com colunas personalizadas
   ========================================================= */
const TAB_ICONS = ['page', 'book', 'grid', 'layers', 'tasks', 'calendar', 'dollar', 'briefcase', 'users', 'user', 'star', 'tag',
    'globe', 'chat', 'mail', 'pin', 'trend', 'repeat', 'award', 'send', 'radar', 'note', 'video', 'inbox'];
const COL_TYPES = { text: 'Texto', number: 'Número', money: 'Valor (R$)', date: 'Data', select: 'Seleção', check: 'Caixa de seleção', url: 'Link', phone: 'Telefone' };
const COL_ICON = { text: 'text', number: 'percent', money: 'dollar', date: 'calendar', select: 'chevDown', check: 'tasks', url: 'globe', phone: 'phoneCall' };
const tabsList = () => (db.tabs = db.tabs || []);
const tabById = id => tabsList().find(t => t.id === id);
const curTab = () => state.view === 'tab' ? tabById(state.arg) : null;
const tabName = t => t.type === 'page' ? (doc(t.docId) ? docTitle(doc(t.docId)) : t.name) : (t.name || 'Sem título');
function tabDoc() { const t = curTab(); return t && t.type === 'page' ? doc(t.docId) : null; }
function tabCrumb() { const t = curTab(); return t ? ['tab', t.icon, tabName(t)] : null; }
function tabsNav(v) {
    return tabsList().map(t => `<button class="side-item ${v === 'tab' && state.arg === t.id ? 'active' : ''}" data-act="nav" data-view="tab" data-arg="${t.id}" data-tabnav="${t.id}">${ic(t.icon || 'page')}<span>${esc(tabName(t))}</span></button>`).join('');
}
/* ---------- criar / editar aba ---------- */
function openTabForm(id) {
    const t = id ? tabById(id) : null;
    const icon = t ? t.icon : 'page';
    modal(`<form data-form="tab" data-id="${id || ''}">${modalHead('plus', t ? 'Editar aba' : 'Nova aba no Workspace')}
    <div class="form-grid">
      <label class="field full"><span>Nome</span><input name="name" required value="${esc(t ? tabName(t) : '')}" placeholder="Ex.: Fornecedores, Ideias, Metas"></label>
      ${t ? '' : `<div class="field full"><span>Tipo</span><div class="tab-types">
        <label><input type="radio" name="type" value="table" checked><span>${ic('grid', 18)}<b>Tabela</b><small>Banco de dados com colunas</small></span></label>
        <label><input type="radio" name="type" value="page"><span>${ic('page', 18)}<b>Página</b><small>Documento estilo Notion</small></span></label>
      </div></div>`}
      <div class="field full"><span>Ícone</span><div class="icon-pick">${TAB_ICONS.map(i => `<label><input type="radio" name="icon" value="${i}" ${i === icon ? 'checked' : ''}><span>${ic(i, 17)}</span></label>`).join('')}</div></div>
    </div>
    <div class="modal-foot">${t ? btnI('trash', 'Excluir aba', `type="button" data-act="tab-del" data-id="${t.id}"`, 'danger') : ''}<span class="sp"></span>
      <button type="button" class="btn" data-act="close">Cancelar</button><button class="btn primary">${t ? 'Salvar' : 'Criar aba'}</button></div>
  </form>`, 'small');
    setTimeout(() => $('.modal input[name=name]')?.focus(), 60);
}
FORMS.tab = f => {
    const E = f.elements, name = E.name.value.trim() || 'Sem título', icon = E.icon.value || 'page';
    let t = f.dataset.id && tabById(f.dataset.id);
    if (t) {
        t.icon = icon;
        t.name = name;
        if (t.type === 'page' && doc(t.docId))
            doc(t.docId).title = name;
    }
    else {
        t = { id: uid(), name, icon, type: E.type.value, createdAt: Date.now() };
        if (t.type === 'page') {
            const d = createDoc({});
            d.title = name;
            d.tabId = t.id;
            t.docId = d.id;
        }
        else {
            const c1 = uid(), c2 = uid(), c3 = uid();
            t.cols = [{ id: c1, name: 'Nome', type: 'text' }, { id: c2, name: 'Status', type: 'select', options: ['A fazer', 'Em andamento', 'Concluído'] }, { id: c3, name: 'Data', type: 'date' }];
            t.rows = [{ id: uid(), cells: {} }];
        }
        tabsList().push(t);
        log(icon, `Nova aba: ${name}`);
    }
    save();
    closeModal();
    go('tab', t.id);
    render();
};
ACTIONS['tab-new'] = () => { closeMenu(); openTabForm(); };
ACTIONS['tab-edit'] = () => { const t = curTab(); if (t)
    openTabForm(t.id); };
ACTIONS['tab-del'] = a => {
    const t = tabById(a.dataset.id);
    if (!t)
        return;
    if (!confirm(`Excluir a aba "${tabName(t)}" e todo o conteúdo dela?`))
        return;
    db.tabs = tabsList().filter(x => x.id !== t.id);
    if (t.type === 'page')
        db.docs = db.docs.filter(d => d.id !== t.docId);
    save();
    closeModal();
    go('dashboard');
    toast('Aba excluída');
};
/* ---------- tabela ---------- */
const fmtCell = (c, v) => c.type === 'money' ? brl(v) : c.type === 'number' ? (Number(v) || 0).toLocaleString('pt-BR') : v;
function cellInput(c, v, rid) {
    const at = `class="cell" data-row="${rid}" data-col="${c.id}"`;
    if (c.type === 'check')
        return `<input type="checkbox" ${at} ${v ? 'checked' : ''} aria-label="${esc(c.name)}">`;
    if (c.type === 'select')
        return `<select ${at} aria-label="${esc(c.name)}"><option value=""></option>${(c.options || []).map(o => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
    const type = { number: 'number', money: 'number', date: 'date', url: 'url', phone: 'tel' }[c.type] || 'text';
    return `<input type="${type}" ${at} value="${esc(v ?? '')}" ${type === 'number' ? 'step="any" inputmode="decimal"' : ''} aria-label="${esc(c.name)}">`;
}
const tfoot = t => `<tr><td></td>${t.cols.map(c => {
    if (c.type === 'number' || c.type === 'money')
        return `<td class="dbt-sum"><span>Soma</span> ${fmtCell(c, sum(t.rows, r => r.cells[c.id]))}</td>`;
    if (c.type === 'check')
        return `<td class="dbt-sum"><span>Marcados</span> ${t.rows.filter(r => r.cells[c.id]).length}/${t.rows.length}</td>`;
    return '<td></td>';
}).join('')}<td></td></tr>`;
function tableView(t) {
    const rows = t.rows.filter(r => matchQ('tab', ...Object.values(r.cells).map(String)));
    return `<div class="page">
    <div class="page-head"><div class="ph-row"><div class="tab-title">${ic(t.icon, 26)}<h1 class="page-title">${esc(t.name)}</h1></div>
      <div class="ph-actions">${btnI('settings', 'Editar aba', 'data-act="tab-edit"')}${btnI('plus', 'Nova linha', 'data-act="row-add"', 'primary')}</div></div>
      <p class="page-sub">${t.rows.length} linha${t.rows.length === 1 ? '' : 's'} · ${t.cols.length} coluna${t.cols.length === 1 ? '' : 's'}</p></div>
    <div class="toolbar">${searchBox('tab', 'Buscar nesta tabela')}<span class="faint hint">Clique no nome da coluna para renomear, mudar o tipo ou excluir</span></div>
    <div class="dbt-wrap"><table class="dbt">
      <thead><tr><th class="dbt-x"></th>${t.cols.map(c => `<th><button class="dbt-col" data-act="col-edit" data-col="${c.id}">${ic(COL_ICON[c.type] || 'text', 13)}<span>${esc(c.name)}</span></button></th>`).join('')}
        <th class="dbt-add"><button class="icon-btn" data-act="col-add" title="Nova coluna" aria-label="Nova coluna">${ic('plus', 15)}</button></th></tr></thead>
      <tbody>${rows.map(r => `<tr><td class="dbt-x"><button class="icon-btn" data-act="row-del" data-row="${r.id}" title="Excluir linha" aria-label="Excluir linha">${ic('trash', 13)}</button></td>
        ${t.cols.map(c => `<td class="dbt-${c.type}">${cellInput(c, r.cells[c.id], r.id)}</td>`).join('')}<td></td></tr>`).join('')}
        <tr class="dbt-new"><td></td><td colspan="${t.cols.length + 1}"><button class="link" data-act="row-add">${ic('plus', 13)} Nova linha</button></td></tr>
      </tbody>
      <tfoot id="dbtFoot">${tfoot(t)}</tfoot>
    </table></div>
  </div>`;
}
VIEWS.tab = () => {
    const t = curTab();
    if (!t)
        return `<div class="page">${empty('grid', 'Aba não encontrada.')}</div>`;
    if (t.type === 'page') {
        const d = doc(t.docId);
        if (!d)
            return `<div class="page">${empty('page', 'Página não encontrada.')}</div>`;
        return docEditor(d).replace('<div class="doc-tools">', `<div class="doc-tools"><button class="icon-btn" data-act="tab-edit" title="Editar aba" aria-label="Editar aba">${ic('settings', 16)}</button>`);
    }
    return tableView(t);
};
let tabTimer = null;
const saveSoon = () => { clearTimeout(tabTimer); tabTimer = setTimeout(save, 400); };
document.addEventListener('input', e => {
    const el = e.target;
    if (el.classList && el.classList.contains('cell')) {
        const t = curTab();
        if (!t)
            return;
        const r = t.rows.find(x => x.id === el.dataset.row), c = t.cols.find(x => x.id === el.dataset.col);
        if (!r || !c)
            return;
        r.cells[c.id] = c.type === 'check' ? el.checked : (c.type === 'number' || c.type === 'money') ? (el.value === '' ? '' : Number(el.value)) : el.value;
        const f = $('#dbtFoot');
        if (f)
            f.innerHTML = tfoot(t);
        saveSoon();
        return;
    }
    // título da página de uma aba: atualiza o nome no menu
    if (el.classList && el.classList.contains('doc-title') && state.view === 'tab') {
        const s = $(`[data-tabnav="${state.arg}"] span`);
        if (s)
            s.textContent = el.textContent.trim() || 'Sem título';
    }
});
ACTIONS['row-add'] = () => {
    const t = curTab();
    if (!t)
        return;
    const r = { id: uid(), cells: {} };
    t.rows.push(r);
    save();
    render();
    setTimeout(() => $(`.cell[data-row="${r.id}"]`)?.focus(), 30);
};
ACTIONS['row-del'] = a => { const t = curTab(); if (!t)
    return; t.rows = t.rows.filter(r => r.id !== a.dataset.row); save(); render(); };
ACTIONS['col-add'] = () => { const t = curTab(); if (!t)
    return; const c = { id: uid(), name: 'Nova coluna', type: 'text' }; t.cols.push(c); save(); render(); openColForm(c.id); };
ACTIONS['col-edit'] = a => openColForm(a.dataset.col);
function openColForm(cid) {
    const t = curTab(), c = t && t.cols.find(x => x.id === cid);
    if (!c)
        return;
    modal(`<form data-form="col" data-col="${c.id}" data-ctype="${c.type}">${modalHead(COL_ICON[c.type] || 'text', 'Coluna')}
    <div class="form-grid">
      <label class="field full"><span>Nome</span><input name="name" required value="${esc(c.name)}"></label>
      <label class="field full"><span>Tipo</span><select name="type">${optionList(Object.entries(COL_TYPES), c.type)}</select></label>
      <label class="field full col-opts"><span>Opções (separe por vírgula)</span><input name="options" value="${esc((c.options || []).join(', '))}" placeholder="Ex.: Baixa, Média, Alta"></label>
    </div>
    <div class="modal-foot">${t.cols.length > 1 ? btnI('trash', 'Excluir coluna', `type="button" data-act="col-del" data-col="${c.id}"`, 'danger') : ''}<span class="sp"></span>
      <button type="button" class="btn" data-act="close">Cancelar</button><button class="btn primary">Salvar</button></div>
  </form>`, 'small');
}
document.addEventListener('change', e => { if (e.target.name === 'type' && e.target.form && e.target.form.dataset.form === 'col')
    e.target.form.dataset.ctype = e.target.value; });
FORMS.col = f => {
    const t = curTab(), c = t && t.cols.find(x => x.id === f.dataset.col);
    if (!c)
        return;
    const E = f.elements;
    c.name = E.name.value.trim() || 'Coluna';
    c.type = E.type.value;
    c.options = E.options.value.split(',').map(x => x.trim()).filter(Boolean);
    if (c.type === 'select' && !c.options.length)
        c.options = ['Opção 1', 'Opção 2'];
    save();
    closeModal();
    render();
};
ACTIONS['col-del'] = a => {
    const t = curTab();
    if (!t)
        return;
    const c = t.cols.find(x => x.id === a.dataset.col);
    if (!confirm(`Excluir a coluna "${c.name}" e os dados dela?`))
        return;
    t.cols = t.cols.filter(x => x.id !== c.id);
    t.rows.forEach(r => delete r.cells[c.id]);
    save();
    closeModal();
    render();
};
SEARCH.push((m, res) => tabsList().forEach(t => m(tabName(t)) && res.push([t.icon, tabName(t), t.type === 'page' ? 'Aba · página' : 'Aba · tabela', `data-act="nav" data-view="tab" data-arg="${t.id}"`])));

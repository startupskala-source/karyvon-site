'use strict';
/* =========================================================
   Contrato: proposta aceita → página de contrato no Docs
   (editável), a partir de um modelo em Ajustes, com versão
   para imprimir / salvar em PDF.
   Modelo: "# " título · "- " item de lista · linha comum = parágrafo
   Campos: {empresa} {empresa_cnpj} {cidade} {cliente} {cliente_razao}
           {cnpj} {endereco} {contato} {itens} {valor} {mensal}
           {pagamento} {prazo} {data} {proposta}
   ========================================================= */
ICONS.contract = '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h3"/><path d="m14.5 17.5 1.5 1.5 3-3"/>';
const CONTRACT_TPL = `# Contrato de prestação de serviços
Pelo presente instrumento, de um lado {empresa}{empresa_cnpj}, doravante CONTRATADA, e de outro {cliente_razao}{cnpj}, com endereço em {endereco}, neste ato representada por {contato}, doravante CONTRATANTE, ajustam o seguinte:
# 1. Objeto
A CONTRATADA prestará à CONTRATANTE os serviços descritos abaixo, conforme a proposta {proposta}:
{itens}
# 2. Valor e forma de pagamento
O valor total do projeto é de {valor}{mensal}.
{pagamento}
Em caso de atraso, incidirá multa de 2% e juros de 1% ao mês sobre o valor em aberto.
# 3. Prazo
O prazo estimado de entrega é de {prazo}, contado a partir do recebimento da entrada e de todo o material necessário (textos, imagens e acessos).
# 4. Obrigações da CONTRATANTE
- Fornecer as informações, conteúdos e acessos necessários dentro dos prazos combinados.
- Revisar e aprovar as etapas em até 5 dias úteis após cada entrega.
- Efetuar os pagamentos nas datas acordadas.
# 5. Obrigações da CONTRATADA
- Executar os serviços com qualidade técnica e dentro do escopo descrito.
- Manter a CONTRATANTE informada sobre o andamento do projeto.
- Tratar com sigilo todas as informações recebidas.
# 6. Alterações de escopo
Pedidos fora do escopo desta proposta serão orçados à parte e só executados após aprovação por escrito.
# 7. Propriedade
Após a quitação integral, os direitos de uso do material entregue passam à CONTRATANTE.
# 8. Rescisão
Qualquer das partes pode rescindir este contrato mediante aviso por escrito com 30 dias de antecedência, sendo devidos os valores dos serviços já executados.
# 9. Foro
Fica eleito o foro da comarca de {cidade} para dirimir quaisquer dúvidas oriundas deste contrato.
{cidade}, {data}.`;
const fmtLong = d => new Date((d || today()) + 'T12:00:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
const brlC = n => (Number(n) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
function contractVars(p) {
    const c = client(p.clientId) || {}, t = proposalTotal(p), s = db.settings;
    const fins = db.finance.filter(f => f.proposalId === p.id && f.kind !== 'out').sort((a, b) => (a.due || '').localeCompare(b.due || ''));
    const once = fins.filter(f => String(f.recurring) !== '1'), mens = fins.find(f => String(f.recurring) === '1');
    const pag = once.length
        ? 'O pagamento será feito da seguinte forma: ' + once.map(f => `${brlC(f.value)} com vencimento em ${fmtDate(f.due, true)} (${f.desc.split(' · ')[0].toLowerCase()})`).join('; ') + '.'
        : 'O pagamento será feito conforme combinado entre as partes.';
    const proj = db.projects.find(x => x.proposalId === p.id);
    const days = proj && proj.deadline ? Math.max(1, Math.round((+new Date(proj.deadline) - +new Date(today())) / 864e5)) : 30;
    return {
        empresa: s.company || '', empresa_cnpj: s.companyCnpj ? `, inscrita no CNPJ ${s.companyCnpj}` : '',
        cidade: s.companyCity || s.pixCity || (c.city || '').split('/')[0] || '________',
        cliente: c.company || c.name || '________', cliente_razao: c.razao || c.company || c.name || '________',
        cnpj: c.cnpj ? `, inscrita no CNPJ ${c.cnpj}` : '', endereco: c.address || c.city || '________', contato: c.name || '________',
        itens: p.items.map(i => `- ${i.name}${i.qty > 1 ? ` (${i.qty}×)` : ''} — ${brlC(i.qty * i.price)}${i.rec ? ' por mês' : ''}`).join('\n'),
        valor: brlC(t.total) + (t.disc ? ` (já com ${p.discount}% de desconto)` : ''),
        mensal: t.monthly ? `, além de ${brlC(t.monthly)} mensais${mens ? ` a partir de ${fmtDate(mens.due, true)}` : ''}, enquanto durar a prestação do serviço recorrente` : '',
        pagamento: pag, prazo: `${days} dias`, data: fmtLong(today()), proposta: pnum(p),
    };
}
function contractBlocks(p) {
    const v = contractVars(p);
    const text = (db.settings.contractTpl || CONTRACT_TPL).replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m));
    const out = [];
    for (const raw of text.split('\n')) {
        const line = raw.trimEnd();
        if (!line.trim())
            continue;
        if (line.startsWith('# '))
            out.push(blk('h2', esc(line.slice(2))));
        else if (line.startsWith('- '))
            out.push(blk('bullet', esc(line.slice(2))));
        else
            out.push(blk('p', esc(line)));
    }
    return out;
}
const contractOf = pid => db.docs.find(d => d.contractFor === pid);
function generateContract(p) {
    const old = contractOf(p.id);
    if (old)
        return old;
    const c = client(p.clientId) || {};
    const d = { id: uid(), parentId: '', clientId: p.clientId, contractFor: p.id, fav: false, createdAt: Date.now(), updatedAt: Date.now(),
        title: `Contrato ${pnum(p)} · ${c.company || c.name || p.title}`, blocks: contractBlocks(p) };
    db.docs.push(d);
    log('contract', 'Contrato gerado: ' + d.title);
    return d;
}
// proposta aceita → também gera o contrato
const _onPropStatus = onProposalStatus;
onProposalStatus = function (p) {
    _onPropStatus(p);
    if (p.status === 'Aceita' && !contractOf(p.id)) {
        generateContract(p);
        setTimeout(() => toast('Contrato gerado em Docs'), 2100);
    }
};
/* ---------- versão para imprimir ---------- */
function openContract(pid) {
    const p = db.proposals.find(x => x.id === pid);
    if (!p)
        return;
    const d = contractOf(pid) || (generateContract(p), save(), contractOf(pid));
    const c = client(p.clientId) || {};
    const body = d.blocks.map(b => b.t === 'h1' || b.t === 'h2' || b.t === 'h3' ? `<h2>${b.x}</h2>` : b.t === 'bullet' || b.t === 'number' ? `<li>${b.x}</li>` : b.t === 'divider' ? '<hr>' : `<p>${b.x}</p>`)
        .join('').replace(/(<li>[\s\S]*?<\/li>)+/g, m => `<ul>${m}</ul>`);
    modal(`<div class="doc-actions">${btnI('arrowLeft', 'Proposta', `data-act="doc" data-id="${p.id}"`, 'sm ghost')}<span class="sp"></span>
      ${btnI('edit', 'Editar texto', `data-act="contract-edit" data-id="${d.id}"`, 'sm')}
      ${btnI('rotate', 'Refazer do modelo', `data-act="contract-redo" data-id="${p.id}"`, 'sm')}
      ${btnI('printer', 'Imprimir / PDF', 'data-act="print"', 'sm primary')}${closeBtn}</div>
    <article class="doc contract-doc" id="printArea"><div class="doc-in">
      <div class="doc-top"><div class="doc-brand">${MARK}</div><div class="doc-co">${esc(db.settings.company)}</div><div class="doc-num">Contrato ${pnum(p)}</div></div>
      <div class="contract-body">${body}</div>
      <div class="sign-row">
        <div><span></span><b>${esc(db.settings.company)}</b><small>CONTRATADA${db.settings.companyCnpj ? ' · CNPJ ' + esc(db.settings.companyCnpj) : ''}</small></div>
        <div><span></span><b>${esc(c.razao || c.company || c.name || '')}</b><small>CONTRATANTE${c.cnpj ? ' · CNPJ ' + esc(c.cnpj) : ''}</small></div>
      </div>
    </div></article>`, 'wide');
}
Object.assign(ACTIONS, {
    'contract-open': a => openContract(a.dataset.id),
    'contract-edit': a => { closeModal(); go('docs', a.dataset.id); },
    'contract-redo': a => {
        const p = db.proposals.find(x => x.id === a.dataset.id), d = p && contractOf(p.id);
        if (!d)
            return;
        if (!confirm('Refazer o contrato a partir do modelo? As edições feitas no texto deste contrato serão substituídas.'))
            return;
        d.blocks = contractBlocks(p);
        d.updatedAt = Date.now();
        save();
        openContract(p.id);
        toast('Contrato refeito');
    },
    'contract-tpl': () => {
        modal(`<form data-form="contract-tpl">${modalHead('contract', 'Modelo de contrato')}
      <div class="tpl-help">Use <b># </b> no começo da linha para título e <b>- </b> para item de lista. Campos que são preenchidos sozinhos:
        <code>{empresa}</code> <code>{empresa_cnpj}</code> <code>{cidade}</code> <code>{cliente}</code> <code>{cliente_razao}</code> <code>{cnpj}</code> <code>{endereco}</code> <code>{contato}</code> <code>{itens}</code> <code>{valor}</code> <code>{mensal}</code> <code>{pagamento}</code> <code>{prazo}</code> <code>{data}</code> <code>{proposta}</code></div>
      <div class="tpl-edit"><textarea name="tpl" rows="18" spellcheck="true">${esc(db.settings.contractTpl || CONTRACT_TPL)}</textarea></div>
      <div class="modal-foot">${btnI('rotate', 'Voltar ao padrão', 'type="button" data-act="contract-tpl-reset"', 'ghost')}<span class="sp"></span>
        <button type="button" class="btn" data-act="close">Cancelar</button><button class="btn primary">Salvar modelo</button></div></form>`, 'wide');
    },
    'contract-tpl-reset': () => { const t = $('.tpl-edit textarea'); if (t)
        t.value = CONTRACT_TPL; },
});
FORMS['contract-tpl'] = f => {
    const v = f.elements.tpl.value.trim();
    db.settings.contractTpl = v && v !== CONTRACT_TPL ? v : '';
    save();
    closeModal();
    toast('Modelo de contrato salvo');
};
// botão "Contrato" na proposta aceita
const _openDocC = openDoc;
openDoc = function (id) {
    _openDocC(id);
    const p = db.proposals.find(x => x.id === id);
    if (p && p.status === 'Aceita')
        $('.doc-actions .sp')?.insertAdjacentHTML('afterend', btnI('contract', 'Contrato', `data-act="contract-open" data-id="${id}"`, 'sm'));
};
// Ajustes: CNPJ/cidade da empresa e modelo
const _vSetC = VIEWS.settings;
VIEWS.settings = () => _vSetC().replace('<div class="set-row"><div><h4>Modo escuro</h4>', `<div class="set-row"><div><h4>CNPJ da empresa</h4><p>Vai no contrato e nas propostas.</p></div><input id="setCoCnpj" data-setting="companyCnpj" value="${esc(db.settings.companyCnpj || '')}" placeholder="00.000.000/0000-00" inputmode="numeric"></div>
   <div class="set-row"><div><h4>Cidade da empresa</h4><p>Usada no foro e na data do contrato.</p></div><input id="setCoCity" data-setting="companyCity" value="${esc(db.settings.companyCity || '')}" placeholder="Ex.: Joinville"></div>
   <div class="set-row"><div><h4>Modelo de contrato</h4><p>Texto usado quando uma proposta é aceita.${db.settings.contractTpl ? ' <b>Personalizado.</b>' : ''}</p></div>${btnI('contract', 'Editar modelo', 'data-act="contract-tpl"')}</div>
   <div class="set-row"><div><h4>Modo escuro</h4>`);

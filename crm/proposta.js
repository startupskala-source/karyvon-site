'use strict';
/* =========================================================
   Proposta premium: "Sobre o projeto", escopo por etapas com
   prazo, cronograma, condições, garantia e aceite — e um
   documento com capa, pronto para imprimir/salvar em PDF.
   Logo da empresa em Ajustes (vai na capa e no topo).
   ========================================================= */
ICONS.image = '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>';
const brlP = (n) => (Number(n) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const DEFAULT_WARRANTY = 'Garantia de 30 dias após a entrega para correção de qualquer falha, sem custo. Suporte por WhatsApp em horário comercial.';
const DEFAULT_PHASE_DAYS = { Briefing: 3, Layout: 7, Desenvolvimento: 15, 'Conteúdo': 5, 'Revisão do cliente': 5, 'Publicação': 2, Levantamento: 5, 'Protótipo': 7, Testes: 7, 'Homologação': 5, 'Implantação': 3, 'Integração': 10, Planejamento: 3, 'Execução': 15, 'Revisão': 5, Entrega: 2 };
const phaseDays = (p) => (p.phases || []).reduce((a, f) => a + (Number(f.days) || 0), 0);
function defaultTerms(p) {
    const t = proposalTotal(p), half = Math.round(t.total / 2);
    const parts = [];
    if (t.total)
        parts.push(`Entrada de ${brlP(half)} (50%) na aprovação e ${brlP(t.total - half)} (50%) na entrega, via PIX ou transferência.`);
    if (t.monthly)
        parts.push(`Mensalidade de ${brlP(t.monthly)} a partir da entrega, com vencimento no mesmo dia de cada mês.`);
    return parts.join('\n') || 'Pagamento conforme combinado entre as partes.';
}
/** Tipo do projeto pelo 1º serviço (para sugerir as etapas). */
function proposalType(p) {
    const s = p.items[0] && p.items[0].serviceId ? service(p.items[0].serviceId) : null;
    return (s && s.name) || (p.items[0] && p.items[0].name) || p.title || '';
}
/* ---------- editor ---------- */
const _propEditor = proposalEditor;
proposalEditor = function () {
    const p = draft;
    p.phases = p.phases || [];
    const html = _propEditor();
    const intro = `<div class="form-grid pe-intro"><label class="field full"><span>Sobre o projeto <small class="faint">(abre a proposta: o problema do cliente e o que você vai entregar)</small></span>
      <textarea data-pf="intro" rows="3" placeholder="Ex.: A Padaria Bom Pão precisa aparecer no Google e receber pedidos pelo WhatsApp. Vamos criar um site rápido, bonito e fácil de atualizar.">${esc(p.intro || '')}</textarea></label></div>`;
    const total = phaseDays(p);
    const phases = `<div class="items-head pe-h">Escopo e etapas ${total ? `<span class="faint">· ${total} dias no total</span>` : ''}
      <button type="button" class="link" data-act="ph-tpl">${ic('rotate', 13)} Usar etapas padrão</button></div>
    <div class="pe-phases">${p.phases.map((f, i) => `<div class="pe-phase">
        <span class="pe-n">${i + 1}</span>
        <input data-ph="${i}" data-phk="name" value="${esc(f.name)}" placeholder="Etapa" aria-label="Nome da etapa">
        <input data-ph="${i}" data-phk="desc" value="${esc(f.desc || '')}" placeholder="O que é feito nesta etapa" aria-label="Descrição">
        <label class="pe-days"><input data-ph="${i}" data-phk="days" type="number" min="0" value="${f.days || 0}" aria-label="Dias"><span>dias</span></label>
        <button type="button" class="icon-btn" data-act="ph-del" data-i="${i}" aria-label="Remover etapa">${ic('x', 15)}</button></div>`).join('') || '<div class="faint pe-empty">Sem etapas — use as padrão ou adicione.</div>'}</div>
    <button type="button" class="btn ghost add-item" data-act="ph-add">${ic('plus', 15)}Adicionar etapa</button>`;
    const extra = `<div class="form-grid">
      <label class="field full"><span>Condições de pagamento</span><textarea data-pf="terms" rows="2" placeholder="${esc(defaultTerms(p))}">${esc(p.terms || '')}</textarea><small>Em branco = gerado sozinho pelos valores (como no exemplo acima).</small></label>
      <label class="field full"><span>Garantia e suporte</span><textarea data-pf="warranty" rows="2" placeholder="${esc(DEFAULT_WARRANTY)}">${esc(p.warranty || '')}</textarea></label></div>`;
    return html
        .replace('<div class="items-head">Itens da proposta</div>', intro + '<div class="items-head">Itens da proposta</div>')
        .replace('<span>Condições / observações</span>', '<span>Observações</span>')
        .replace('<div class="modal-foot">', phases + extra + '<div class="modal-foot">');
};
document.addEventListener('input', e => {
    const t = e.target;
    if (!draft || t.dataset.ph === undefined)
        return;
    const f = draft.phases[+t.dataset.ph];
    if (!f)
        return;
    const k = t.dataset.phk;
    if (k === 'days')
        f.days = Math.max(0, Number(t.value) || 0);
    else
        f[k] = t.value;
});
Object.assign(ACTIONS, {
    'ph-add': () => { draft.phases.push({ id: uid(), name: '', desc: '', days: 5 }); refreshProposal(); setTimeout(() => { const ins = $$('.pe-phase input[data-phk=name]'); ins[ins.length - 1]?.focus(); }, 30); },
    'ph-del': (a) => { draft.phases.splice(+a.dataset.i, 1); refreshProposal(); },
    'ph-tpl': () => {
        const p = draft;
        if (p.phases.length && !confirm('Trocar as etapas atuais pelas etapas padrão?'))
            return;
        p.phases = stageTemplate(proposalType(p)).map(n => ({ id: uid(), name: n, desc: '', days: DEFAULT_PHASE_DAYS[n] || 5 }));
        refreshProposal();
        toast('Etapas sugeridas — ajuste os dias se precisar');
    },
});
/* ---------- documento premium (capa + seções) ---------- */
function logoHtml(cls = '') {
    return db.settings.logo ? `<img class="pd-logo ${cls}" src="${db.settings.logo}" alt="${esc(db.settings.company)}">` : `<span class="pd-mark ${cls}">${MARK}</span>`;
}
function premiumDoc(p) {
    const c = client(p.clientId) || {}, t = proposalTotal(p), s = db.settings, prof = s.profile || {};
    const phases = (p.phases || []).filter(f => f.name.trim());
    const total = phases.reduce((a, f) => a + (Number(f.days) || 0), 0);
    let n = 0;
    const num = () => String(++n).padStart(2, '0');
    const sec = (title, body) => `<section class="pd-sec"><h2><span>${num()}</span>${title}</h2>${body}</section>`;
    const para = (txt) => esc(txt).split(/\n+/).map(l => `<p>${l}</p>`).join('');
    let acc = 0;
    const gantt = total ? `<div class="pd-gantt">${phases.map(f => {
        const d = Number(f.days) || 0, left = acc / total * 100, w = Math.max(2, d / total * 100);
        acc += d;
        return `<div class="pd-g-row"><span class="pd-g-l">${esc(f.name)}</span><span class="pd-g-track"><i style="left:${left.toFixed(1)}%;width:${w.toFixed(1)}%"></i></span><span class="pd-g-d">${d} d</span></div>`;
    }).join('')}<div class="pd-g-foot"><span>Início: na aprovação</span><span>Entrega estimada: <b>${total} dias</b> (${fmtDate(iso(new Date(Date.now() + total * 864e5)), true)})</span></div></div>` : '';
    return `<article class="doc pdoc" id="printArea">
    <section class="pd-cover">
      <div class="pd-cover-top">${logoHtml()}<span class="pd-co">${esc(s.company)}</span><span class="pd-num">Proposta ${pnum(p)}</span></div>
      <div class="pd-cover-mid">
        <small>Proposta comercial</small>
        <h1>${esc(p.title || 'Proposta')}</h1>
        <div class="pd-for">Preparada para <b>${esc(c.company || c.name || '—')}</b>${c.company && c.name && c.name !== c.company ? ` · aos cuidados de ${esc(c.name)}` : ''}</div>
      </div>
      <div class="pd-cover-grid">
        <div><small>Investimento</small><b>${brlP(t.total)}</b>${t.monthly ? `<span>+ ${brlP(t.monthly)}/mês</span>` : ''}</div>
        <div><small>Prazo</small><b>${total ? total + ' dias' : 'A combinar'}</b><span>${phases.length ? phases.length + ' etapas' : ''}</span></div>
        <div><small>Emitida em</small><b>${new Date((p.createdAt || today()) + 'T12:00:00').toLocaleDateString('pt-BR')}</b><span>válida até ${fmtDate(p.validUntil, true)}</span></div>
      </div>
      <div class="pd-cover-foot">${esc(s.userName || s.company)}${prof.role ? ' · ' + esc(prof.role) : ''}${prof.phone ? ' · ' + esc(prof.phone) : ''}${s.companyCnpj ? ' · CNPJ ' + esc(s.companyCnpj) : ''}</div>
    </section>
    <div class="doc-in pd-body">
      <div class="pd-head">${logoHtml('sm')}<span>${esc(s.company)}</span><span class="pd-num">Proposta ${pnum(p)} · ${esc(c.company || c.name || '')}</span></div>
      ${p.intro ? sec('Sobre o projeto', para(p.intro)) : ''}
      ${phases.length ? sec('Escopo e etapas', `<ol class="pd-phases">${phases.map((f, i) => `<li><span class="pd-ph-n">${i + 1}</span><div><b>${esc(f.name)}</b>${f.desc ? `<p>${esc(f.desc)}</p>` : ''}</div><span class="pd-ph-d">${Number(f.days) || 0} dias</span></li>`).join('')}</ol>`) : ''}
      ${gantt ? sec('Cronograma', gantt) : ''}
      ${sec('Investimento', `<table><thead><tr><th>Item</th><th class="r">Qtd.</th><th class="r">Valor unit.</th><th class="r">Subtotal</th></tr></thead><tbody>
        ${p.items.map(i => `<tr><td>${esc(i.name)}${i.rec ? '<span class="mtag">mensal</span>' : ''}</td><td class="r">${i.qty}</td><td class="r">${brlP(i.price)}</td><td class="r">${brlP(i.qty * i.price)}${i.rec ? '/mês' : ''}</td></tr>`).join('')}
        </tbody></table>
        <div class="doc-total"><div><span>Subtotal</span><span>${brlP(t.once)}</span></div>
          ${t.disc ? `<div><span>Desconto (${p.discount}%)</span><span>− ${brlP(t.disc)}</span></div>` : ''}
          <div class="big"><span>Investimento</span><span>${brlP(t.total)}</span></div>
          ${t.monthly ? `<div><span>Recorrente</span><span><b>${brlP(t.monthly)}/mês</b></span></div>` : ''}</div>`)}
      ${sec('Condições', `<div class="pd-cond"><div><h3>Pagamento</h3>${para(p.terms || defaultTerms(p))}</div><div><h3>Garantia e suporte</h3>${para(p.warranty || DEFAULT_WARRANTY)}</div></div>
        ${p.notes ? `<div class="pd-notes"><h3>Observações</h3>${para(p.notes)}</div>` : ''}`)}
      ${sec('Aceite', `<p class="pd-accept-txt">Ao assinar, ${esc(c.company || c.name || 'o cliente')} aprova esta proposta, o escopo e as condições acima. Esta proposta é válida até ${fmtDate(p.validUntil, true)}.</p>
        <div class="pd-sign"><div><span></span><b>${esc(s.userName || s.company)}</b><small>${esc(s.company)}</small></div>
          <div><span></span><b>${esc(c.name || c.company || 'Cliente')}</b><small>${esc(c.company && c.company !== c.name ? c.company : 'Cliente')}${c.cnpj ? ' · CNPJ ' + esc(c.cnpj) : ''}</small></div></div>
        <div class="pd-date">Data: ____ / ____ / ________</div>`)}
    </div>
  </article>`;
}
const _openDocPremium = openDoc;
openDoc = function (id) {
    _openDocPremium(id); // desenha + botões de PIX e Contrato (módulos anteriores)
    const p = db.proposals.find(x => x.id === id), art = document.getElementById('printArea');
    if (p && art)
        art.outerHTML = premiumDoc(p);
};
// projeto criado pela proposta aceita herda as etapas e o prazo
const _onPropStatusPrem = onProposalStatus;
onProposalStatus = function (p) {
    _onPropStatusPrem(p);
    if (p.status !== 'Aceita' || !(p.phases || []).some(f => f.name.trim()))
        return;
    const proj = db.projects.find(x => x.proposalId === p.id);
    if (proj && !proj.stages) {
        const ph = p.phases.filter(f => f.name.trim()), total = ph.reduce((a, f) => a + (Number(f.days) || 0), 0);
        if (total)
            proj.deadline = addDays(total);
        proj.stages = makeStages(ph.map(f => f.name), proj.deadline, ph.map(f => Number(f.days) || 0));
        proj.hours = proj.hours || [];
    }
};
// texto do WhatsApp com as etapas e o prazo
const _propText = proposalText;
proposalText = function (id) {
    const txt = _propText(id);
    const p = db.proposals.find(x => x.id === id);
    if (!txt || !p)
        return txt;
    const ph = (p.phases || []).filter(f => f.name.trim()), total = ph.reduce((a, f) => a + (Number(f.days) || 0), 0);
    if (!ph.length)
        return txt;
    const bloco = `\n*Etapas${total ? ` (${total} dias)` : ''}:*\n${ph.map((f, i) => `${i + 1}. ${f.name}${f.days ? ` — ${f.days} dias` : ''}`).join('\n')}\n`;
    return txt.replace(/\n\nVálida até/, `\n${bloco}\nVálida até`);
};
/* ---------- logo da empresa (Ajustes) ---------- */
ACTIONS['logo-pick'] = () => {
    let inp = document.getElementById('logoFile');
    if (!inp) {
        inp = document.createElement('input');
        inp.type = 'file';
        inp.accept = 'image/*';
        inp.id = 'logoFile';
        inp.hidden = true;
        document.body.appendChild(inp);
        inp.addEventListener('change', () => {
            const file = inp.files && inp.files[0];
            if (!file)
                return;
            const url = URL.createObjectURL(file), img = new Image();
            img.onload = () => {
                const max = 480, k = Math.min(1, max / Math.max(img.width, img.height));
                const cv = document.createElement('canvas');
                cv.width = Math.round(img.width * k);
                cv.height = Math.round(img.height * k);
                cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
                db.settings.logo = cv.toDataURL('image/png');
                URL.revokeObjectURL(url);
                inp.value = '';
                save();
                render();
                toast('Logo salva — já aparece nas propostas');
            };
            img.onerror = () => { toast('Não consegui abrir essa imagem', 'warn'); inp.value = ''; };
            img.src = url;
        });
    }
    inp.click();
};
ACTIONS['logo-del'] = () => { delete db.settings.logo; save(); render(); toast('Logo removida'); };
const _vSetLogo = VIEWS.settings;
VIEWS.settings = () => _vSetLogo().replace('<div class="set-row"><div><h4>Seu nome</h4>', `<div class="set-row"><div><h4>Logo da empresa</h4><p>Vai na capa das propostas. PNG com fundo transparente fica melhor.</p></div>
     <div class="logo-set">${db.settings.logo ? `<img src="${db.settings.logo}" alt="Logo">` + btnI('trash', 'Tirar', 'data-act="logo-del"', 'sm ghost') : ''}${btnI('image', db.settings.logo ? 'Trocar' : 'Enviar logo', 'data-act="logo-pick"', 'sm')}</div></div>
   <div class="set-row"><div><h4>Seu nome</h4>`);

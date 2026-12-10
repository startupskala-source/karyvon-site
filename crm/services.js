'use strict';
/* =========================================================
   Serviços: catálogo com indicadores, filtros, desempenho
   de vendas por serviço e atalho para proposta.
   ========================================================= */
const CAT_ICON = { Site: 'globe', Software: 'code', Marketing: 'trend', Recorrente: 'repeat' };
// vendas por serviço: itens de propostas aceitas
function svcStats() {
    const st = {};
    db.proposals.forEach(p => p.items.forEach(it => {
        if (!it.serviceId)
            return;
        const s = st[it.serviceId] || (st[it.serviceId] = { sold: 0, revenue: 0, quoted: 0 });
        s.quoted++;
        if (p.status === 'Aceita') {
            s.sold += it.qty || 1;
            s.revenue += (it.qty || 1) * (Number(it.price) || 0);
        }
    }));
    return st;
}
const kfmt = v => v >= 1000 ? `R$ ${(v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil` : brl(v);
VIEWS.services = () => {
    const all = db.services, stats = svcStats();
    const f = state.f.svc || 'Todos', bill = state.f.svcBill || 'all';
    const once = all.filter(s => !isRec(s)), rec = all.filter(isRec);
    const avg = once.length ? sum(once, 'price') / once.length : 0;
    const best = all.filter(s => (stats[s.id] || {}).sold).sort((a, b) => stats[b.id].revenue - stats[a.id].revenue)[0];
    const rows = all.filter(s => (f === 'Todos' || s.category === f) && (bill === 'all' || (bill === 'rec' ? isRec(s) : !isRec(s)))
        && matchQ('svc', s.name, s.desc, s.category))
        .sort((a, b) => ((stats[b.id] || {}).revenue || 0) - ((stats[a.id] || {}).revenue || 0) || a.name.localeCompare(b.name));
    const cats = Object.keys(CATEGORY);
    const card = s => {
        const c = CATEGORY[s.category] || 'gray', st = stats[s.id] || {}, top = best && best.id === s.id;
        return `<article class="svc2 c-${c}" data-act="edit" data-type="services" data-id="${s.id}">
      <div class="svc2-top">
        <span class="svc2-ico">${ic(CAT_ICON[s.category] || 'grid', 20)}</span>
        <span class="svc2-cat">${esc(s.category)}</span>
        ${top ? `<span class="svc2-best">${ic('award', 12)}Mais vendido</span>` : ''}
      </div>
      <h3>${esc(s.name)}</h3>
      <p>${esc(s.desc || 'Sem descrição.')}</p>
      <div class="svc2-price"><b>${brl(s.price)}</b><span>${isRec(s) ? '/mês' : 'pagamento único'}</span></div>
      <div class="svc2-foot">
        <span class="svc2-stat">${st.sold ? `${ic('checkCircle', 13)}Vendido ${st.sold}x · ${kfmt(st.revenue)}` : st.quoted ? `${ic('file', 13)}Em ${st.quoted} proposta${st.quoted > 1 ? 's' : ''}` : `${ic('clock', 13)}Ainda não vendido`}</span>
        <button class="btn sm svc2-use" data-act="svc-propose" data-id="${s.id}">${ic('file', 14)}Usar em proposta</button>
      </div>
    </article>`;
    };
    return `<div class="page services-page">
    ${pageHead('Serviços', 'Seu catálogo de sites, sistemas e recorrências — a base das suas propostas.', btnI('plus', 'Novo serviço', 'data-act="new" data-type="services"', 'primary'))}
    <div class="kpis">
      ${kpi('blue', 'grid', 'Serviços no catálogo', all.length, `${once.length} avulsos · ${rec.length} mensais`)}
      ${kpi('purple', 'dollar', 'Ticket médio', brl(avg), 'serviços de pagamento único')}
      ${kpi('green', 'repeat', 'Recorrência por cliente', brl(sum(rec, 'price')), 'se contratar todos os mensais')}
      ${kpi('orange', 'award', 'Mais vendido', best ? esc(best.name) : '—', best ? `${kfmt(stats[best.id].revenue)} em propostas aceitas` : 'nenhuma proposta aceita ainda')}
    </div>
    <div class="svc2-bar">
      <div class="chips">${['Todos', ...cats].map(k => {
        const n = k === 'Todos' ? all.length : all.filter(s => s.category === k).length;
        return `<button class="chip ${f === k ? 'on' : ''}" data-act="filter" data-f="svc" data-v="${k}">${k !== 'Todos' ? `<i class="dot c-${CATEGORY[k]}"></i>` : ''}${k}<span class="chip-n">${n}</span></button>`;
    }).join('')}</div>
      <div class="svc2-tools">
        <div class="seg"><button class="${bill === 'all' ? 'on' : ''}" data-act="filter" data-f="svcBill" data-v="all">Todos</button><button class="${bill === 'once' ? 'on' : ''}" data-act="filter" data-f="svcBill" data-v="once">Avulsos</button><button class="${bill === 'rec' ? 'on' : ''}" data-act="filter" data-f="svcBill" data-v="rec">Mensais</button></div>
        ${searchBox('svc', 'Buscar serviço')}
      </div>
    </div>
    <div class="svc2-grid">
      ${rows.map(card).join('')}
      <button class="svc2-new" data-act="new" data-type="services"><span>${ic('plus', 22)}</span><b>Novo serviço</b><small>Adicione ao catálogo e use nas propostas</small></button>
    </div>
    ${rows.length ? '' : '<p class="faint" style="margin-top:14px">Nenhum serviço com esses filtros.</p>'}
  </div>`;
};
// abre uma proposta nova já com o serviço como primeiro item
ACTIONS['svc-propose'] = a => {
    const s = service(a.dataset.id);
    if (!s)
        return;
    openProposal();
    draft.items = [{ serviceId: s.id, name: s.name, qty: 1, price: s.price, rec: isRec(s) }];
    draft.title = s.name;
    refreshProposal();
};

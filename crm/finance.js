'use strict';
/* =========================================================
   Financeiro: contas a receber / a pagar, mensalidades
   recorrentes e saldo do mês.
   ========================================================= */
const FIN_CATS = ['Projeto', 'Mensalidade', 'Ferramentas', 'Infraestrutura', 'Impostos', 'Equipe', 'Marketing', 'Outros'];
SCHEMAS.finance = {
    title: 'Lançamento', icon: 'dollar',
    fields: [
        { k: 'desc', l: 'Descrição', req: 1, full: 1 },
        { k: 'kind', l: 'Tipo', t: 'select', o: [['in', 'Receita (a receber)'], ['out', 'Despesa (a pagar)']] },
        { k: 'value', l: 'Valor (R$)', t: 'number' },
        { k: 'due', l: 'Vencimento', t: 'date' },
        { k: 'paid', l: 'Situação', t: 'select', o: [['0', 'Pendente'], ['1', 'Pago / recebido']] },
        { k: 'category', l: 'Categoria', t: 'select', o: FIN_CATS },
        { k: 'recurring', l: 'Repetir', t: 'select', o: [['0', 'Não repete'], ['1', 'Todo mês']] },
        { k: 'clientId', l: 'Cliente', t: 'client', full: 1 },
        { k: 'notes', l: 'Observações', t: 'textarea' },
    ],
    defaults: () => ({ kind: 'in', paid: '0', due: today(), category: 'Projeto', recurring: '0' }),
};
const isPaid = f => String(f.paid) === '1';
const isLate = f => !isPaid(f) && f.due && f.due < today();
function nextMonth(s) {
    const d = new Date((s || today()) + 'T12:00:00'), day = d.getDate();
    d.setDate(1);
    d.setMonth(d.getMonth() + 1);
    d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
    return iso(d);
}
function togglePaid(id) {
    const f = db.finance.find(x => x.id === id);
    if (!f)
        return;
    const was = isPaid(f);
    f.paid = was ? '0' : '1';
    f.paidAt = was ? '' : today();
    if (!was) {
        log('dollar', `${f.kind === 'out' ? 'Pago' : 'Recebido'}: ${f.desc} · ${brl(f.value)}`);
        if (String(f.recurring) === '1' && !f.spawned) { // mensalidade: lança o próximo mês
            f.spawned = true;
            // id fixo por série+mês (recorrencia.ts): celular e PC geram o mesmo item, sem duplicar
            const sk = seriesKey(f);
            f.seriesId = sk;
            const due = nextDueOfSeries(sk, f.due), id = recId(sk, monthOf(due));
            if (!db.finance.some(x => x.id === id || (x.seriesId === sk && monthOf(x.due) === monthOf(due))))
                db.finance.push({ ...f, id, paid: '0', paidAt: '', spawned: false, due, createdAt: today() });
            toast('Pago · próximo mês já lançado');
        }
        else
            toast(f.kind === 'out' ? 'Marcado como pago' : 'Marcado como recebido');
    }
    save();
    render();
    if ($('.modal.peek') && state.peek)
        openClient(state.peek);
}
// proposta aceita -> entrada 50% + entrega 50% + mensalidade
function financeFromProposal(p, t) {
    if (db.finance.some(f => f.proposalId === p.id))
        return;
    const base = { clientId: p.clientId, proposalId: p.id, kind: 'in', paid: '0', category: 'Projeto', recurring: '0', createdAt: today() };
    if (t.total) {
        const half = Math.round(t.total / 2);
        db.finance.push({ ...base, id: uid(), desc: `Entrada 50% · ${p.title}`, value: half, due: today() });
        db.finance.push({ ...base, id: uid(), desc: `Entrega 50% · ${p.title}`, value: t.total - half, due: addDays(30) });
    }
    if (t.monthly)
        db.finance.push({ ...base, id: uid(), seriesId: 'p-' + p.id, desc: `Mensalidade · ${p.title}`, value: t.monthly, due: addDays(30), category: 'Mensalidade', recurring: '1' });
    setTimeout(() => toast('Recebíveis lançados no Financeiro'), 1400);
}
const finRow = f => {
    const late = isLate(f), paid = isPaid(f);
    return `<div class="fin ${paid ? 'paid' : ''}" data-act="edit" data-type="finance" data-id="${f.id}">
    <button class="check ${paid ? 'on' : ''}" data-act="fin-pay" data-id="${f.id}" aria-label="Marcar como pago"></button>
    <div class="fin-date ${late ? 'late' : ''}"><b>${(f.due || '').slice(8, 10) || '—'}</b><span>${f.due ? new Date(f.due + 'T12:00:00').toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '') : ''}</span></div>
    <div class="fin-main"><div class="fin-t"><span>${esc(f.desc)}</span>${String(f.recurring) === '1' ? `<span class="sig">${ic('repeat', 11)}mensal</span>` : ''}</div>
      <div class="fin-s">${[cname(f.clientId), f.category].filter(Boolean).map(esc).join(' · ')}</div></div>
    <div class="fin-v ${f.kind === 'out' ? 'out' : 'in'}">${f.kind === 'out' ? '− ' : '+ '}${brl(f.value)}</div>
    <span class="fin-st">${tag(paid ? (f.kind === 'out' ? 'Pago' : 'Recebido') : late ? 'Atrasado' : 'Pendente', paid ? 'green' : late ? 'red' : 'gray')}</span>
  </div>`;
};
VIEWS.finance = () => {
    const now = new Date();
    const fm = state.fm || (state.fm = { y: now.getFullYear(), m: now.getMonth() });
    const mk = `${fm.y}-${String(fm.m + 1).padStart(2, '0')}`;
    const inMonth = db.finance.filter(f => (f.due || '').startsWith(mk));
    const late = db.finance.filter(isLate);
    const tab = state.f.fin || 'all';
    const recPrev = sum(inMonth.filter(f => f.kind === 'in'), 'value');
    const recOk = sum(inMonth.filter(f => f.kind === 'in' && isPaid(f)), 'value');
    const desp = sum(inMonth.filter(f => f.kind === 'out'), 'value');
    const despOk = sum(inMonth.filter(f => f.kind === 'out' && isPaid(f)), 'value');
    const mrr = sum(db.finance.filter(f => f.kind === 'in' && String(f.recurring) === '1' && !f.spawned), 'value');
    const tabs = [
        ['all', 'Tudo', inMonth.length, 'gray'],
        ['in', 'Receitas', inMonth.filter(f => f.kind === 'in').length, 'green'],
        ['out', 'Despesas', inMonth.filter(f => f.kind === 'out').length, 'red'],
        ['open', 'Em aberto', inMonth.filter(f => !isPaid(f)).length, 'blue'],
        ['late', 'Atrasados', late.length, 'orange'],
    ];
    let rows = tab === 'late' ? late : inMonth.filter(f => tab === 'all' || (tab === 'in' && f.kind === 'in') || (tab === 'out' && f.kind === 'out') || (tab === 'open' && !isPaid(f)));
    rows = rows.filter(f => matchQ('fin', f.desc, cname(f.clientId), f.category)).sort((a, b) => (a.due || '').localeCompare(b.due || ''));
    const saldo = recOk - despOk;
    return `<div class="page">
    ${pageHead('Financeiro', 'Contas a receber e a pagar, mensalidades e o caixa do mês.', btnI('minus', 'Despesa', 'data-act="new" data-type="finance" data-k="kind" data-v="out"') + btnI('plus', 'Receita', 'data-act="new" data-type="finance" data-k="kind" data-v="in"', 'primary'))}
    <div class="cal-bar"><div class="cal-nav">
      <button class="icon-btn" data-act="fin-move" data-v="-1" aria-label="Mês anterior">${ic('chevL', 18)}</button>
      <h2>${cap(new Date(fm.y, fm.m, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }))}</h2>
      <button class="icon-btn" data-act="fin-move" data-v="1" aria-label="Próximo mês">${ic('chevR', 18)}</button>
      <button class="btn sm" data-act="fin-today">Mês atual</button></div>
      <span class="faint">Recorrência ativa: <b class="mrr-txt">${brl(mrr)}/mês</b></span></div>
    <div class="kpis">
      ${kpi('blue', 'trend', 'Receita prevista', brl(recPrev), `${brl(recPrev - recOk)} a receber`)}
      ${kpi('green', 'checkCircle', 'Recebido', brl(recOk), recPrev ? `${Math.round(recOk / recPrev * 100)}% do previsto` : 'nada previsto')}
      ${kpi('red', 'minus', 'Despesas', brl(desp), `${brl(desp - despOk)} a pagar`)}
      ${kpi(saldo >= 0 ? 'purple' : 'orange', 'briefcase', 'Caixa do mês', brl(saldo), late.length ? `${late.length} lançamento(s) atrasado(s)` : 'nada atrasado')}
    </div>
    <div class="ptabs">${tabs.map(([v, l, n, c]) => `<button class="ptab c-${c} ${tab === v ? 'on' : ''}" data-act="filter" data-f="fin" data-v="${v}"><i class="dot"></i>${l}<span class="cnt">${n}</span></button>`).join('')}</div>
    <div class="pfilters">${searchBox('fin', 'Buscar lançamento')}</div>
    ${rows.length ? `<div class="fin-list">${rows.map(finRow).join('')}</div>` : empty('dollar', tab === 'late' ? 'Nada atrasado.' : 'Nenhum lançamento neste mês.')}
  </div>`;
};
ACTIONS['fin-pay'] = a => togglePaid(a.dataset.id);
ACTIONS['fin-move'] = a => { const d = new Date(state.fm.y, state.fm.m + Number(a.dataset.v), 1); state.fm = { y: d.getFullYear(), m: d.getMonth() }; render(); };
ACTIONS['fin-today'] = () => { const n = new Date(); state.fm = { y: n.getFullYear(), m: n.getMonth() }; render(); };
DASH.push(() => {
    const mk = today().slice(0, 7), month = db.finance.filter(f => (f.due || '').startsWith(mk));
    const toRec = month.filter(f => f.kind === 'in' && !isPaid(f)), toPay = month.filter(f => f.kind === 'out' && !isPaid(f));
    const late = db.finance.filter(isLate);
    const line = (l, v, cls = '') => `<div class="fin-mini"><span>${l}</span><b class="${cls}">${v}</b></div>`;
    return `<section class="block"><div class="block-h"><h3>Financeiro do mês</h3><button class="link" data-act="nav" data-view="finance">Abrir ${ic('arrowRight', 13)}</button></div>
    ${line('Recebido', brl(sum(month.filter(f => f.kind === 'in' && isPaid(f)), 'value')), 'pos')}
    ${line('A receber', brl(sum(toRec, 'value')))}
    ${line('A pagar', brl(sum(toPay, 'value')), 'neg')}
    ${line('Atrasados', late.length ? `${late.length} · ${brl(sum(late, 'value'))}` : 'nenhum', late.length ? 'neg' : '')}
  </section>`;
});
SEARCH.push((m, res) => db.finance.forEach(f => m(f.desc, cname(f.clientId)) && res.push(['dollar', f.desc, `${brl(f.value)} · ${fmtDate(f.due)}`, `data-act="edit" data-type="finance" data-id="${f.id}"`])));
PEEK.push(c => {
    const list = db.finance.filter(f => f.clientId === c.id).sort((a, b) => (a.due || '').localeCompare(b.due || ''));
    if (!list.length)
        return '';
    return `<div class="peek-sec"><h3>Financeiro <span class="faint">${list.length}</span></h3><div class="fin-list compact">${list.map(finRow).join('')}</div></div>`;
});

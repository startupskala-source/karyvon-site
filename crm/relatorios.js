'use strict';
/* =========================================================
   Relatórios: receita por mês, MRR, ticket médio, conversão,
   receita por serviço, inadimplência e origem dos contatos.
   Barras em HTML/CSS (leve, sem biblioteca), exporta CSV.
   ========================================================= */
ICONS.chart = '<path d="M3 3v18h18"/><rect x="7" y="12" width="3" height="6" rx="1"/><rect x="12" y="8" width="3" height="10" rx="1"/><rect x="17" y="5" width="3" height="13" rx="1"/>';
if (!NAV.some(n => n[0] === 'relatorios'))
    NAV.splice(Math.max(0, NAV.findIndex(n => n[0] === 'finance') + 1), 0, ['relatorios', 'chart', 'Relatórios']);
const brlR = (n) => (Number(n) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const pct = (a, b) => (b ? Math.round(a / b * 100) : 0);
const monthLabel = (m) => new Date(m + '-15T12:00:00').toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '') + (m.endsWith('-01') ? ' ' + m.slice(2, 4) : '');
function lastMonths(n) {
    const out = [], d = new Date();
    d.setDate(15);
    for (let i = n - 1; i >= 0; i--) {
        const x = new Date(d.getFullYear(), d.getMonth() - i, 15);
        out.push(`${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}`);
    }
    return out;
}
function calcRelatorio() {
    const meses = lastMonths(12).map(m => ({ m, recebido: 0, previsto: 0, despesas: 0 }));
    const idx = new Map(meses.map((x, i) => [x.m, i]));
    for (const f of db.finance) {
        const pago = String(f.paid) === '1', mes = ((pago ? f.paidAt || f.due : f.due) || '').slice(0, 7), i = idx.get(mes);
        if (i === undefined)
            continue;
        if (f.kind === 'out') {
            if (pago)
                meses[i].despesas += Number(f.value) || 0;
        }
        else if (pago)
            meses[i].recebido += Number(f.value) || 0;
        else
            meses[i].previsto += Number(f.value) || 0;
    }
    // MRR = última mensalidade ativa de cada série
    const series = new Map();
    for (const f of db.finance)
        if (f.kind !== 'out' && String(f.recurring) === '1') {
            const k = seriesKey(f), cur = series.get(k);
            if (!cur || (f.due || '') > (cur.due || ''))
                series.set(k, f);
        }
    const mrr = [...series.values()].filter(f => String(f.recurring) === '1').reduce((a, f) => a + (Number(f.value) || 0), 0);
    const won = db.deals.filter(d => d.stage === 'ganho'), lost = db.deals.filter(d => d.stage === 'perdido');
    const aceitas = db.proposals.filter(p => p.status === 'Aceita');
    const valores = aceitas.length ? aceitas.map(p => proposalTotal(p).total) : won.map(d => Number(d.value) || 0);
    const late = db.finance.filter(f => f.kind !== 'out' && String(f.paid) !== '1' && f.due && f.due < today());
    const porServico = new Map();
    for (const p of aceitas)
        for (const it of p.items) {
            const s = it.serviceId && db.services.find(x => x.id === it.serviceId), nome = s ? s.name : it.name || 'Outro';
            const e = porServico.get(nome) || { nome, valor: 0, n: 0 };
            e.valor += it.qty * it.price * (it.rec ? 12 : 1);
            e.n++;
            porServico.set(nome, e);
        }
    const porOrigem = new Map();
    for (const c of db.clients) {
        const nome = c.source || 'Sem origem', e = porOrigem.get(nome) || { nome, n: 0, convertidos: 0 };
        e.n++;
        if (c.pstage === 'convertido' || ['Ativo', 'Recorrente'].includes(c.status))
            e.convertidos++;
        porOrigem.set(nome, e);
    }
    return {
        meses, recebido12: meses.reduce((a, x) => a + x.recebido, 0), mrr,
        ticket: valores.length ? valores.reduce((a, b) => a + b, 0) / valores.length : 0,
        conversao: pct(won.length, won.length + lost.length), ganhos: won.length, perdidos: lost.length,
        atrasado: late.reduce((a, f) => a + (Number(f.value) || 0), 0), atrasadoN: late.length, clientesAtrasados: new Set(late.map(f => f.clientId).filter(Boolean)).size,
        porServico: [...porServico.values()].sort((a, b) => b.valor - a.valor).slice(0, 8),
        porOrigem: [...porOrigem.values()].sort((a, b) => b.n - a.n).slice(0, 8),
    };
}
const kpiR = (ico, cor, rot, val, sub) => `<div class="kpi c-${cor}"><div class="kpi-top"><span class="kpi-ico">${ic(ico, 15)}</span>${rot}</div><div class="kpi-val">${val}</div><div class="kpi-sub">${sub}</div></div>`;
const vazio = (txt) => `<div class="empty rel-empty">${txt}</div>`;
function barras(rows, fmt) {
    const max = Math.max(1, ...rows.map(r => r.val));
    return `<div class="rel-bars">${rows.map(r => `<div class="rel-bar"><span class="rel-bar-l" title="${esc(r.rot)}">${esc(r.rot)}</span>
    <span class="rel-bar-t"><i style="width:${Math.max(2, r.val / max * 100).toFixed(1)}%"></i></span><b>${fmt(r.val)}</b>${r.extra ? `<small>${r.extra}</small>` : ''}</div>`).join('')}</div>`;
}
VIEWS.relatorios = () => {
    const r = calcRelatorio();
    const max = Math.max(1, ...r.meses.map(x => x.recebido + x.previsto));
    const colunas = r.meses.map(x => `<div class="rel-col" title="${monthLabel(x.m)}: recebido ${brlR(x.recebido)} · a receber ${brlR(x.previsto)} · despesas ${brlR(x.despesas)}">
      <div class="rel-stack"><i class="rel-prev" style="height:${(x.previsto / max * 100).toFixed(1)}%"></i><i class="rel-rec" style="height:${(x.recebido / max * 100).toFixed(1)}%"></i></div>
      <span>${monthLabel(x.m)}</span></div>`).join('');
    return `<div class="page rel-page">
    ${pageHead('Relatórios', 'Últimos 12 meses · números calculados a partir do Financeiro, Pipeline e Propostas', btnI('download', 'Exportar CSV', 'data-act="rel-csv"'))}
    <div class="kpis k5">
      ${kpiR('dollar', 'green', 'Recebido em 12 meses', brlR(r.recebido12), `média ${brlR(r.recebido12 / 12)}/mês`)}
      ${kpiR('repeat', 'purple', 'Recorrência (MRR)', brlR(r.mrr), `${brlR(r.mrr * 12)} por ano`)}
      ${kpiR('award', 'blue', 'Ticket médio', brlR(r.ticket), 'por proposta aceita')}
      ${kpiR('trend', 'orange', 'Conversão', r.conversao + '%', `${r.ganhos} ganhos · ${r.perdidos} perdidos`)}
      ${kpiR('alert', 'red', 'Em atraso', brlR(r.atrasado), r.atrasadoN ? `${r.atrasadoN} lançamento${r.atrasadoN > 1 ? 's' : ''} · ${r.clientesAtrasados} cliente${r.clientesAtrasados === 1 ? '' : 's'}` : 'nada atrasado')}
    </div>
    <div class="block rel-month">
      <div class="block-h"><h3>Receita por mês</h3><div class="rel-legend"><span><i class="rel-rec"></i>Recebido</span><span><i class="rel-prev"></i>A receber</span></div></div>
      <div class="rel-cols">${colunas}</div>
    </div>
    <div class="grid-2">
      <div class="block"><div class="block-h"><h3>Receita por serviço</h3><small class="faint">propostas aceitas · mensal ×12</small></div>
        ${r.porServico.length ? barras(r.porServico.map(s => ({ rot: s.nome, val: s.valor, extra: `${s.n}×` })), brlR) : vazio('Aceite uma proposta para ver a receita por serviço.')}</div>
      <div class="block"><div class="block-h"><h3>Origem dos contatos</h3><small class="faint">quantos viraram cliente</small></div>
        ${r.porOrigem.length ? barras(r.porOrigem.map(o => ({ rot: o.nome, val: o.n, extra: `${pct(o.convertidos, o.n)}% conv.` })), n => String(n)) : vazio('Nenhum contato ainda.')}</div>
    </div>
  </div>`;
};
ACTIONS['rel-csv'] = () => {
    const r = calcRelatorio(), q = (v) => `"${String(v).replace(/"/g, '""')}"`, n = (v) => (Math.round(v * 100) / 100).toString().replace('.', ',');
    const linhas = [['Mês', 'Recebido', 'A receber', 'Despesas', 'Saldo'].map(q).join(';'),
        ...r.meses.map(x => [x.m, n(x.recebido), n(x.previsto), n(x.despesas), n(x.recebido - x.despesas)].map(q).join(';')),
        '', [q('Indicador'), q('Valor')].join(';'),
        [q('MRR'), q(n(r.mrr))].join(';'), [q('Ticket médio'), q(n(r.ticket))].join(';'), [q('Conversão (%)'), q(r.conversao)].join(';'), [q('Em atraso'), q(n(r.atrasado))].join(';'),
        '', [q('Serviço'), q('Receita'), q('Vendas')].join(';'), ...r.porServico.map(s => [q(s.nome), q(n(s.valor)), q(s.n)].join(';')),
        '', [q('Origem'), q('Contatos'), q('Convertidos')].join(';'), ...r.porOrigem.map(o => [q(o.nome), q(o.n), q(o.convertidos)].join(';'))];
    const blob = new Blob(['﻿' + linhas.join('\r\n')], { type: 'text/csv;charset=utf-8' }); // BOM: o Excel abre com acento certo
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `relatorio-karyvon-${today()}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('Relatório exportado');
};

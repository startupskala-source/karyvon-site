'use strict';
/* =========================================================
   Gráficos do Início (SVG puro, sem dependências):
   - linha: novos contatos por dia (7 / 30 / 90 dias)
   - rosca: contatos por etapa da Prosp.Ativa
   Cores: paleta categórica validada (--s1..--s6 em modules.css).
   ========================================================= */
const pad2 = n => String(n).padStart(2, '0');
const dayLabel = k => `${k.slice(8, 10)}/${k.slice(5, 7)}`;
function contactsPerDay(days) {
    const end = new Date();
    end.setHours(12, 0, 0, 0);
    const out = [];
    for (let i = days - 1; i >= 0; i--) {
        const d = new Date(end);
        d.setDate(end.getDate() - i);
        out.push({ k: iso(d), n: 0 });
    }
    const idx = Object.fromEntries(out.map((b, i) => [b.k, i]));
    db.clients.forEach(c => { const k = iso(new Date(arrived(c))); if (k in idx)
        out[idx[k]].n++; });
    return out;
}
function lineChart() {
    const days = state.chartDays || 30;
    const data = contactsPerDay(days), total = sum(data, 'n');
    // largura real do bloco (medida após o render) para o gráfico ocupar tudo sem esticar o texto
    const W = Math.max(300, state.chartW || 640), H = 240, L = 36, R = 14, T = 14, B = 28;
    const max = Math.max(4, Math.ceil(Math.max(...data.map(d => d.n)) / 4) * 4);
    const x = i => L + (W - L - R) * (data.length > 1 ? i / (data.length - 1) : 0.5);
    const y = v => T + (H - T - B) * (1 - v / max);
    const line = data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d.n).toFixed(1)}`).join('');
    const area = `${line}L${x(data.length - 1).toFixed(1)},${y(0)}L${x(0).toFixed(1)},${y(0)}Z`;
    const ticks = [0, max / 4, max / 2, (3 * max) / 4, max];
    const xi = [...new Set([0, Math.round((data.length - 1) / 3), Math.round((2 * (data.length - 1)) / 3), data.length - 1])];
    const lastI = data.length - 1;
    return `<section class="block chart-block">
    <div class="block-h"><h3>Novos contatos</h3>
      <div class="seg">${[7, 30, 90].map(n => `<button class="${days === n ? 'on' : ''}" data-act="chart-days" data-v="${n}">${n} dias</button>`).join('')}</div></div>
    <div class="chart-kpi"><b>${total}</b><span>contato${total === 1 ? '' : 's'} nos últimos ${days} dias · ${(total / days).toFixed(1).replace('.', ',')} por dia</span></div>
    <div class="line-wrap" data-pts='${JSON.stringify(data.map((d, i) => [d.k, d.n, +x(i).toFixed(1), +y(d.n).toFixed(1)]))}' data-w="${W}">
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Novos contatos por dia nos últimos ${days} dias, total ${total}">
        <defs><linearGradient id="lgArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--s1)" stop-opacity=".22"/><stop offset="1" stop-color="var(--s1)" stop-opacity="0"/></linearGradient></defs>
        ${ticks.map(t => `<line class="ch-grid" x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}"/><text class="ch-tick" x="${L - 8}" y="${y(t) + 4}" text-anchor="end">${t}</text>`).join('')}
        ${xi.map(i => `<text class="ch-tick" x="${x(i)}" y="${H - 8}" text-anchor="${i === 0 ? 'start' : i === lastI ? 'end' : 'middle'}">${dayLabel(data[i].k)}</text>`).join('')}
        <path d="${area}" fill="url(#lgArea)"/>
        <path d="${line}" class="ch-line"/>
        <circle class="ch-end" cx="${x(lastI)}" cy="${y(data[lastI].n)}" r="4.5"/>
        <line class="ch-cross" x1="0" x2="0" y1="${T}" y2="${H - B}" style="opacity:0"/>
        <circle class="ch-dot" r="5" cx="0" cy="0" style="opacity:0"/>
      </svg>
      <div class="ch-tip" style="opacity:0"></div>
    </div>
    <table class="sr-only"><caption>Novos contatos por dia</caption><tr><th>Dia</th><th>Contatos</th></tr>${data.map(d => `<tr><td>${dayLabel(d.k)}</td><td>${d.n}</td></tr>`).join('')}</table>
  </section>`;
}
function donutChart() {
    const data = PSTAGES.map((s, i) => ({ label: s.name, n: db.clients.filter(c => c.pstage === s.id).length, color: `var(--s${i + 1})` }));
    const total = sum(data, 'n');
    const S = 180, cx = S / 2, rr = 66, sw = 24, C = 2 * Math.PI * rr;
    const parts = data.filter(d => d.n);
    const gap = parts.length > 1 ? 2.5 : 0;
    let off = 0;
    const segs = data.map((d, i) => {
        if (!d.n)
            return '';
        const len = (d.n / total) * C, seg = `<circle class="ch-seg" data-seg="${i}" cx="${cx}" cy="${cx}" r="${rr}" fill="none" stroke="${d.color}" stroke-width="${sw}"
      stroke-dasharray="${Math.max(0.01, len - gap).toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 ${cx} ${cx})"/>`;
        off += len;
        return seg;
    }).join('');
    const pct = n => total ? Math.round((n / total) * 100) : 0;
    return `<section class="block chart-block">
    <div class="block-h"><h3>Contatos por etapa</h3><button class="link" data-act="nav" data-view="clients">Abrir ${ic('arrowRight', 13)}</button></div>
    <div class="donut" data-total="${total}" data-items='${JSON.stringify(data.map(d => [d.label, d.n, pct(d.n)]))}'>
      <div class="donut-svg">
        <svg viewBox="0 0 ${S} ${S}" role="img" aria-label="Contatos por etapa, total ${total}">
          <circle cx="${cx}" cy="${cx}" r="${rr}" fill="none" class="ch-ring" stroke-width="${sw}"/>
          ${segs}
        </svg>
        <div class="donut-center"><b>${total}</b><span>${total ? 'contatos' : 'sem contatos'}</span></div>
      </div>
      <div class="donut-legend">${data.map((d, i) => `<div class="dl-row ${d.n ? '' : 'zero'}" data-seg="${i}"><i style="background:${d.color}"></i><span>${d.label}</span><b title="${pct(d.n)}%">${d.n}</b></div>`).join('')}</div>
    </div>
  </section>`;
}
function dashCharts() { return `<div class="charts-row">${lineChart()}${donutChart()}</div>`; }
ACTIONS['chart-days'] = a => { state.chartDays = Number(a.dataset.v); render(); };
/* interação: cruz + tooltip na linha; destaque na rosca */
document.addEventListener('pointermove', e => {
    const wrap = e.target.closest && e.target.closest('.line-wrap');
    if (!wrap)
        return;
    const pts = JSON.parse(wrap.dataset.pts), svg = wrap.querySelector('svg'), r = svg.getBoundingClientRect();
    const vx = (e.clientX - r.left) / r.width * Number(wrap.dataset.w);
    let best = 0;
    pts.forEach((p, i) => { if (Math.abs(p[2] - vx) < Math.abs(pts[best][2] - vx))
        best = i; });
    const [k, n, px, py] = pts[best], scale = r.width / Number(wrap.dataset.w);
    const cross = wrap.querySelector('.ch-cross'), dot = wrap.querySelector('.ch-dot'), tip = wrap.querySelector('.ch-tip');
    cross.setAttribute('x1', px);
    cross.setAttribute('x2', px);
    cross.style.opacity = 1;
    dot.setAttribute('cx', px);
    dot.setAttribute('cy', py);
    dot.style.opacity = 1;
    const d = new Date(k + 'T12:00:00');
    tip.innerHTML = `<span>${cap(d.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' }).replace(/\./g, ''))}</span><b>${n} contato${n === 1 ? '' : 's'}</b>`;
    tip.style.opacity = 1;
    const tx = px * scale, half = tip.offsetWidth / 2;
    tip.style.left = Math.max(half, Math.min(r.width - half, tx)) + 'px';
    tip.style.top = Math.max(0, py * scale - 54) + 'px';
});
document.addEventListener('pointerout', e => {
    const wrap = e.target.closest && e.target.closest('.line-wrap');
    if (!wrap || (e.relatedTarget && wrap.contains(e.relatedTarget)))
        return;
    ['.ch-cross', '.ch-dot', '.ch-tip'].forEach(s => { wrap.querySelector(s).style.opacity = 0; });
});
const donutFocus = (box, i) => {
    const items = JSON.parse(box.dataset.items), c = box.querySelector('.donut-center');
    box.classList.toggle('focus', i !== null);
    box.querySelectorAll('[data-seg]').forEach(el => el.classList.toggle('on', el.dataset.seg === String(i)));
    if (i === null)
        c.innerHTML = `<b>${box.dataset.total}</b><span>${Number(box.dataset.total) ? 'contatos' : 'sem contatos'}</span>`;
    else
        c.innerHTML = `<b>${items[i][1]}</b><span>${items[i][0]} · ${items[i][2]}%</span>`;
};
document.addEventListener('pointerover', e => {
    const seg = e.target.closest && e.target.closest('.donut [data-seg]');
    if (!seg)
        return;
    donutFocus(seg.closest('.donut'), Number(seg.dataset.seg));
});
document.addEventListener('pointerout', e => {
    const seg = e.target.closest && e.target.closest('.donut [data-seg]');
    if (!seg)
        return;
    const box = seg.closest('.donut');
    const rt = e.relatedTarget;
    if (rt && rt.closest && rt.closest('.donut [data-seg]'))
        return;
    donutFocus(box, null);
});
// redesenha os gráficos quando a largura do bloco muda (tela cheia, menu oculto, rotação)
const chartRO = new ResizeObserver(entries => {
    const w = Math.round(entries[0].contentRect.width);
    if (!w || Math.abs(w - (state.chartW || 0)) < 8)
        return;
    state.chartW = w;
    const row = document.querySelector('.charts-row');
    if (row) {
        row.outerHTML = dashCharts();
        watchChart();
    }
});
function watchChart() { chartRO.disconnect(); const el = document.querySelector('.line-wrap'); if (el)
    chartRO.observe(el); }
new MutationObserver(() => { const el = document.querySelector('.line-wrap'); if (el && !el.dataset.watched) {
    el.dataset.watched = '1';
    watchChart();
} })
    .observe(document.getElementById('view'), { childList: true, subtree: true });

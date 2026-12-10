'use strict';
/* =========================================================
   Mapa de prospecção: contatos da Prosp.Ativa no mapa,
   agrupados por cidade e coloridos pela etapa.
   - Cidade vem de client.city ("Chapecó/SC", "Chapecó - SC", "Chapecó").
   - Coordenadas: municipios.json (IBGE, 5.570 cidades), carregado só aqui.
   - Mapa: Leaflet + OpenStreetMap, carregados da internet na primeira vez.
   O contêiner do mapa é reaproveitado entre renders (o render troca o
   innerHTML da view), então zoom e posição não se perdem.
   ========================================================= */
ICONS.map = '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/>';
if (!NAV.some(n => n[0] === 'mapa'))
    NAV.splice(Math.max(0, NAV.findIndex(n => n[0] === 'clients') + 1), 0, ['mapa', 'map', 'Mapa']);
const MAPA_COR = { blue: '#337ea9', purple: '#9065b0', orange: '#d9730d', yellow: '#cb912f', green: '#448361', gray: '#787774' };
const MAPA_UFS = 'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ');
let mapaCoords = null, mapaCoordsErr = '';
let mapaLeaflet = null, mapaLeafletErr = '';
let mapaInst = null, mapaLayer = null, mapaBox = null, mapaFitKey = '';
const mapaNorm = (s) => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase()
    .replace(/[^A-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
function mapaLoadCoords() {
    if (mapaCoords || mapaCoordsErr)
        return Promise.resolve();
    return fetch('municipios.json').then(r => { if (!r.ok)
        throw new Error('HTTP ' + r.status); return r.json(); })
        .then(j => { mapaCoords = j; }).catch(e => { mapaCoordsErr = String(e.message || e); });
}
function mapaLoadLeaflet() {
    if (window.L)
        return Promise.resolve(window.L);
    if (mapaLeaflet)
        return mapaLeaflet;
    mapaLeaflet = new Promise((ok, fail) => {
        const css = document.createElement('link');
        css.rel = 'stylesheet';
        css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
        document.head.appendChild(css);
        const s = document.createElement('script');
        s.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
        s.onload = () => ok(window.L);
        s.onerror = () => fail(new Error('sem internet para carregar o mapa'));
        document.head.appendChild(s);
    }).catch(e => { mapaLeafletErr = e.message; mapaLeaflet = null; throw e; });
    return mapaLeaflet;
}
/* "Chapecó/SC" → chave "CHAPECO|SC"; sem UF, só vale se o nome for único no país */
function mapaKey(city) {
    if (!city || !mapaCoords)
        return '';
    const m = city.match(/^(.*?)[\s]*[\/\-,(][\s]*([A-Za-z]{2})\)?\s*$/);
    if (m && MAPA_UFS.includes(m[2].toUpperCase())) {
        const k = mapaNorm(m[1]) + '|' + m[2].toUpperCase();
        return mapaCoords[k] ? k : '';
    }
    const n = mapaNorm(city), hits = Object.keys(mapaCoords).filter(k => k.startsWith(n + '|'));
    return hits.length === 1 ? hits[0] : '';
}
const mapaCityLabel = (k, sample) => {
    const [, uf] = k.split('|');
    const nome = (sample || '').split(/[\/\-,(]/)[0].trim();
    return `${nome || titleCaseM(k.split('|')[0])}/${uf}`;
};
const titleCaseM = (s) => s.toLowerCase().replace(/(^|\s)\S/g, x => x.toUpperCase());
function mapaDados() {
    const f = state.f.mapa || 'todos';
    const lista = db.clients.filter(c => f === 'todos' ? c.pstage !== 'descartado' : (c.pstage || 'novo') === f);
    const grupos = new Map(), semLocal = [];
    for (const c of lista) {
        const k = mapaKey(c.city || '');
        if (!k) {
            semLocal.push(c);
            continue;
        }
        let g = grupos.get(k);
        if (!g) {
            const [lat, lng] = mapaCoords[k];
            g = { key: k, label: mapaCityLabel(k, c.city), lat, lng, clients: [] };
            grupos.set(k, g);
        }
        g.clients.push(c);
    }
    return { f, total: lista.length, grupos: [...grupos.values()].sort((a, b) => b.clients.length - a.clients.length), semLocal };
}
VIEWS.mapa = () => {
    if (!state.f.mapa)
        state.f.mapa = 'todos';
    const pronto = !!mapaCoords || !!mapaCoordsErr;
    if (!pronto)
        mapaLoadCoords().then(() => { if (state.view === 'mapa')
            render(); });
    const d = pronto && mapaCoords ? mapaDados() : { f: state.f.mapa, total: 0, grupos: [], semLocal: [] };
    const counts = (id) => db.clients.filter(c => id === 'todos' ? c.pstage !== 'descartado' : (c.pstage || 'novo') === id).length;
    const chipsHtml = chips('mapa', [['todos', `Todos · ${counts('todos')}`, ''], ...PSTAGES.map(p => [p.id, `${p.name} · ${counts(p.id)}`, p.color])]);
    const noMapa = d.total - d.semLocal.length;
    const cidades = d.grupos.map(g => `<button class="mapa-city" data-act="mapa-go" data-k="${esc(g.key)}">
      <span>${ic('pin', 14)}${esc(g.label)}</span><b>${g.clients.length}</b></button>`).join('');
    const sem = d.semLocal.slice(0, 40).map(c => `<button class="mapa-city" data-act="client" data-id="${c.id}">
      <span>${esc(c.company || c.name)}</span><small>${esc(c.city || 'sem cidade')}</small></button>`).join('');
    return `<div class="page mapa-page">
    ${pageHead('Mapa de prospecção', pronto
        ? `${noMapa} de ${d.total} contato${d.total === 1 ? '' : 's'} no mapa · ${d.grupos.length} cidade${d.grupos.length === 1 ? '' : 's'}`
        : 'Carregando cidades…', btnI('radar', 'Abrir Prosp.Ativa', 'data-act="nav" data-view="clients"'))}
    ${chipsHtml}
    ${mapaCoordsErr ? `<div class="empty">Não consegui carregar a lista de cidades (${esc(mapaCoordsErr)}).</div>` : ''}
    <div class="mapa-wrap">
      <div id="mapaSlot" class="mapa-slot"></div>
      <aside class="mapa-side block">
        <div class="block-h"><h3>Cidades</h3><small class="faint">toque para ir</small></div>
        ${cidades || `<div class="empty rel-empty">${d.total ? 'Nenhum contato com cidade reconhecida.' : 'Nenhum contato nesta etapa. Importe uma planilha ou busque leads na Prosp.Ativa.'}</div>`}
        ${d.semLocal.length ? `<div class="block-h mapa-sem-h"><h3>Sem localização · ${d.semLocal.length}</h3></div>
          <p class="faint mapa-dica">Preencha a cidade como <b>Cidade/UF</b> (ex.: Chapecó/SC).</p>${sem}` : ''}
      </aside>
    </div>
  </div>`;
};
function mapaPopup(g) {
    const itens = g.clients.slice(0, 25).map(c => {
        const p = pst(c.pstage || 'novo');
        return `<a class="mapa-pop-i" data-mapa-client="${c.id}"><i style="background:${MAPA_COR[p.color] || '#787774'}"></i>
      <span><b>${esc(c.company || c.name)}</b><small>${esc(p.one)}${c.phone ? ' · ' + esc(c.phone) : ''}</small></span></a>`;
    }).join('');
    return `<div class="mapa-pop"><div class="mapa-pop-h">${esc(g.label)} · ${g.clients.length}</div>${itens}${g.clients.length > 25 ? `<small>+${g.clients.length - 25} na Prosp.Ativa</small>` : ''}</div>`;
}
/* Pino animado: núcleo com o score, dois anéis de radar (mais rápidos quanto mais quente),
   faíscas orbitando nos quentes e um cartão flutuante com o básico do negócio. */
const mapaHeat = (s) => s >= 70 ? 'hot' : s >= 45 ? 'warm' : 'cold';
function mapaPin(g, i) {
    const best = g.clients.reduce((a, c) => score(c) > score(a) ? c : a, g.clients[0]);
    const s = score(best), h = mapaHeat(s), p = pst(best.pstage || 'novo'), n = g.clients.length;
    const novo = g.clients.some(c => c.unseen);
    const nome = best.company || best.name;
    const linha2 = n > 1 ? `${n} empresas · melhor score ${s}` : `${esc(p.one)}${best.phone ? ' · ' + esc(best.phone) : ''}`;
    return `<div class="kmk kmk-${h}" style="--d:${(i % 12) * 70}ms;--stage:${MAPA_COR[p.color] || '#787774'}">
    <span class="kmk-ring"></span><span class="kmk-ring r2"></span>
    ${h === 'hot' ? '<span class="kmk-orbit"><i></i><i></i><i></i></span>' : ''}
    <span class="kmk-core"><b>${s}</b>${n > 1 ? `<em>${n}</em>` : ''}</span>
    ${novo ? '<span class="kmk-new">NOVO</span>' : ''}
    <div class="kmk-card">
      <strong>${esc(nome)}</strong>
      <span class="kmk-l2">${linha2}</span>
      <span class="kmk-l3"><i></i>${esc(g.label)} · ${h === 'hot' ? '🔥 Quente' : h === 'warm' ? 'Morno' : 'Frio'}</span>
    </div>
  </div>`;
}
function mapaZoomClass() {
    if (!mapaBox || !mapaInst || !mapaLayer)
        return;
    const lo = mapaInst.getZoom() < 7;
    mapaBox.classList.toggle('kmk-lo', lo);
    // tira a sobreposição: maior score primeiro ganha o cartão; quem colidir mostra só o pino (cartão no hover)
    const W = lo ? 150 : 200, H = lo ? 24 : 54, placed = [];
    const items = [];
    mapaLayer.eachLayer((l) => {
        const el = l.getElement && l.getElement();
        if (!el)
            return;
        const p = mapaInst.latLngToContainerPoint(l.getLatLng());
        items.push({ el, x: p.x, y: p.y, s: Number(el.querySelector('.kmk-core b')?.textContent) || 0 });
    });
    items.sort((a, b) => b.s - a.s);
    const pins = items.map(it => [it.x - 24, it.y - 40, it.x + 24, it.y + 24]); // inclui o selo NOVO
    const box = mapaBox.getBoundingClientRect();
    items.forEach((it, i) => {
        const livre = (r) => {
            const over = (q) => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1];
            return !placed.some(over) && !pins.some((q, j) => j !== i && over(q)) && r[0] > 4 && r[2] < box.width - 4 && r[1] > 4 && r[3] < box.height - 18;
        };
        const op = [
            ['', [it.x + 22, it.y - H / 2, it.x + 22 + W, it.y + H / 2]],
            ['kmk-left', [it.x - 22 - W, it.y - H / 2, it.x - 22, it.y + H / 2]],
            ['kmk-bot', [it.x - W / 2, it.y + 26, it.x + W / 2, it.y + 26 + H]],
            ['kmk-top', [it.x - W / 2, it.y - 44 - H, it.x + W / 2, it.y - 44]],
        ];
        const pos = op.find(([, rr]) => livre(rr)), r = pos && pos[1], hit = !r;
        it.el.classList.toggle('kmk-nocard', hit);
        for (const [c] of op)
            if (c)
                it.el.classList.toggle(c, !!pos && pos[0] === c);
        it.el.style.zIndex = String(hit ? 400 + i : 2000 - i);
        if (!hit)
            placed.push(r);
    });
}
function mapaMount() {
    const slot = document.getElementById('mapaSlot');
    if (!slot || !mapaCoords)
        return;
    if (mapaBox) {
        slot.replaceWith(mapaBox);
    }
    else {
        mapaBox = document.createElement('div');
        mapaBox.id = 'mapaBox';
        mapaBox.className = 'mapa-slot';
        mapaBox.innerHTML = '<div class="mapa-msg">Carregando mapa…</div>';
        slot.replaceWith(mapaBox);
    }
    mapaLoadLeaflet().then(L => {
        if (!mapaBox || !document.body.contains(mapaBox))
            return;
        if (!mapaInst) {
            mapaBox.innerHTML = '';
            mapaInst = L.map(mapaBox, { zoomControl: true, attributionControl: true }).setView([-15.8, -50], 4);
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© OpenStreetMap' }).addTo(mapaInst);
            mapaLayer = L.layerGroup().addTo(mapaInst);
            mapaInst.on('zoomend moveend', mapaZoomClass);
            mapaInst.on('popupopen', (e) => {
                const el = e.popup.getElement();
                if (!el)
                    return;
                el.querySelectorAll('[data-mapa-client]').forEach((a) => a.addEventListener('click', () => { mapaInst.closePopup(); openClient(a.dataset.mapaClient); }));
            });
        }
        mapaInst.invalidateSize();
        const d = mapaDados();
        mapaLayer.clearLayers();
        const pts = [];
        d.grupos.forEach((g, i) => {
            const mk = L.marker([g.lat, g.lng], { icon: L.divIcon({ className: 'kmk-wrap', html: mapaPin(g, i), iconSize: [0, 0] }), riseOnHover: true });
            mk.bindPopup(mapaPopup(g), { maxWidth: 300, offset: [0, -22] });
            mk._mapaKey = g.key;
            mk.addTo(mapaLayer);
            pts.push([g.lat, g.lng]);
        });
        mapaZoomClass();
        const fitKey = d.f + '|' + d.grupos.map(g => g.key).join(',');
        if (fitKey !== mapaFitKey) {
            mapaFitKey = fitKey;
            if (pts.length > 1)
                mapaInst.fitBounds(pts, { padding: [40, 40], maxZoom: 9 });
            else if (pts.length === 1)
                mapaInst.setView(pts[0], 9);
        }
    }).catch(() => {
        if (mapaBox)
            mapaBox.innerHTML = `<div class="mapa-msg">Não consegui carregar o mapa (${esc(mapaLeafletErr || 'sem internet')}). A lista de cidades ao lado continua valendo.</div>`;
    });
}
ACTIONS['mapa-go'] = (a) => {
    const k = a.dataset.k;
    if (!mapaInst || !mapaCoords || !mapaCoords[k])
        return;
    mapaInst.flyTo(mapaCoords[k], 10, { duration: .6 });
    mapaLayer.eachLayer((l) => { if (l._mapaKey === k)
        setTimeout(() => l.openPopup(), 650); });
};
const _mapaRender = render;
render = function () { _mapaRender(); if (state.view === 'mapa')
    mapaMount(); };

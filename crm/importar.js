'use strict';
/* =========================================================
   Importar contatos de planilha (CSV ou Excel .xlsx), sem
   biblioteca: o .xlsx é um zip — descompactado com o próprio
   navegador (DecompressionStream) e lido como XML.
   Duplicados: pelo CNPJ e, sem ele, pelo telefone. Nunca pelo
   nome (empresas e filiais repetem nome). Backup antes.
   ========================================================= */
ICONS.sheet = '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/>';
const IMP_FIELDS = [
    ['name', 'Nome do contato', /^(nome|contato|responsavel|name|cliente)$|nome do contato|responsavel/],
    ['company', 'Empresa', /empresa|fantasia|company|negocio|estabelecimento|loja/],
    ['razao', 'Razão social', /razao/],
    ['phone', 'WhatsApp / telefone', /whats|telefone|celular|fone|phone|^tel/],
    ['email', 'E-mail', /e-?mail/],
    ['cnpj', 'CNPJ', /cnpj|documento/],
    ['city', 'Cidade', /cidade|municipio|city/],
    ['segment', 'Segmento', /segmento|categoria|ramo|setor|atividade/],
    ['source', 'Origem', /origem|fonte|source/],
    ['website', 'Site', /^site|website|url/],
    ['instagram', 'Instagram', /insta/],
    ['notes', 'Observações', /obs|nota|coment/],
];
const IMP = { headers: [], rows: [], map: {}, file: '' };
const normH = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const digitsOf = (s) => String(s ?? '').replace(/\D/g, '');
const phoneKey = (s) => { let d = digitsOf(s); if (d.length >= 12 && d.startsWith('55'))
    d = d.slice(2); return d.length >= 10 ? d : ''; };
/* ---------- leitura de CSV ---------- */
function parseCsv(text) {
    const first = text.split(/\r?\n/, 1)[0] || '';
    const sep = [';', ',', '\t'].map(s => [s, first.split(s).length]).sort((a, b) => b[1] - a[1])[0][0];
    const rows = [];
    let row = [], cell = '', q = false;
    for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (q) {
            if (ch === '"') {
                if (text[i + 1] === '"') {
                    cell += '"';
                    i++;
                }
                else
                    q = false;
            }
            else
                cell += ch;
            continue;
        }
        if (ch === '"')
            q = true;
        else if (ch === sep) {
            row.push(cell);
            cell = '';
        }
        else if (ch === '\n' || ch === '\r') {
            if (ch === '\r' && text[i + 1] === '\n')
                i++;
            row.push(cell);
            rows.push(row);
            row = [];
            cell = '';
        }
        else
            cell += ch;
    }
    if (cell || row.length) {
        row.push(cell);
        rows.push(row);
    }
    return rows.filter(r => r.some(c => c.trim()));
}
function decodeText(buf) {
    const utf = new TextDecoder('utf-8').decode(buf).replace(/^﻿/, '');
    return utf.includes('�') ? new TextDecoder('windows-1252').decode(buf) : utf; // CSV salvo pelo Excel no Brasil
}
/* ---------- leitura de .xlsx (zip + XML) ---------- */
async function unzipEntries(buf) {
    const v = new DataView(buf), u8 = new Uint8Array(buf);
    let eocd = -1;
    for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 65557); i--)
        if (v.getUint32(i, true) === 0x06054b50) {
            eocd = i;
            break;
        }
    if (eocd < 0)
        throw new Error('Arquivo Excel inválido');
    const count = v.getUint16(eocd + 10, true);
    let p = v.getUint32(eocd + 16, true);
    const out = new Map(), dec = new TextDecoder();
    for (let n = 0; n < count; n++) {
        if (v.getUint32(p, true) !== 0x02014b50)
            break;
        const method = v.getUint16(p + 10, true), csize = v.getUint32(p + 20, true);
        const nlen = v.getUint16(p + 28, true), elen = v.getUint16(p + 30, true), clen = v.getUint16(p + 32, true), local = v.getUint32(p + 42, true);
        const name = dec.decode(u8.subarray(p + 46, p + 46 + nlen));
        const start = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
        const data = u8.slice(start, start + csize);
        out.set(name, async () => {
            if (method === 0)
                return dec.decode(data);
            if (method !== 8)
                throw new Error('Compressão não suportada no Excel');
            const ds = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
            return new Response(ds).text();
        });
        p += 46 + nlen + elen + clen;
    }
    return out;
}
async function parseXlsx(buf) {
    const z = await unzipEntries(buf), xml = (s) => new DOMParser().parseFromString(s, 'application/xml');
    const shared = [];
    if (z.has('xl/sharedStrings.xml'))
        xml(await z.get('xl/sharedStrings.xml')()).querySelectorAll('si').forEach(si => shared.push([...si.querySelectorAll('t')].map(t => t.textContent).join('')));
    const sheetName = z.has('xl/worksheets/sheet1.xml') ? 'xl/worksheets/sheet1.xml' : [...z.keys()].filter(k => /^xl\/worksheets\/[^/]+\.xml$/.test(k)).sort()[0];
    if (!sheetName)
        throw new Error('Nenhuma planilha encontrada no arquivo');
    const doc = xml(await z.get(sheetName)()), rows = [];
    const colIdx = (ref) => { const m = /^([A-Z]+)/.exec(ref || ''); let n = 0; for (const ch of m ? m[1] : 'A')
        n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
    doc.querySelectorAll('sheetData > row').forEach(r => {
        const row = [];
        r.querySelectorAll('c').forEach(c => {
            const t = c.getAttribute('t'), vEl = c.querySelector('v');
            let val = t === 's' ? shared[Number(vEl && vEl.textContent)] ?? '' : t === 'inlineStr' ? [...c.querySelectorAll('is t')].map(x => x.textContent).join('') : (vEl ? vEl.textContent : '');
            if (t !== 's' && t !== 'inlineStr' && /^\d+\.0+$/.test(val))
                val = val.replace(/\.0+$/, ''); // número inteiro (telefone/CNPJ salvos como número)
            if (t !== 's' && t !== 'inlineStr' && /^\d(\.\d+)?E\+\d+$/i.test(val))
                val = BigInt(Math.round(Number(val))).toString(); // notação científica do Excel
            row[colIdx(c.getAttribute('r'))] = val;
        });
        rows.push(Array.from(row, x => x ?? ''));
    });
    return rows.filter(r => r.some(c => String(c).trim()));
}
/* ---------- telas ---------- */
function openImport() {
    modal(`${modalHead('sheet', 'Importar contatos de planilha')}
    <label class="imp-drop" id="impDrop">${ic('upload', 26)}<b>Escolha ou arraste o arquivo</b><small>Excel (.xlsx) ou CSV. A primeira linha deve ter os nomes das colunas.</small>
      <input type="file" id="impFile" accept=".csv,.xlsx,.txt,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden></label>
    <p class="faint imp-note">Contatos repetidos são pulados pelo CNPJ ou pelo telefone (nunca pelo nome). Um backup é baixado antes de importar.</p>`, 'imp-modal');
    const drop = document.getElementById('impDrop'), inp = document.getElementById('impFile');
    inp.addEventListener('change', () => inp.files && inp.files[0] && readImportFile(inp.files[0]));
    drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over'); });
    drop.addEventListener('dragleave', () => drop.classList.remove('over'));
    drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('over'); const f = e.dataTransfer.files[0]; if (f)
        readImportFile(f); });
}
async function readImportFile(file) {
    try {
        const buf = await file.arrayBuffer();
        const isZip = new Uint8Array(buf, 0, 2)[0] === 0x50 && new Uint8Array(buf, 0, 2)[1] === 0x4b;
        const rows = isZip ? await parseXlsx(buf) : parseCsv(decodeText(buf));
        if (rows.length < 2) {
            toast('A planilha precisa de cabeçalho e pelo menos 1 linha', 'warn');
            return;
        }
        IMP.headers = rows[0].map(h => String(h).trim());
        IMP.rows = rows.slice(1);
        IMP.file = file.name;
        IMP.map = {};
        const used = new Set();
        for (const [k, , re] of IMP_FIELDS) {
            const i = IMP.headers.findIndex((h, j) => !used.has(j) && re.test(normH(h)));
            if (i >= 0) {
                IMP.map[k] = i;
                used.add(i);
            }
        }
        openImportMap();
    }
    catch (e) {
        toast('Não consegui ler o arquivo: ' + e.message, 'warn');
    }
}
function importPlan() {
    const cnpjs = new Set(db.clients.map(c => digitsOf(c.cnpj)).filter(d => d.length === 14));
    const phones = new Set(db.clients.map(c => phoneKey(c.phone)).filter(Boolean));
    const get = (r, k) => (IMP.map[k] !== undefined ? String(r[IMP.map[k]] ?? '').trim() : '');
    return IMP.rows.map(r => {
        const name = get(r, 'name') || get(r, 'company') || get(r, 'razao');
        const cnpj = digitsOf(get(r, 'cnpj')), ph = phoneKey(get(r, 'phone'));
        let status = 'novo';
        if (!name)
            status = 'vazio';
        else if ((cnpj.length === 14 && cnpjs.has(cnpj)) || (cnpj.length !== 14 && ph && phones.has(ph)))
            status = 'dup';
        if (status === 'novo') {
            if (cnpj.length === 14)
                cnpjs.add(cnpj);
            if (ph)
                phones.add(ph);
        } // repetido dentro da própria planilha
        return { r, status, name, get: (k) => get(r, k) };
    });
}
function openImportMap() {
    const plan = importPlan(), n = { novo: 0, dup: 0, vazio: 0 };
    plan.forEach(p => n[p.status]++);
    const opts = (k) => `<option value="">— não importar —</option>` + IMP.headers.map((h, i) => `<option value="${i}" ${IMP.map[k] === i ? 'selected' : ''}>${esc(h || 'Coluna ' + (i + 1))}</option>`).join('');
    const shown = ['name', 'company', 'phone', 'cnpj', 'city'];
    modal(`${modalHead('sheet', 'Importar · ' + esc(IMP.file))}
    <div class="imp-sum">${tag(n.novo + ' novos', 'green')}${n.dup ? tag(n.dup + ' já existem (pulados)', 'gray') : ''}${n.vazio ? tag(n.vazio + ' sem nome (pulados)', 'orange') : ''}</div>
    <div class="imp-map">${IMP_FIELDS.map(([k, l]) => `<label class="field"><span>${l}</span><select data-imp="${k}">${opts(k)}</select></label>`).join('')}</div>
    <div class="imp-prev"><table><thead><tr>${shown.map(k => `<th>${IMP_FIELDS.find(f => f[0] === k)[1]}</th>`).join('')}<th></th></tr></thead>
      <tbody>${plan.slice(0, 6).map(p => `<tr class="${p.status === 'novo' ? '' : 'dup'}">${shown.map(k => `<td>${esc(p.get(k))}</td>`).join('')}<td>${p.status === 'novo' ? '' : p.status === 'dup' ? 'já existe' : 'sem nome'}</td></tr>`).join('')}</tbody></table></div>
    <div class="modal-foot">${btnI('arrowLeft', 'Outro arquivo', 'type="button" data-act="imp-open"', 'ghost')}<span class="sp"></span>
      <button type="button" class="btn" data-act="close">Cancelar</button>
      <button type="button" class="btn primary" data-act="imp-run" ${n.novo ? '' : 'disabled'}>Importar ${n.novo} contato${n.novo === 1 ? '' : 's'}</button></div>`, 'wide imp-modal');
}
document.addEventListener('change', e => {
    const t = e.target;
    if (!t.dataset || !t.dataset.imp)
        return;
    const k = t.dataset.imp;
    if (t.value === '')
        delete IMP.map[k];
    else
        IMP.map[k] = Number(t.value);
    openImportMap();
});
Object.assign(ACTIONS, {
    'imp-open': () => openImport(),
    'imp-run': async () => {
        const plan = importPlan().filter(p => p.status === 'novo');
        if (!plan.length)
            return;
        try {
            await exportData();
        }
        catch (e) { /* segue: o backup é uma garantia extra */ }
        const now = Date.now();
        for (const p of plan) {
            const cnpj = digitsOf(p.get('cnpj'));
            db.clients.push({
                id: uid(), name: p.get('name') || p.get('company') || p.get('razao'), company: p.get('company') || p.get('razao'), razao: p.get('razao'),
                phone: p.get('phone'), email: p.get('email').toLowerCase(), cnpj: cnpj.length === 14 && typeof fmtCnpj === 'function' ? fmtCnpj(cnpj) : p.get('cnpj'),
                city: p.get('city'), segment: p.get('segment'), source: p.get('source') || 'Planilha', website: p.get('website'), instagram: p.get('instagram'), notes: p.get('notes'),
                status: 'Lead', pstage: 'novo', unseen: true, at: now, createdAt: today(),
            });
        }
        log('sheet', `${plan.length} contatos importados de ${IMP.file}`);
        save();
        closeModal();
        go('clients');
        render();
        toast(`${plan.length} contato${plan.length === 1 ? '' : 's'} importado${plan.length === 1 ? '' : 's'}`);
    },
});
// botões: Prosp.Ativa e Ajustes
const _vClientsImp = VIEWS.clients;
VIEWS.clients = () => _vClientsImp().replace('<button class="btn primary" data-act="new" data-type="clients">', btnI('sheet', 'Importar planilha', 'data-act="imp-open"') + '<button class="btn primary" data-act="new" data-type="clients">');
const _vSetImp = VIEWS.settings;
VIEWS.settings = () => _vSetImp().replace('<div class="set-row"><div><h4>Exportar dados</h4>', `<div class="set-row"><div><h4>Importar contatos</h4><p>De uma planilha Excel (.xlsx) ou CSV. Repetidos são pulados pelo CNPJ ou telefone.</p></div>${btnI('sheet', 'Importar planilha', 'data-act="imp-open"')}</div>
   <div class="set-row"><div><h4>Exportar dados</h4>`);

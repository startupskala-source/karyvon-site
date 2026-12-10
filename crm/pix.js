'use strict';
/* =========================================================
   PIX copia-e-cola (BR Code do Banco Central) + QR desenhado aqui
   mesmo, sem gateway e sem custo. Chave/nome/cidade em Ajustes.
   ========================================================= */
ICONS.pix = '<path d="m12 2.5 3.4 3.4a2.2 2.2 0 0 0 1.6.6h1.2L22 10.3a2.4 2.4 0 0 1 0 3.4l-3.8 3.8H17a2.2 2.2 0 0 0-1.6.7L12 21.5l-3.4-3.3a2.2 2.2 0 0 0-1.6-.7H5.8L2 13.7a2.4 2.4 0 0 1 0-3.4l3.8-3.8H7a2.2 2.2 0 0 0 1.6-.6z"/>';
/* ---------- BR Code (EMV) ---------- */
const pixAscii = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9 .,\-/@+_*]/g, '').trim();
function crc16(str) {
    let crc = 0xFFFF;
    for (let i = 0; i < str.length; i++) {
        crc ^= str.charCodeAt(i) << 8;
        for (let j = 0; j < 8; j++)
            crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xFFFF : (crc << 1) & 0xFFFF;
    }
    return crc.toString(16).toUpperCase().padStart(4, '0');
}
function pixKeyNormalize(k) {
    const raw = String(k || '').trim(), d = raw.replace(/\D/g, '');
    if (/@/.test(raw))
        return raw.toLowerCase(); // e-mail
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(raw))
        return raw.toLowerCase(); // aleatória
    if (/^\+/.test(raw))
        return '+' + d; // telefone já com +55
    if (d.length === 14)
        return d; // CNPJ
    if (/^\d{3}\.\d{3}\.\d{3}-\d{2}$/.test(raw))
        return d; // CPF formatado
    if (d.length === 11 && /^\d+$/.test(raw) && cpfValid(d))
        return d; // CPF só com números
    if (d.length === 11 || d.length === 10)
        return '+55' + d; // celular/fixo com DDD
    return raw;
}
function cpfValid(d) {
    if (!/^\d{11}$/.test(d) || /^(\d)+$/.test(d))
        return false;
    const dv = n => { let s = 0; for (let i = 0; i < n; i++)
        s += +d[i] * (n + 1 - i); const r = s * 10 % 11; return r === 10 ? 0 : r; };
    return dv(9) === +d[9] && dv(10) === +d[10];
}
function pixKeyKind(k) {
    const n = pixKeyNormalize(k);
    if (!k)
        return '';
    if (n.includes('@'))
        return 'E-mail';
    if (n.startsWith('+55'))
        return 'Telefone ' + n;
    if (/^\d{14}$/.test(n))
        return 'CNPJ';
    if (/^\d{11}$/.test(n))
        return 'CPF';
    if (/^[0-9a-f-]{36}$/.test(n))
        return 'Chave aleatória';
    return 'Formato não reconhecido — confira';
}
function pixPayload({ key, name, city, amount, txid, desc }) {
    const f = (id, v) => id + String(v.length).padStart(2, '0') + v;
    const acc = f('00', 'br.gov.bcb.pix') + f('01', pixKeyNormalize(key)) + (desc ? f('02', pixAscii(desc).slice(0, 40)) : '');
    const tx = (pixAscii(txid).replace(/[^A-Za-z0-9]/g, '') || '***').slice(0, 25);
    let p = f('00', '01') + f('26', acc) + f('52', '0000') + f('53', '986')
        + (Number(amount) > 0 ? f('54', Number(amount).toFixed(2)) : '')
        + f('58', 'BR') + f('59', pixAscii(name).toUpperCase().slice(0, 25) || 'RECEBEDOR')
        + f('60', pixAscii(city).toUpperCase().slice(0, 15) || 'BRASIL') + f('62', f('05', tx)) + '6304';
    return p + (KCore.crc16(p) ?? crc16(p)); // C++ (WebAssembly) com reserva em TypeScript
}
/* ---------- QR Code (modo byte, correção M) — versão TypeScript de reserva; a principal é core/kcore.cpp ----------
   Baseado no algoritmo do qrcodegen (Nayuki, MIT). */
const QR_ECC_M = [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28];
const QR_BLK_M = [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49];
function qrMatrix(text) {
    const bytes = Array.from(new TextEncoder().encode(text));
    const rawModules = v => { let r = (16 * v + 128) * v + 64; if (v >= 2) {
        const n = Math.floor(v / 7) + 2;
        r -= (25 * n - 10) * n - 55;
        if (v >= 7)
            r -= 36;
    } return r; };
    const dataCw = v => Math.floor(rawModules(v) / 8) - QR_ECC_M[v] * QR_BLK_M[v];
    let ver = 1;
    for (; ver <= 40; ver++)
        if (4 + (ver < 10 ? 8 : 16) + bytes.length * 8 <= dataCw(ver) * 8)
            break;
    if (ver > 40)
        throw new Error('Texto grande demais para QR');
    // bits de dados
    const bits = [], push = (val, len) => { for (let i = len - 1; i >= 0; i--)
        bits.push((val >>> i) & 1); };
    push(4, 4);
    push(bytes.length, ver < 10 ? 8 : 16);
    bytes.forEach(b => push(b, 8));
    const cap = dataCw(ver) * 8;
    push(0, Math.min(4, cap - bits.length));
    push(0, (8 - bits.length % 8) % 8);
    for (let pad = 0xEC; bits.length < cap; pad ^= 0xEC ^ 0x11)
        push(pad, 8);
    const data = [];
    for (let i = 0; i < bits.length; i += 8)
        data.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));
    // Reed-Solomon
    const mul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) {
        z = (z << 1) ^ ((z >>> 7) * 0x11D);
        z ^= ((y >>> i) & 1) * x;
    } return z & 0xFF; };
    const eccLen = QR_ECC_M[ver], nBlk = QR_BLK_M[ver];
    const div = new Array(eccLen).fill(0);
    div[eccLen - 1] = 1;
    for (let i = 0, root = 1; i < eccLen; i++) {
        for (let j = 0; j < eccLen; j++) {
            div[j] = mul(div[j], root);
            if (j + 1 < eccLen)
                div[j] ^= div[j + 1];
        }
        root = mul(root, 0x02);
    }
    const rem = d => { const r = new Array(eccLen).fill(0); for (const b of d) {
        const f = b ^ r.shift();
        r.push(0);
        div.forEach((c, i) => { r[i] ^= mul(c, f); });
    } return r; };
    const rawCw = Math.floor(rawModules(ver) / 8), nShort = nBlk - rawCw % nBlk, shortLen = Math.floor(rawCw / nBlk);
    const blocks = [];
    for (let i = 0, k = 0; i < nBlk; i++) {
        const d = data.slice(k, k + shortLen - eccLen + (i < nShort ? 0 : 1));
        k += d.length;
        const e = rem(d);
        if (i < nShort)
            d.push(0);
        blocks.push(d.concat(e));
    }
    const cw = [];
    for (let i = 0; i < blocks[0].length; i++)
        blocks.forEach((b, j) => { if (i !== shortLen - eccLen || j >= nShort)
            cw.push(b[i]); });
    // matriz
    const size = ver * 4 + 17;
    const M = Array.from({ length: size }, () => new Array(size).fill(false)), F = Array.from({ length: size }, () => new Array(size).fill(false));
    const set = (x, y, dark) => { M[y][x] = dark; F[y][x] = true; };
    for (let i = 0; i < size; i++) {
        set(6, i, i % 2 === 0);
        set(i, 6, i % 2 === 0);
    }
    const finder = (x, y) => { for (let dy = -4; dy <= 4; dy++)
        for (let dx = -4; dx <= 4; dx++) {
            const d = Math.max(Math.abs(dx), Math.abs(dy)), xx = x + dx, yy = y + dy;
            if (xx >= 0 && xx < size && yy >= 0 && yy < size)
                set(xx, yy, d !== 2 && d !== 4);
        } };
    finder(3, 3);
    finder(size - 4, 3);
    finder(3, size - 4);
    if (ver > 1) {
        const n = Math.floor(ver / 7) + 2, step = Math.floor((ver * 8 + n * 3 + 5) / (n * 4 - 4)) * 2, pos = [6];
        for (let p = size - 7; pos.length < n; p -= step)
            pos.splice(1, 0, p);
        for (let i = 0; i < n; i++)
            for (let j = 0; j < n; j++) {
                if ((i === 0 && j === 0) || (i === 0 && j === n - 1) || (i === n - 1 && j === 0))
                    continue;
                for (let dy = -2; dy <= 2; dy++)
                    for (let dx = -2; dx <= 2; dx++)
                        set(pos[i] + dx, pos[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
            }
    }
    const bit = (v, i) => ((v >>> i) & 1) !== 0;
    const format = mask => {
        const d = (0 << 3) | mask;
        let r = d; // correção M = 00
        for (let i = 0; i < 10; i++)
            r = (r << 1) ^ ((r >>> 9) * 0x537);
        const b = ((d << 10) | r) ^ 0x5412;
        for (let i = 0; i <= 5; i++)
            set(8, i, bit(b, i));
        set(8, 7, bit(b, 6));
        set(8, 8, bit(b, 7));
        set(7, 8, bit(b, 8));
        for (let i = 9; i < 15; i++)
            set(14 - i, 8, bit(b, i));
        for (let i = 0; i < 8; i++)
            set(size - 1 - i, 8, bit(b, i));
        for (let i = 8; i < 15; i++)
            set(8, size - 15 + i, bit(b, i));
        set(8, size - 8, true);
    };
    format(0);
    if (ver >= 7) {
        let r = ver;
        for (let i = 0; i < 12; i++)
            r = (r << 1) ^ ((r >>> 11) * 0x1F25);
        const b = (ver << 12) | r;
        for (let i = 0; i < 18; i++) {
            const a = size - 11 + i % 3, c = Math.floor(i / 3);
            set(a, c, bit(b, i));
            set(c, a, bit(b, i));
        }
    }
    for (let i = 0, right = size - 1; right >= 1; right -= 2) {
        if (right === 6)
            right = 5;
        for (let v = 0; v < size; v++)
            for (let j = 0; j < 2; j++) {
                const x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - v : v;
                if (!F[y][x] && i < cw.length * 8) {
                    M[y][x] = bit(cw[i >>> 3], 7 - (i & 7));
                    i++;
                }
            }
    }
    const MASKS = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, x => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
        (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => x * y % 2 + x * y % 3 === 0,
        (x, y) => (x * y % 2 + x * y % 3) % 2 === 0, (x, y) => ((x + y) % 2 + x * y % 3) % 2 === 0];
    const applyMask = m => { for (let y = 0; y < size; y++)
        for (let x = 0; x < size; x++)
            if (!F[y][x] && MASKS[m](x, y))
                M[y][x] = !M[y][x]; };
    const penalty = () => {
        let p = 0, dark = 0;
        for (let y = 0; y < size; y++)
            for (let x = 0; x < size; x++) {
                if (M[y][x])
                    dark++;
                if (x < size - 1 && y < size - 1 && M[y][x] === M[y][x + 1] && M[y][x] === M[y + 1][x] && M[y][x] === M[y + 1][x + 1])
                    p += 3;
            }
        for (let a = 0; a < size; a++)
            for (const row of [true, false]) {
                let run = 1;
                for (let b = 1; b < size; b++) {
                    const cur = row ? M[a][b] : M[b][a], prev = row ? M[a][b - 1] : M[b - 1][a];
                    if (cur === prev) {
                        run++;
                        if (run === 5)
                            p += 3;
                        else if (run > 5)
                            p++;
                    }
                    else
                        run = 1;
                }
            }
        return p + Math.floor(Math.abs(dark * 20 - size * size * 10) / (size * size)) * 10;
    };
    let best = 0, bestP = Infinity;
    for (let m = 0; m < 8; m++) {
        applyMask(m);
        format(m);
        const p = penalty();
        if (p < bestP) {
            bestP = p;
            best = m;
        }
        applyMask(m);
    }
    applyMask(best);
    format(best);
    return M;
}
function qrSvg(text, px = 220) {
    const M = KCore.qr(text) || qrMatrix(text), n = M.length, q = 4, s = n + q * 2; // C++ primeiro
    let d = '';
    for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++)
            if (M[y][x])
                d += `M${x + q} ${y + q}h1v1h-1z`;
    return `<svg class="pix-qr" viewBox="0 0 ${s} ${s}" width="${px}" height="${px}" shape-rendering="crispEdges" role="img" aria-label="QR Code PIX"><rect width="${s}" height="${s}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
/* ---------- telas ---------- */
const pixName = () => db.settings.pixName || db.settings.company || '';
const pixReady = () => !!(db.settings.pixKey && pixName());
function openPix({ amount, desc, txid, clientId, back }) {
    if (!pixReady()) {
        toast('Cadastre sua chave PIX em Ajustes primeiro', 'warn');
        closeModal();
        go('settings');
        return;
    }
    const code = pixPayload({ key: db.settings.pixKey, name: pixName(), city: db.settings.pixCity, amount, txid, desc });
    const c = client(clientId) || {};
    const msg = `Olá${c.name ? ', ' + c.name.split(' ')[0] : ''}! Segue o PIX de ${brl2(amount)}${desc ? ' referente a ' + desc : ''}.\n\nPIX copia e cola:\n${code}\n\nQualquer dúvida, estou à disposição. — ${db.settings.company}`;
    KPIX.last = { code, msg, phone: c.phone };
    modal(`${modalHead('pix', 'Cobrar via PIX')}
    <div class="pix-box">
      <div class="pix-qr-wrap">${qrSvg(code)}</div>
      <div class="pix-info">
        <div class="pix-val">${brl2(amount)}</div>
        <div class="muted">${esc(desc || '')}${c.name ? ' · ' + esc(c.company || c.name) : ''}</div>
        <div class="pix-to">Recebedor: <b>${esc(pixName())}</b><br>Chave: ${esc(db.settings.pixKey)}</div>
        <textarea class="pix-code" readonly rows="4">${esc(code)}</textarea>
        <div class="pix-actions">
          ${btnI('copy', 'Copiar código', 'data-act="pix-copy"', 'primary')}
          ${btnI('send', c.phone ? 'Enviar no WhatsApp' : 'Copiar mensagem', 'data-act="pix-wa"')}
        </div>
        <p class="faint pix-note">O valor cai direto na sua conta. Depois, marque o lançamento como recebido no Financeiro.</p>
      </div>
    </div>
    ${back ? `<div class="modal-foot">${btnI('arrowLeft', 'Voltar', `type="button" data-act="${back.act}" data-id="${back.id}"`, 'ghost')}</div>` : ''}`, 'pix-modal');
}
const brl2 = n => (Number(n) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const KPIX = { last: null };
const copyText = (t, ok) => (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast(ok), () => prompt('Copie:', t));
Object.assign(ACTIONS, {
    'pix-copy': () => KPIX.last && copyText(KPIX.last.code, 'Código PIX copiado'),
    'pix-wa': () => {
        const l = KPIX.last;
        if (!l)
            return;
        const ph = String(l.phone || '').replace(/\D/g, '');
        if (ph.length >= 10)
            window.open(`https://wa.me/${ph.length <= 11 ? '55' + ph : ph}?text=${encodeURIComponent(l.msg)}`, '_blank');
        else
            copyText(l.msg, 'Mensagem com o PIX copiada');
    },
    'pix-fin': a => {
        const f = db.finance.find(x => x.id === a.dataset.id);
        if (!f)
            return;
        openPix({ amount: f.value, desc: f.desc, txid: 'KV' + f.id, clientId: f.clientId, back: { act: 'edit-fin', id: f.id } });
    },
    'edit-fin': a => openForm('finance', a.dataset.id),
    'pix-prop': a => {
        const p = db.proposals.find(x => x.id === a.dataset.id);
        if (!p)
            return;
        const t = proposalTotal(p), entrada = Math.round(t.total / 2) || t.monthly;
        openPix({ amount: entrada, desc: `Entrada ${pnum(p)} · ${p.title}`, txid: 'KV' + p.id, clientId: p.clientId, back: { act: 'doc', id: p.id } });
    },
});
// botão PIX nos recebíveis pendentes (lista do Financeiro)
const pixable = id => { const f = db.finance.find(x => x.id === id); return f && f.kind !== 'out' && !isPaid(f) && Number(f.value) > 0; };
const pixBtn = id => `<button class="icon-btn pix-btn" data-act="pix-fin" data-id="${id}" title="Cobrar via PIX" aria-label="Cobrar via PIX">${ic('pix', 16)}</button>`;
const _vFinance = VIEWS.finance;
VIEWS.finance = () => _vFinance().replace(/(data-type="finance" data-id="([^"]+)">[\s\S]*?)(<span class="fin-st">)/g, (m, pre, id, st) => pre + (pixable(id) ? pixBtn(id) : '') + st);
// no formulário do lançamento e na proposta
const _openFormPix = openForm;
openForm = function (type, id, defaults) {
    _openFormPix(type, id, defaults);
    if (type === 'finance' && id && pixable(id))
        $('.modal-foot .sp')?.insertAdjacentHTML('beforebegin', btnI('pix', 'Cobrar via PIX', `type="button" data-act="pix-fin" data-id="${id}"`));
};
const _openDocPix = openDoc;
openDoc = function (id) {
    _openDocPix(id);
    const p = db.proposals.find(x => x.id === id);
    if (p && proposalTotal(p).total > 0)
        $('.doc-actions .sp')?.insertAdjacentHTML('afterend', btnI('pix', 'PIX da entrada', `data-act="pix-prop" data-id="${id}"`, 'sm'));
};
// Ajustes: dados do PIX
const _vSetPix = VIEWS.settings;
VIEWS.settings = () => _vSetPix().replace('<div class="set-row"><div><h4>Modo escuro</h4>', `<div class="set-row"><div><h4>Chave PIX</h4><p>CNPJ, CPF, e-mail, celular ou chave aleatória.${db.settings.pixKey ? ` <b>Tipo: ${esc(pixKeyKind(db.settings.pixKey))}</b>` : ''}</p></div><input id="setPixKey" data-setting="pixKey" value="${esc(db.settings.pixKey || '')}" placeholder="Sua chave PIX"></div>
   <div class="set-row"><div><h4>Nome do recebedor</h4><p>Como aparece no app do banco (até 25 letras).</p></div><input id="setPixName" data-setting="pixName" maxlength="25" value="${esc(db.settings.pixName || db.settings.company || '')}"></div>
   <div class="set-row"><div><h4>Cidade do recebedor</h4><p>Exigida pelo padrão do PIX.</p></div><input id="setPixCity" data-setting="pixCity" maxlength="15" value="${esc(db.settings.pixCity || '')}" placeholder="Ex.: Joinville"></div>
   <div class="set-row"><div><h4>Modo escuro</h4>`);

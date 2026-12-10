'use strict';
/* =========================================================
   CNPJ: busca dados da empresa na Receita (via nuvem, com cache;
   sem nuvem, direto na BrasilAPI) e evita cliente duplicado
   comparando pelo CNPJ — nunca pelo nome (filiais têm o mesmo nome).
   ========================================================= */
const onlyDigits = s => String(s || '').replace(/\D/g, '');
const fmtCnpj = s => { const d = onlyDigits(s); return d.length === 14 ? d.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5') : s; };
function cnpjValid(c) {
    const d = onlyDigits(c);
    if (d.length !== 14 || /^(\d)\1+$/.test(d))
        return false;
    const calc = n => { let s = 0, p = n - 7; for (let i = 0; i < n; i++) {
        s += +d[i] * p--;
        if (p < 2)
            p = 9;
    } const r = s % 11; return r < 2 ? 0 : 11 - r; };
    return calc(12) === +d[12] && calc(13) === +d[13];
}
const titleCase = s => String(s || '').toLowerCase().replace(/(^|\s|-)(\p{L})/gu, (m, a, b) => a + b.toUpperCase()).replace(/\b(Da|De|Do|Das|Dos|E)\b/g, w => w.toLowerCase());
// campos novos no cadastro do contato (logo no começo)
SCHEMAS.clients.fields.splice(0, 0, { k: 'cnpj', l: 'CNPJ', t: 'cnpj' }, { k: 'razao', l: 'Razão social' });
SCHEMAS.clients.fields.splice(SCHEMAS.clients.fields.findIndex(f => f.k === 'city') + 1, 0, { k: 'address', l: 'Endereço', full: 1 });
async function lookupCnpj(n) {
    const d = onlyDigits(n);
    if (typeof KS !== 'undefined' && KS.base() !== null && KS.token())
        return KS.api('GET', '/api/cnpj?n=' + d);
    const r = await fetch('https://brasilapi.com.br/api/cnpj/v1/' + d, { signal: AbortSignal.timeout(10000) });
    if (r.status === 404)
        throw new Error('CNPJ não encontrado na Receita.');
    if (!r.ok)
        throw new Error('Consulta indisponível agora. Tente de novo.');
    return r.json();
}
function fillFromCnpj(form, data) {
    const set = (k, v, force) => { const el = form.elements[k]; if (el && v && (force || !el.value.trim()))
        el.value = v; };
    const tel = onlyDigits(data.ddd_telefone_1 || data.telefone_1 || '');
    const addr = [titleCase(data.descricao_tipo_de_logradouro ? data.descricao_tipo_de_logradouro + ' ' + data.logradouro : data.logradouro), data.numero, titleCase(data.complemento), titleCase(data.bairro)].filter(Boolean).join(', ') + (data.cep ? ' · CEP ' + String(data.cep).replace(/^(\d{5})(\d{3})$/, '$1-$2') : '');
    set('razao', titleCase(data.razao_social), true);
    set('company', titleCase(data.nome_fantasia || data.razao_social));
    set('phone', tel.length >= 10 ? tel : '');
    set('email', String(data.email || '').toLowerCase());
    set('city', data.municipio ? `${titleCase(data.municipio)}/${data.uf || ''}` : '');
    set('address', addr, true);
    set('segment', titleCase((data.cnae_fiscal_descricao || '').split(/[,;(]/)[0]).slice(0, 60));
    const sit = String(data.descricao_situacao_cadastral || '').toUpperCase();
    return sit && sit !== 'ATIVA' ? sit : '';
}
// o campo CNPJ ganha o botão "Buscar"
const _field = field;
field = function (f, v) {
    if (f.t !== 'cnpj')
        return _field(f, v);
    return `<label class="field cnpj-field"><span>${f.l}</span><div class="cnpj-row">
    <input name="${f.k}" value="${esc(v ? fmtCnpj(v) : '')}" inputmode="numeric" placeholder="00.000.000/0000-00" autocomplete="off">
    <button type="button" class="btn sm" data-act="cnpj-buscar">${ic('search', 14)}<span>Buscar</span></button></div></label>`;
};
ACTIONS['cnpj-buscar'] = async (a) => {
    const form = a.closest('form'), el = form.elements.cnpj, d = onlyDigits(el.value);
    if (!cnpjValid(d)) {
        toast('CNPJ inválido — confira os números', 'warn');
        el.focus();
        return;
    }
    el.value = fmtCnpj(d);
    const dup = db.clients.find(c => onlyDigits(c.cnpj) === d && c.id !== form.dataset.id);
    if (dup)
        toast(`Esse CNPJ já está cadastrado: ${dup.company || dup.name}`, 'warn');
    a.disabled = true;
    a.querySelector('span').textContent = 'Buscando…';
    try {
        const sit = fillFromCnpj(form, await lookupCnpj(d));
        toast(sit ? `Dados preenchidos — atenção: empresa ${sit.toLowerCase()} na Receita` : 'Dados da Receita preenchidos', sit ? 'warn' : 'ok');
    }
    catch (e) {
        toast(e.message === 'Failed to fetch' ? 'Sem conexão para consultar o CNPJ' : e.message, 'warn');
    }
    a.disabled = false;
    a.querySelector('span').textContent = 'Buscar';
};
// busca sozinho quando completar os 14 dígitos
document.addEventListener('input', e => {
    const t = e.target;
    if (t.name !== 'cnpj' || !t.form || t.form.dataset.form !== 'clients')
        return;
    const d = onlyDigits(t.value);
    if (d.length === 14 && cnpjValid(d) && t.dataset.looked !== d) {
        t.dataset.looked = d;
        t.form.querySelector('[data-act="cnpj-buscar"]')?.click();
    }
});
// ao salvar: CNPJ formatado e aviso de duplicado (pelo documento, não pelo nome)
const _saveForm = saveForm;
saveForm = function (form) {
    if (form.dataset.form === 'clients' && form.elements.cnpj) {
        const el = form.elements.cnpj, d = onlyDigits(el.value);
        if (d && !cnpjValid(d)) {
            toast('CNPJ inválido — confira ou deixe em branco', 'warn');
            el.focus();
            return;
        }
        el.value = d ? fmtCnpj(d) : '';
        const dup = d && db.clients.find(c => onlyDigits(c.cnpj) === d && c.id !== form.dataset.id);
        if (dup && !confirm(`Já existe um contato com esse CNPJ: ${dup.company || dup.name}.\nSalvar outro mesmo assim?`))
            return;
    }
    return _saveForm(form);
};

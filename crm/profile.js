'use strict';
/* =========================================================
   Perfil: foto, dados pessoais, desempenho do mês e atividade.
   ========================================================= */
window.PAGE_CRUMBS = Object.assign(window.PAGE_CRUMBS || {}, { profile: ['profile', 'user', 'Perfil'] });
const me = () => db.settings.profile || (db.settings.profile = {});
const myName = () => db.settings.userName || 'Seu nome';
// avatar do usuário: foto (se houver) ou iniciais
function userAvatar(cls = '') {
    const src = me().photo;
    return src ? `<img class="avatar user-photo ${cls}" src="${src}" alt="">` : avatar(db.settings.userName || db.settings.company, cls);
}
// redesenha o rodapé do menu com a foto (substitui o do polish.js)
function sideFoot() {
    return `<button class="profile" data-act="nav" data-view="profile" title="Meu perfil">
      ${userAvatar()}<span class="profile-txt"><b>${esc(db.settings.userName || 'Seu perfil')}</b><small>${esc(me().role || db.settings.company)}</small></span></button>
    <button class="icon-btn theme-ico" data-act="theme" aria-label="Alternar tema" title="Alternar tema"></button>`;
}
function monthStats() {
    const m0 = new Date();
    m0.setDate(1);
    m0.setHours(0, 0, 0, 0);
    const t = m0.getTime(), mk = iso(m0).slice(0, 7);
    return [
        ['send', 'orange', 'Contatos abordados', db.clients.filter(c => (c.contactedAt || 0) >= t).length],
        ['award', 'green', 'Convertidos', db.clients.filter(c => c.pstage === 'convertido').length],
        ['file', 'blue', 'Propostas criadas', db.proposals.filter(p => (p.createdAt || '').startsWith(mk)).length],
        ['checkCircle', 'purple', 'Propostas aceitas', db.proposals.filter(p => p.status === 'Aceita' && (p.createdAt || '').startsWith(mk)).length],
        ['dollar', 'green', 'Recebido no mês', brl(sum(db.finance.filter(f => f.kind === 'in' && String(f.paid) === '1' && (f.paidAt || f.due || '').startsWith(mk)), 'value'))],
        ['tasks', 'yellow', 'Tarefas concluídas', db.tasks.filter(x => x.done && (x.doneAt || 0) >= t).length],
    ];
}
VIEWS.profile = () => {
    const p = me();
    const fld = (k, l, ph, type = 'text', full = false) => `<label class="field ${full ? 'full' : ''}"><span>${l}</span><input id="pf_${k}" data-profile="${k}" type="${type}" value="${esc(p[k] || '')}" placeholder="${ph}"></label>`;
    const since = db.settings.since || (db.settings.since = today());
    return `<div class="page profile-page">
    <div class="pf-hero">
      <div class="pf-photo" data-act="pf-photo" title="Alterar foto">${userAvatar('xl')}<span class="pf-photo-edit">${ic('edit', 16)}</span></div>
      <div class="pf-id">
        <h1>${esc(myName())}</h1>
        <p>${[p.role, db.settings.company].filter(Boolean).map(esc).join(' · ')}</p>
        <div class="pf-meta">${p.city ? `<span>${ic('pin', 13)}${esc(p.city)}</span>` : ''}${p.email ? `<span>${ic('mail', 13)}${esc(p.email)}</span>` : ''}<span>${ic('calendar', 13)}No CRM desde ${fmtDate(since, true)}</span></div>
      </div>
      <div class="pf-actions">${btnI('upload', p.photo ? 'Trocar foto' : 'Adicionar foto', 'data-act="pf-photo"', 'sm')}${p.photo ? btnI('trash', 'Remover', 'data-act="pf-photo-del"', 'sm ghost') : ''}</div>
      <input type="file" id="pfFile" accept="image/*" hidden>
    </div>

    <div class="pf-grid">
      <section class="block">
        <div class="block-h"><h3>Seus dados</h3><span class="faint pf-saved" id="pfSaved">Salvo automaticamente</span></div>
        <div class="form-grid pf-form">
          <label class="field"><span>Nome</span><input id="pf_userName" data-setting="userName" value="${esc(db.settings.userName || '')}" placeholder="Como você quer ser chamado"></label>
          ${fld('role', 'Cargo', 'Ex.: Fundador, Comercial')}
          ${fld('email', 'E-mail', 'voce@karyvon.com', 'email')}
          ${fld('phone', 'WhatsApp', '(11) 99999-9999', 'tel')}
          ${fld('city', 'Cidade', 'Ex.: São Paulo, SP')}
          ${fld('site', 'Site / portfólio', 'karyvon.com.br', 'url')}
          <label class="field full"><span>Sobre / assinatura</span><textarea id="pf_bio" data-profile="bio" rows="3" placeholder="Uma frase sobre você ou a Karyvon — aparece nas propostas">${esc(p.bio || '')}</textarea></label>
        </div>
      </section>

      <section class="block">
        <div class="block-h"><h3>Seu mês</h3><span class="faint">${cap(new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }))}</span></div>
        <div class="pf-stats">${monthStats().map(([i, c, l, v]) => `<div class="pf-stat c-${c}"><span class="pf-stat-ico">${ic(i, 15)}</span><b>${v}</b><small>${l}</small></div>`).join('')}</div>
      </section>

      <section class="block pf-wide">
        <div class="block-h"><h3>Atividade recente</h3></div>
        ${db.activities.slice(0, 10).map(a => `<div class="act"><span class="ai">${ic(ICONS[a.icon] ? a.icon : 'activity', 13)}</span><span>${esc(a.text)}</span><time>${ago(a.at)}</time></div>`).join('') || empty('activity', 'Nenhuma atividade ainda.')}
      </section>
    </div>
  </div>`;
};
/* ---------- edição (salva enquanto digita) ---------- */
let pfTimer = null;
document.addEventListener('input', e => {
    const el = e.target;
    if (!el.dataset || (!el.dataset.profile && !(el.dataset.setting === 'userName' && state.view === 'profile')))
        return;
    if (el.dataset.profile)
        me()[el.dataset.profile] = el.value.trim();
    const s = $('#pfSaved');
    if (s)
        s.textContent = 'Salvando…';
    clearTimeout(pfTimer);
    pfTimer = setTimeout(() => {
        save();
        const f = $('#sideFoot');
        if (f)
            f.innerHTML = sideFoot();
        syncTheme();
        const h = $('.pf-id h1');
        if (h)
            h.textContent = myName();
        const s2 = $('#pfSaved');
        if (s2)
            s2.textContent = 'Salvo';
    }, 400);
});
/* ---------- foto ---------- */
ACTIONS['pf-photo'] = () => $('#pfFile')?.click();
ACTIONS['pf-photo-del'] = () => { delete me().photo; save(); render(); toast('Foto removida'); };
document.addEventListener('change', e => {
    if (e.target.id !== 'pfFile')
        return;
    const file = e.target.files[0];
    if (!file)
        return;
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
        const S = 256, c = document.createElement('canvas');
        c.width = c.height = S;
        const k = Math.max(S / img.width, S / img.height), w = img.width * k, h = img.height * k;
        c.getContext('2d').drawImage(img, (S - w) / 2, (S - h) / 2, w, h); // recorte central quadrado
        me().photo = c.toDataURL('image/jpeg', 0.86);
        URL.revokeObjectURL(url);
        save();
        render();
        toast('Foto atualizada');
    };
    img.onerror = () => toast('Não foi possível ler a imagem', 'warn');
    img.src = url;
    e.target.value = '';
});

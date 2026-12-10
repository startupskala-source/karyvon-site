'use strict';
/* =========================================================
   Studio CRM — CRM para agência de sites & software
   Dados salvos no navegador (localStorage). Sem dependências.
   ========================================================= */
/* ---------------- utils ---------------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const uid = () => Math.random().toString(36).slice(2, 10);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const brl = n => (Number(n) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const iso = d => d.toLocaleDateString('sv-SE');
const today = () => iso(new Date());
const addDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
const fmtDate = (s, long) => s
    ? new Date(s + 'T12:00:00').toLocaleDateString('pt-BR', long ? { day: '2-digit', month: 'long', year: 'numeric' } : { day: '2-digit', month: 'short' }).replace('.', '')
    : '—';
const sum = (arr, f) => arr.reduce((a, x) => a + (Number(typeof f === 'function' ? f(x) : f ? x[f] : x) || 0), 0);
const ago = t => {
    const m = Math.round((Date.now() - t) / 60000);
    if (m < 1)
        return 'agora';
    if (m < 60)
        return `há ${m} min`;
    const h = Math.round(m / 60);
    if (h < 24)
        return `há ${h} h`;
    const d = Math.round(h / 24);
    return d === 1 ? 'ontem' : `há ${d} dias`;
};
const initials = n => (n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const COLORS = ['gray', 'brown', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink', 'red'];
const hashColor = s => COLORS[[...String(s)].reduce((a, c) => a + c.charCodeAt(0), 0) % (COLORS.length - 1) + 1];
const tag = (text, color = 'gray') => `<span class="tag c-${color}">${esc(text)}</span>`;
const avatar = (name, cls = '') => `<span class="avatar c-${hashColor(name)} ${cls}">${esc(initials(name))}</span>`;
const waLink = phone => { let d = String(phone || '').replace(/\D/g, ''); if (!d)
    return ''; if (d.length <= 11)
    d = '55' + d; return `https://wa.me/${d}`; };
/* ---------------- ícones (traço, estilo Lucide) ---------------- */
const ICONS = {
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
    pipeline: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 7.5v8M12 7.5v4.5M16 7.5v6"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    file: '<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5z"/><path d="M14 2v6h6M8.5 13h7M8.5 17h4.5"/>',
    layers: '<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 17 10 5 10-5M2 12l10 5 10-5"/>',
    tasks: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
    grid: '<rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5"/>',
    settings: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    more: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',
    briefcase: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2M2 13h20"/>',
    dollar: '<path d="M12 2v20M17 5.5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
    repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
    trend: '<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>',
    calendar: '<rect x="3" y="4.5" width="18" height="17" rx="2"/><path d="M16 2.5v4M8 2.5v4M3 10h18"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
    chat: '<path d="M21 11.5a8.4 8.4 0 0 1-12.9 7.1L3 20l1.4-4.6A8.5 8.5 0 1 1 21 11.5z"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
    tag: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8z"/><circle cx="7" cy="7" r="1.5"/>',
    compass: '<circle cx="12" cy="12" r="10"/><path d="m16.2 7.8-2.1 6.3-6.3 2.1 2.1-6.3z"/>',
    status: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5"/>',
    edit: '<path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    printer: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
    rotate: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>',
    activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
    alert: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    checkCircle: '<circle cx="12" cy="12" r="10"/><path d="m8 12 3 3 5-6"/>',
    xCircle: '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6M9 9l6 6"/>',
    arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    arrowLeft: '<path d="M19 12H5M11 18l-6-6 6-6"/>',
    award: '<circle cx="12" cy="8" r="6"/><path d="M15.5 13 17 22l-5-3-5 3 1.5-9"/>',
    send: '<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
    percent: '<path d="M19 5 5 19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
    columns: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M15 3v18"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5.1 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.8 4H7.2a2 2 0 0 0-1.7 1.1z"/>',
    radar: '<path d="M19.07 4.93A10 10 0 1 0 22 12"/><path d="M16.24 7.76A6 6 0 1 0 18 12"/><circle cx="12" cy="12" r="2"/><path d="m13.4 10.6 5.6-5.6"/>',
    star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20z"/>',
    at: '<circle cx="12" cy="12" r="4"/><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8"/>',
    play: '<path d="m7 4 13 8-13 8z"/>',
    pause: '<path d="M7 4h3v16H7zM14 4h3v16h-3z"/>',
    plug: '<path d="M9 2v6M15 2v6M6 8h12v4a6 6 0 0 1-12 0zM12 18v4"/>',
    flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.4-.5-2-1-3-1.1-2.1-.2-4 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.2.4-2.3 1-3.3.3 1.9 1.6 3.3 3.5 3.8z"/>',
};
const MARK = '<svg class="brand-mark" viewBox="0 0 100 100" aria-hidden="true"><path d="M15 14 25 5l9 9v72l-9 9-10-9z"/><path d="M40 50C49 29 67 13 97 4 89 27 70 43 40 50z"/><path d="M40 52C63 56 80 71 91 96 69 86 52 72 40 52z"/></svg>';
const ic = (n, s = 16) => `<svg class="i" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ICONS.activity}</svg>`;
/* ---------------- domínio ---------------- */
const STAGES = [
    { id: 'lead', name: 'Novo lead', color: 'gray' },
    { id: 'qualificado', name: 'Qualificado', color: 'blue' },
    { id: 'proposta', name: 'Proposta enviada', color: 'purple' },
    { id: 'negociacao', name: 'Negociação', color: 'orange' },
    { id: 'ganho', name: 'Fechado', color: 'green' },
    { id: 'perdido', name: 'Perdido', color: 'red' },
];
const stage = id => STAGES.find(s => s.id === id) || STAGES[0];
const PROJECT_STATUS = [
    { id: 'Briefing', name: 'Briefing', color: 'gray' },
    { id: 'Design', name: 'Design', color: 'pink' },
    { id: 'Desenvolvimento', name: 'Desenvolvimento', color: 'blue' },
    { id: 'Revisão', name: 'Revisão', color: 'yellow' },
    { id: 'Entregue', name: 'Entregue', color: 'green' },
];
const pstatus = id => PROJECT_STATUS.find(s => s.id === id) || PROJECT_STATUS[0];
const PROPOSAL_STATUS = { Rascunho: 'gray', Enviada: 'blue', Aceita: 'green', Recusada: 'red' };
const CLIENT_STATUS = { Lead: 'yellow', Ativo: 'blue', Recorrente: 'green', Inativo: 'gray' };
const PSTAGES = [
    { id: 'novo', name: 'Novos', one: 'Novo', color: 'blue' },
    { id: 'contatado', name: 'Abordados', one: 'Abordado', color: 'purple' },
    { id: 'respondeu', name: 'Responderam', one: 'Respondeu', color: 'orange' },
    { id: 'reuniao', name: 'Reunião', one: 'Reunião', color: 'yellow' },
    { id: 'convertido', name: 'Convertidos', one: 'Convertido', color: 'green' },
    { id: 'descartado', name: 'Descartados', one: 'Descartado', color: 'gray' },
];
const pst = id => PSTAGES.find(s => s.id === id) || PSTAGES[0];
const NEXT = { novo: ['wa', 'Abordar'], contatado: ['respondeu', 'Respondeu'], respondeu: ['reuniao', 'Agendar'], reuniao: ['convertido', 'Converter'] };
// score de oportunidade p/ agência: sem site = venda quente
// kscore: nota dada pelo agente de prospecção (análise de site, sistema e redes sociais) — vale mais que a conta automática
const score = c => c.kscore != null && c.kscore !== '' && !isNaN(Number(c.kscore)) ? Math.round(Number(c.kscore)) : Math.min(100, (c.website ? 0 : 35) + (c.phone ? 25 : 0) + (c.email ? 10 : 0) + (c.instagram ? 5 : 0)
    + (Number(c.rating) >= 4 ? 10 : 0) + (Number(c.reviews) >= 30 ? 15 : 0));
const heat = n => n >= 70 ? ['Quente', 'red'] : n >= 45 ? ['Morno', 'yellow'] : ['Frio', 'blue'];
const arrived = c => c.at || Date.parse((c.createdAt || today()) + 'T12:00:00');
const DEFAULT_TPL = 'Olá {nome}! Tudo bem? Encontrei a {empresa} no Google e tenho uma ideia para trazer mais clientes pelo digital — sites e sistemas sob medida, feitos pela Karyvon. Posso te mostrar em 2 minutos?';
const PRIORITY = { Alta: 'red', 'Média': 'orange', Baixa: 'gray' };
const CATEGORY = { Site: 'blue', Software: 'purple', Marketing: 'pink', Recorrente: 'green' };
const SEGMENTS = ['Saúde', 'Jurídico', 'Imobiliário', 'Fitness', 'Alimentação', 'Logística', 'Beleza', 'Agronegócio', 'Educação', 'Varejo', 'Tecnologia', 'Outro'];
const SOURCES = ['Instagram', 'Indicação', 'Google', 'WhatsApp', 'LinkedIn', 'Evento', 'Site', 'Outro'];
const PROJECT_TYPES = ['Site institucional', 'Landing page', 'E-commerce', 'Software sob medida', 'Sistema web', 'App mobile', 'Automação', 'Outro'];
const isRec = s => String(s?.recurring) === '1';
const NAV = [
    ['dashboard', 'home', 'Início'],
    ['clients', 'radar', 'Prosp.Ativa'],
    ['pipeline', 'pipeline', 'Pipeline'],
    ['proposals', 'file', 'Propostas'],
    ['projects', 'layers', 'Projetos'],
    ['agenda', 'calendar', 'Agenda'],
    ['tasks', 'tasks', 'Tarefas'],
    ['finance', 'dollar', 'Financeiro'],
    ['docs', 'book', 'Docs'],
    ['services', 'grid', 'Serviços'],
    ['settings', 'settings', 'Ajustes'],
];
const SCHEMAS = {
    clients: {
        title: 'Contato', icon: 'user',
        fields: [
            { k: 'company', l: 'Empresa' }, { k: 'name', l: 'Nome do contato', req: 1 },
            { k: 'phone', l: 'WhatsApp', t: 'tel' }, { k: 'email', l: 'E-mail', t: 'email' },
            { k: 'website', l: 'Site' }, { k: 'instagram', l: 'Instagram' },
            { k: 'city', l: 'Cidade' }, { k: 'segment', l: 'Segmento' },
            { k: 'rating', l: 'Nota no Google', t: 'number' }, { k: 'reviews', l: 'Nº de avaliações', t: 'number' },
            { k: 'pstage', l: 'Etapa da prospecção', t: 'select', o: PSTAGES.map(p => [p.id, p.one]) }, { k: 'status', l: 'Status do cliente', t: 'select', o: Object.keys(CLIENT_STATUS) },
            { k: 'source', l: 'Origem', t: 'select', o: ['Google Maps', 'API', ...SOURCES] },
            { k: 'notes', l: 'Notas', t: 'textarea' },
        ],
        defaults: () => ({ status: 'Lead', source: 'Instagram', pstage: 'novo' }),
    },
    deals: {
        title: 'Negócio', icon: 'pipeline',
        fields: [
            { k: 'title', l: 'Título do negócio', req: 1, full: 1 },
            { k: 'clientId', l: 'Cliente', t: 'client' }, { k: 'serviceId', l: 'Serviço', t: 'service' },
            { k: 'value', l: 'Valor (R$)', t: 'number' }, { k: 'stage', l: 'Etapa', t: 'select', o: STAGES.map(s => [s.id, s.name]) },
            { k: 'prob', l: 'Probabilidade (%)', t: 'number' }, { k: 'close', l: 'Previsão de fechamento', t: 'date' },
            { k: 'notes', l: 'Notas', t: 'textarea' },
        ],
        defaults: () => ({ stage: 'lead', prob: 20, close: addDays(30) }),
    },
    projects: {
        title: 'Projeto', icon: 'layers',
        fields: [
            { k: 'name', l: 'Nome do projeto', req: 1, full: 1 },
            { k: 'clientId', l: 'Cliente', t: 'client' }, { k: 'type', l: 'Tipo', t: 'select', o: PROJECT_TYPES },
            { k: 'status', l: 'Status', t: 'select', o: PROJECT_STATUS.map(s => s.id) }, { k: 'progress', l: 'Progresso (%)', t: 'number' },
            { k: 'deadline', l: 'Prazo de entrega', t: 'date' }, { k: 'value', l: 'Valor (R$)', t: 'number' },
            { k: 'notes', l: 'Notas', t: 'textarea' },
        ],
        defaults: () => ({ status: 'Briefing', progress: 0, deadline: addDays(30), type: 'Site institucional' }),
    },
    tasks: {
        title: 'Tarefa', icon: 'tasks',
        fields: [
            { k: 'title', l: 'Tarefa', req: 1, full: 1 },
            { k: 'due', l: 'Data', t: 'date' }, { k: 'priority', l: 'Prioridade', t: 'select', o: Object.keys(PRIORITY) },
            { k: 'clientId', l: 'Cliente', t: 'client', full: 1 }, { k: 'notes', l: 'Notas', t: 'textarea' },
        ],
        defaults: () => ({ due: today(), priority: 'Média' }),
    },
    services: {
        title: 'Serviço', icon: 'grid',
        fields: [
            { k: 'name', l: 'Nome', req: 1, full: 1 },
            { k: 'category', l: 'Categoria', t: 'select', o: Object.keys(CATEGORY) }, { k: 'price', l: 'Preço base (R$)', t: 'number' },
            { k: 'recurring', l: 'Cobrança', t: 'select', o: [['0', 'Pagamento único'], ['1', 'Mensal (recorrente)']], full: 1 },
            { k: 'desc', l: 'Descrição', t: 'textarea' },
        ],
        defaults: () => ({ category: 'Site', recurring: '0' }),
    },
};
/* ---------------- dados ---------------- */
const KEY = 'karyvon-crm-v2';
localStorage.removeItem('studio-crm-v1');
let db = load();
function seed() {
    return {
        settings: { company: 'Karyvon', waTemplate: DEFAULT_TPL, api: {} },
        services: [
            { id: 's1', name: 'Site institucional', category: 'Site', price: 3500, recurring: '0', desc: 'Site responsivo até 6 páginas, SEO on-page, formulário e integração com WhatsApp.' },
            { id: 's2', name: 'Landing page de alta conversão', category: 'Site', price: 1800, recurring: '0', desc: 'Página única focada em captação, copy estratégica e pixel configurado.' },
            { id: 's3', name: 'E-commerce', category: 'Site', price: 8900, recurring: '0', desc: 'Loja virtual completa com pagamentos, frete e painel de pedidos.' },
            { id: 's4', name: 'Software sob medida', category: 'Software', price: 25000, recurring: '0', desc: 'Sistema web personalizado para os processos do cliente.' },
            { id: 's5', name: 'Sistema web / SaaS MVP', category: 'Software', price: 18000, recurring: '0', desc: 'MVP validável com login, painel e cobrança recorrente.' },
            { id: 's6', name: 'App mobile', category: 'Software', price: 22000, recurring: '0', desc: 'App iOS + Android com publicação nas lojas.' },
            { id: 's7', name: 'Automação & integrações', category: 'Software', price: 4500, recurring: '0', desc: 'Integra WhatsApp, CRM, planilhas e ERPs. Fim do trabalho manual.' },
            { id: 's8', name: 'SEO mensal', category: 'Recorrente', price: 1200, recurring: '1', desc: 'Conteúdo, otimização técnica e relatório mensal de posições.' },
            { id: 's9', name: 'Manutenção & hospedagem', category: 'Recorrente', price: 390, recurring: '1', desc: 'Hospedagem, backups, SSL, atualizações e suporte.' },
            { id: 's10', name: 'Gestão de tráfego', category: 'Marketing', price: 1500, recurring: '1', desc: 'Campanhas Meta e Google Ads com otimização semanal.' },
            { id: 's11', name: 'Identidade visual', category: 'Marketing', price: 2200, recurring: '0', desc: 'Logo, paleta, tipografia e manual de marca.' },
        ],
        clients: [], deals: [], proposals: [], projects: [], tasks: [], activities: [],
        events: [], finance: [], docs: [], notes: [], tabs: [],
    };
}
function load() {
    try {
        const d = JSON.parse(localStorage.getItem(KEY));
        if (d && Array.isArray(d.clients)) {
            if (d.settings && d.settings.company === 'Studio Digital')
                d.settings.company = 'Karyvon';
            ['events', 'finance', 'docs', 'notes'].forEach(k => { if (!Array.isArray(d[k]))
                d[k] = []; });
            d.settings.api = d.settings.api || {};
            d.settings.waTemplate = d.settings.waTemplate || DEFAULT_TPL;
            d.clients.forEach(c => { if (!c.pstage)
                c.pstage = ['Ativo', 'Recorrente'].includes(c.status) ? 'convertido' : 'contatado'; });
            return d;
        }
    }
    catch (e) { /* ignore */ }
    return seed();
}
function save() { localStorage.setItem(KEY, JSON.stringify(db)); if (typeof KS !== "undefined")
    KS.changed(); } // KS: sync.js (nuvem)
const client = id => db.clients.find(c => c.id === id);
const service = id => db.services.find(s => s.id === id);
const cname = id => { const c = client(id); return c ? (c.company || c.name) : ''; };
function log(icon, text) {
    db.activities.unshift({ id: uid(), icon, text, at: Date.now() });
    db.activities = db.activities.slice(0, 60);
}
function proposalTotal(p) {
    const once = sum(p.items.filter(i => !i.rec), i => i.qty * i.price);
    const monthly = sum(p.items.filter(i => i.rec), i => i.qty * i.price);
    const disc = once * (Number(p.discount) || 0) / 100;
    return { once, monthly, disc, total: once - disc };
}
const firstName = () => String(db.settings.userName || '').trim().split(/\s+/)[0] || '';
const pnum = p => '#' + String(p.number).padStart(3, '0');
// faturado = negócios ganhos + propostas aceitas sem negócio vinculado
const revenue = id => sum(db.deals.filter(d => d.clientId === id && d.stage === 'ganho'), 'value')
    + sum(db.proposals.filter(p => p.clientId === id && p.status === 'Aceita' && !p.dealId), p => proposalTotal(p).total);
/* ---------------- estado / router ---------------- */
const state = { sel: new Set(), view: 'dashboard', q: {}, f: { prosp: 'novo', sort: 'recent', seg: '', proposals: 'Todas', pipe: 'board' }, peek: null };
let draft = null; // proposta em edição
// registros usados pelos módulos (docs, agenda, financeiro, extras)
const ACTIONS = {}, FORMS = {}, SEARCH = [], DASH = [], PEEK = [];
const isNative = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
const openExternal = url => { if (isNative())
    location.href = url;
else
    window.open(url, '_blank', 'noopener'); };
const parseHash = () => { const [v, arg] = (location.hash.slice(2) || 'dashboard').split('/'); state.view = v; state.arg = arg ? decodeURIComponent(arg) : ''; };
function go(view, arg) { const h = '#/' + view + (arg ? '/' + encodeURIComponent(arg) : ''); if (location.hash !== h)
    location.hash = h;
else
    render(); }
window.addEventListener('hashchange', () => { parseHash(); render(); window.scrollTo(0, 0); });
/* ---------------- shell ---------------- */
let render = function render() {
    const v = VIEWS[state.view] ? state.view : 'dashboard';
    const a = document.activeElement, fid = a && a.id, pos = a && a.selectionStart;
    const ae = document.activeElement;
    const editing = (v === 'docs' || v === 'tab') && state.arg && ae && ae.closest && ae.closest('.blk-text, .doc-title, .cell');
    if (!editing) {
        const view = $('#view'), key = v + '/' + (state.arg || '');
        view.innerHTML = VIEWS[v]();
        if (view.dataset.key !== key) {
            view.dataset.key = key;
            view.classList.remove('enter');
            void view.offsetWidth;
            view.classList.add('enter');
        }
    }
    const overdue = db.tasks.filter(t => !t.done && t.due && t.due <= today()).length;
    const unseen = db.clients.filter(c => c.unseen).length;
    const badgeFor = id => id === 'tasks' && overdue ? `<span class="badge">${overdue}</span>` : id === 'clients' && unseen ? `<span class="badge blue">${unseen}</span>` : '';
    $('#nav').innerHTML = typeof qNav === 'function' ? qNav(v, badgeFor) : `<div class="side-label side-label-row">Workspace<button class="tree-add show" data-act="tab-new" title="Nova aba" aria-label="Nova aba">${ic('plus', 14)}</button></div>` + NAV.map(([id, i, l]) => `<button class="side-item ${v === id ? 'active' : ''}" data-act="nav" data-view="${id}">${ic(i)}<span>${l}</span>${badgeFor(id)}</button>`).join('') + (typeof tabsNav === 'function' ? tabsNav(v) : '') + (typeof docsSidebar === 'function' ? docsSidebar() : '');
    const dot = $('#menuDot');
    if (dot)
        dot.classList.toggle('on', !!(overdue || unseen));
    const cur = NAV.find(n => n[0] === v) || (window.PAGE_CRUMBS || {})[v] || (typeof tabCrumb === 'function' && tabCrumb()) || NAV[0];
    $('#crumb').innerHTML = `<span class="crumb-brand" data-act="nav" data-view="dashboard">${MARK}<span>${esc(db.settings.company)}</span></span><span class="sep">/</span><b>${cur[2]}</b>`;
    $('#wsName').textContent = db.settings.company;
    document.title = `${unseen ? `(${unseen}) ` : ''}${cur[2]} · Karyvon CRM`;
    const foot = $('#sideFoot');
    if (foot && typeof sideFoot === 'function')
        foot.innerHTML = sideFoot();
    if (typeof updateBell === 'function')
        updateBell();
    syncTheme();
    if (fid) {
        const el = document.getElementById(fid);
        if (el && el !== a) {
            el.focus();
            try {
                el.setSelectionRange(pos, pos);
            }
            catch (e) { /* noop */ }
        }
    }
};
function syncTheme() {
    const dark = document.documentElement.dataset.theme === 'dark';
    $$('.theme-ico').forEach(e => e.innerHTML = ic(dark ? 'sun' : 'moon', 17));
    $$('.theme-lbl').forEach(e => e.textContent = dark ? 'Modo claro' : 'Modo escuro');
    $('meta[name="theme-color"]').content = dark ? '#191919' : '#ffffff';
}
function toggleTheme() {
    const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = t;
    localStorage.setItem('crm-theme', t);
    syncTheme();
    if (state.view === 'settings')
        render();
}
const toggleMenu = (force) => $('.app').classList.toggle('menu-open', force);
const closeMenu = () => toggleMenu(false);
function toast(msg, kind = 'ok') {
    const el = document.createElement('div');
    el.className = 'toast ' + kind;
    el.innerHTML = ic(kind === 'warn' ? 'alert' : 'check', 15) + `<span>${esc(msg)}</span>`;
    $('#toast').appendChild(el);
    setTimeout(() => el.remove(), 2600);
}
/* ---------------- componentes ---------------- */
const pageHead = (title, sub = '', actions = '') => `<div class="page-head"><div class="ph-row"><div><h1 class="page-title">${title}</h1>${sub ? `<p class="page-sub">${sub}</p>` : ''}</div><div class="ph-actions">${actions}</div></div></div>`;
const chips = (f, opts) => `<div class="chips">${opts.map(([v, l, c]) => `<button class="chip ${state.f[f] === v ? 'on' : ''}" data-act="filter" data-f="${f}" data-v="${esc(v)}">${c ? `<i class="dot c-${c}"></i>` : ''}${esc(l)}</button>`).join('')}</div>`;
const searchBox = (key, ph) => `<label class="search">${ic('search', 15)}<input id="q_${key}" data-q="${key}" value="${esc(state.q[key] || '')}" placeholder="${ph}" autocomplete="off"></label>`;
const matchQ = (key, ...fields) => { const q = (state.q[key] || '').trim().toLowerCase(); return !q || fields.join(' ').toLowerCase().includes(q); };
const empty = (i, txt) => `<div class="empty"><div class="e-ico">${ic(i, 20)}</div>${txt}</div>`;
const kpi = (color, i, label, val, sub = '') => `<div class="kpi c-${color}"><div class="kpi-top"><span class="kpi-ico">${ic(i, 15)}</span>${label}</div><div class="kpi-val">${val}</div><div class="kpi-sub">${sub}</div></div>`;
const btnI = (i, label, attrs, cls = '') => `<button class="btn ${cls}" ${attrs}>${ic(i, 15)}<span>${label}</span></button>`;
function table(cols, rows, attrs) {
    if (!rows.length)
        return empty('inbox', 'Nada por aqui ainda.');
    return `<div class="tbl" style="--cols:${cols.map(c => c.w || '1fr').join(' ')}">
    <div class="tr th">${cols.map(c => `<div class="td ${c.cls || ''}">${c.l}</div>`).join('')}</div>
    ${rows.map(r => `<div class="tr" ${attrs(r)}>${cols.map(c => `<div class="td ${c.cls || ''}" data-l="${c.l}">${c.f(r)}</div>`).join('')}</div>`).join('')}
  </div>`;
}
function board(type, cols, key, items, card, sumKey) {
    return `<div class="board">${cols.map(c => {
        const its = items.filter(i => i[key] === c.id).sort((x, y) => (x.ord ?? 1e9) - (y.ord ?? 1e9));
        return `<div class="col c-${c.color}" data-drop="${type}" data-col="${c.id}">
      <div class="col-head"><i class="dot"></i><span class="col-name">${c.name}</span><span class="faint">${its.length}</span>${sumKey ? `<span class="col-sum">${brl(sum(its, sumKey))}</span>` : ''}</div>
      <div class="col-body">${its.map(i => `<div class="card" data-drag="${type}" data-act="edit" data-type="${type}" data-id="${i.id}">${card(i)}</div>`).join('')}
      <button class="col-add" data-act="new" data-type="${type}" data-k="${key}" data-v="${c.id}">${ic('plus', 14)} Novo</button></div>
    </div>`;
    }).join('')}</div>`;
}
const taskRow = t => {
    const late = !t.done && t.due && t.due < today();
    return `<div class="task ${t.done ? 'done' : ''}" data-act="edit" data-type="tasks" data-id="${t.id}">
    <button class="check ${t.done ? 'on' : ''}" data-act="toggle" data-id="${t.id}" aria-label="Concluir"></button>
    <div class="task-main"><div class="task-title">${esc(t.title)}</div>
      <div class="task-meta">${t.due ? `<span class="${late ? 'late' : ''}">${ic('calendar', 12)}${t.due === today() ? 'Hoje' : fmtDate(t.due)}${late ? ' · atrasada' : ''}</span>` : ''}${t.clientId && client(t.clientId) ? `<span>${ic('user', 12)}${esc(cname(t.clientId))}</span>` : ''}</div>
    </div>${t.priority ? tag(t.priority, PRIORITY[t.priority]) : ''}</div>`;
};
const leadRow = c => {
    const sc = score(c), [hl, hc] = heat(sc), st = pst(c.pstage), nx = NEXT[c.pstage];
    const title = c.company || c.name, sub = c.company && c.name !== c.company ? c.name : (c.segment || '');
    return `<div class="lead ${c.unseen ? 'unseen' : ''} ${fresh.has(c.id) ? 'fresh' : ''} ${state.sel.has(c.id) ? 'selected' : ''}" data-act="client" data-id="${c.id}">
    <div class="l-main"><button class="check l-sel ${state.sel.has(c.id) ? 'on' : ''}" data-act="lead-sel" data-id="${c.id}" aria-label="Selecionar"></button><span class="l-av">${avatar(title)}${c.unseen ? '<i class="l-dot" title="Novo"></i>' : ''}</span><div class="l-id"><div class="l-name"><span>${esc(title)}</span></div>
      <div class="l-sub">${esc(sub)}${sub && c.city ? ' · ' : ''}${esc(c.city || '')}</div></div></div>
    <div class="l-seg">${c.segment ? tag(c.segment, hashColor(c.segment)) : '<span class="faint">—</span>'}</div>
    <div class="l-sig">${c.website ? `<span class="sig">${ic('globe', 12)}Tem site</span>` : `<span class="sig hot">${ic('globe', 12)}Sem site</span>`}${c.rating ? `<span class="sig">${ic('star', 12)}${Number(c.rating).toFixed(1)}${c.reviews ? `<i>(${c.reviews})</i>` : ''}</span>` : ''}</div>
    <div class="l-score"><span class="score c-${hc}" title="${hl}"><b>${sc}</b><span class="sc-bar"><i style="width:${sc}%"></i></span></span></div>
    <div class="l-stage">${tag(st.one, st.color)}<span class="l-time-m faint">${ago(arrived(c))}</span></div>
    <div class="l-time faint">${ago(arrived(c))}</div>
    <div class="l-act">${nx ? (nx[0] === 'wa'
        ? `<button class="btn sm wa" data-act="approach" data-id="${c.id}">Abordar</button>`
        : `<button class="btn sm" data-act="pstage" data-id="${c.id}" data-v="${nx[0]}">${ic('arrowRight', 14)}${nx[1]}</button>`) : ''}
      ${!['descartado', 'convertido'].includes(c.pstage) ? `<button class="icon-btn" data-act="pstage" data-id="${c.id}" data-v="descartado" title="Descartar" aria-label="Descartar">${ic('x', 15)}</button>` : ''}</div>
  </div>`;
};
/* ---------------- views ---------------- */
const VIEWS = {
    dashboard() {
        const open = db.deals.filter(d => !['ganho', 'perdido'].includes(d.stage));
        const won = db.deals.filter(d => d.stage === 'ganho');
        const lost = db.deals.filter(d => d.stage === 'perdido');
        const conv = won.length + lost.length ? Math.round(won.length / (won.length + lost.length) * 100) : 0;
        const weighted = sum(open, d => d.value * (d.prob || 0) / 100);
        const mrr = sum(db.proposals.filter(p => p.status === 'Aceita'), p => proposalTotal(p).monthly);
        const month = today().slice(0, 7);
        const wonMonth = sum(won.filter(d => (d.wonAt || '').startsWith(month)), 'value');
        const h = new Date().getHours();
        const hello = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
        const todo = db.tasks.filter(t => !t.done && t.due && t.due <= addDays(3)).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 6);
        const todayCount = db.tasks.filter(t => !t.done && t.due && t.due <= today()).length;
        const funnel = STAGES.filter(s => s.id !== 'perdido').map(s => { const ds = db.deals.filter(d => d.stage === s.id); return { s, n: ds.length, v: sum(ds, 'value') }; });
        const maxV = Math.max(1, ...funnel.map(f => f.v));
        const projs = db.projects.filter(p => p.status !== 'Entregue').sort((a, b) => (a.deadline || '9').localeCompare(b.deadline || '9')).slice(0, 4);
        const dateStr = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
        return `<div class="page">
      ${pageHead(`${hello}${firstName() ? ', ' + esc(firstName()) : ''}`, `${dateStr[0].toUpperCase() + dateStr.slice(1)} · ${todayCount ? `${todayCount} tarefa${todayCount > 1 ? 's' : ''} para hoje` : 'agenda livre hoje'}`, btnI('pipeline', 'Novo lead', 'data-act="new" data-type="deals"') + btnI('file', 'Nova proposta', 'data-act="proposal-new"', 'primary'))}
      ${typeof insights === 'function' ? insights() : ''}
      <div class="kpis">
        ${kpi('blue', 'briefcase', 'Pipeline aberto', brl(sum(open, 'value')), `${open.length} negócios · ${brl(weighted)} ponderado`)}
        ${kpi('green', 'dollar', 'Fechado no mês', brl(wonMonth), `${brl(sum(won, 'value'))} no total`)}
        ${kpi('purple', 'repeat', 'Recorrência (MRR)', brl(mrr), `${brl(mrr * 12)} por ano`)}
        ${kpi('orange', 'trend', 'Conversão', conv + '%', `${won.length} ganhos · ${lost.length} perdidos`)}
      </div>
      ${typeof dashCharts === 'function' ? dashCharts() : ''}
      <div class="grid-2">
        <section class="block">
          <div class="block-h"><h3>Funil de vendas</h3><button class="link" data-act="nav" data-view="pipeline">Abrir ${ic('arrowRight', 13)}</button></div>
          ${funnel.map(f => `<div class="fun-row c-${f.s.color}"><div class="fun-name"><i class="dot"></i>${f.s.name}</div>
            <div class="fun-bar"><i style="width:${Math.max(8, f.v / maxV * 100)}%">${f.n}</i></div><div class="fun-val">${brl(f.v)}</div></div>`).join('')}
        </section>
        <section class="block">
          <div class="block-h"><h3>Para fazer</h3><button class="link" data-act="nav" data-view="tasks">Ver todas ${ic('arrowRight', 13)}</button></div>
          ${todo.length ? todo.map(taskRow).join('') : empty('checkCircle', 'Nada urgente nos próximos dias.')}
        </section>
        <section class="block">
          <div class="block-h"><h3>Projetos em andamento</h3><button class="link" data-act="nav" data-view="projects">Ver ${ic('arrowRight', 13)}</button></div>
          ${projs.length ? projs.map(p => {
            const s = pstatus(p.status);
            return `<div class="mini-proj c-${s.color}" data-act="edit" data-type="projects" data-id="${p.id}">
            <div class="row"><span><b>${esc(p.name)}</b> <span class="faint">· ${esc(cname(p.clientId))}</span></span>${tag(s.name, s.color)}</div>
            <div class="bar"><i style="width:${p.progress || 0}%"></i></div>
            <div class="row faint" style="margin:6px 0 0"><span>${p.progress || 0}%</span><span>Entrega ${fmtDate(p.deadline)}</span></div></div>`;
        }).join('') : empty('layers', 'Nenhum projeto ativo.')}
        </section>
        <section class="block">
          <div class="block-h"><h3>Atividade recente</h3></div>
          ${db.activities.slice(0, 7).map(a => `<div class="act"><span class="ai">${ic(ICONS[a.icon] ? a.icon : 'activity', 13)}</span><span>${esc(a.text)}</span><time>${ago(a.at)}</time></div>`).join('') || empty('activity', 'Sem atividade.')}
        </section>
        ${DASH.map(fn => fn()).join('')}
      </div></div>`;
    },
    pipeline() {
        const deals = db.deals.filter(d => matchQ('pipe', d.title, cname(d.clientId)));
        const open = deals.filter(d => !['ganho', 'perdido'].includes(d.stage));
        const mode = state.f.pipe;
        const card = d => {
            const s = service(d.serviceId);
            return `<div class="card-title">${esc(d.title)}</div><div class="card-sub">${esc(cname(d.clientId) || 'Sem cliente')}</div>
        <div class="card-meta">${s ? tag(s.category, CATEGORY[s.category]) : ''}<span class="card-val">${brl(d.value)}</span></div>
        ${d.close && !['ganho', 'perdido'].includes(d.stage) ? `<div class="card-foot"><span>${ic('calendar', 12)}${fmtDate(d.close)}</span><span>${d.prob || 0}%</span></div>` : ''}`;
        };
        const body = mode === 'board'
            ? board('deals', STAGES, 'stage', deals, card, 'value')
            : table([
                { l: 'Negócio', w: '2fr', f: d => `<b>${esc(d.title)}</b>` },
                { l: 'Cliente', w: '1.4fr', f: d => esc(cname(d.clientId) || '—') },
                { l: 'Etapa', w: '1.2fr', f: d => tag(stage(d.stage).name, stage(d.stage).color) },
                { l: 'Valor', w: '110px', cls: 'num', f: d => brl(d.value) },
                { l: 'Prob.', w: '70px', cls: 'num hm', f: d => (d.prob || 0) + '%' },
                { l: 'Previsão', w: '100px', f: d => fmtDate(d.close) },
            ], deals.sort((a, b) => STAGES.indexOf(stage(a.stage)) - STAGES.indexOf(stage(b.stage))), d => `data-act="edit" data-type="deals" data-id="${d.id}"`);
        return `<div class="page ${mode === 'board' ? 'full' : ''}">
      ${pageHead('Pipeline', `${open.length} negócios abertos · ${brl(sum(open, 'value'))} em jogo`, btnI('plus', 'Novo negócio', 'data-act="new" data-type="deals"', 'primary'))}
      <div class="toolbar"><div class="seg"><button class="${mode === 'board' ? 'on' : ''}" data-act="filter" data-f="pipe" data-v="board">${ic('columns', 14)}Quadro</button><button class="${mode === 'list' ? 'on' : ''}" data-act="filter" data-f="pipe" data-v="list">${ic('list', 14)}Lista</button></div>
      ${searchBox('pipe', 'Buscar negócio ou cliente')}</div>
      ${body}</div>`;
    },
    clients() {
        const all = db.clients, F = state.f, f = F.prosp || 'novo';
        const cnt = id => all.filter(c => c.pstage === id).length;
        const t0 = new Date();
        t0.setHours(0, 0, 0, 0);
        const todayN = all.filter(c => arrived(c) >= t0.getTime()).length;
        const touched = all.filter(c => ['contatado', 'respondeu', 'reuniao', 'convertido'].includes(c.pstage)).length;
        const replied = all.filter(c => ['respondeu', 'reuniao', 'convertido'].includes(c.pstage)).length;
        const rate = touched ? Math.round(replied / touched * 100) : 0;
        const unseen = all.filter(c => c.unseen).length;
        const segs = [...new Set(all.map(c => c.segment).filter(Boolean))].sort((x, y) => x.localeCompare(y));
        let rows = all.filter(c => (f === 'todos' || c.pstage === f) && (!F.seg || c.segment === F.seg) && (!F.nosite || !c.website) && (!F.hot || score(c) >= 70)
            && matchQ('clients', c.name, c.company, c.email, c.phone, c.city, c.segment));
        rows.sort(F.sort === 'score' ? (x, y) => score(y) - score(x) : (x, y) => arrived(y) - arrived(x));
        const total = rows.length;
        state.visibleIds = rows.map(c => c.id);
        [...state.sel].forEach(id => { if (!client(id))
            state.sel.delete(id); });
        const nSel = state.sel.size, allOn = total > 0 && rows.every(c => state.sel.has(c.id));
        rows = rows.slice(0, state.limit || 60);
        const api = apiCfg(), live = !!apiUrl(api), isApify = api.provider === 'apify';
        const last = all.length ? Math.max(...all.map(arrived)) : 0;
        const liveSub = state.apifyRun ? `Buscando “${esc(state.apifyRun.label)}” na Apify… iniciada ${ago(state.apifyRun.at)}`
            : live ? `Verificando a cada ${api.interval || 60}s · último contato ${last ? ago(last) : '—'}${state.api && state.api.note ? ' · ' + state.api.note : ''}${state.api && !state.api.ok ? ` · <span class="late">falha: ${esc(state.api.err)}</span>` : ''}`
                : 'Conecte a Apify (Google Maps) para receber contatos automaticamente';
        const tabs = [...PSTAGES, { id: 'todos', name: 'Todos', color: 'gray' }];
        return `<div class="page wide">
      ${pageHead('Prosp.Ativa', 'Contatos chegando do seu scraper — aborde, qualifique e converta.', btnI('plus', 'Novo contato', 'data-act="new" data-type="clients"', 'primary'))}
      <div class="live ${live ? 'on' : ''}"><span class="pulse"></span>
        <div class="live-txt"><b>${live ? (isApify ? 'Conectado à Apify' : 'Conectado à API') : 'Fonte de contatos não conectada'}</b><span>${liveSub}</span></div>
        <div class="live-act">${isApify && live ? btnI('search', state.apifyRun ? 'Buscando…' : 'Buscar leads', 'data-act="apify-run"' + (state.apifyRun ? ' disabled' : ''), 'sm primary') : ''}${live ? btnI('rotate', 'Sincronizar', 'data-act="api-sync"', 'sm') : ''}${btnI('plug', live ? 'Configurar' : 'Conectar Apify', 'data-act="api"', 'sm' + (live ? '' : ' primary'))}</div>
      </div>
      <div class="kpis k5">
        ${kpi('blue', 'radar', 'Chegaram hoje', todayN, `${all.length} contatos na base`)}
        ${kpi('purple', 'inbox', 'Na fila', cnt('novo'), unseen ? `${unseen} ainda não vistos` : 'tudo visto')}
        ${kpi('orange', 'send', 'Abordados', touched, `${cnt('contatado')} aguardando resposta`)}
        ${kpi('yellow', 'chat', 'Taxa de resposta', rate + '%', `${replied} responderam`)}
        ${kpi('green', 'award', 'Convertidos', cnt('convertido'), 'viraram clientes')}
      </div>
      <div class="ptabs">${tabs.map(t => `<button class="ptab c-${t.color} ${f === t.id ? 'on' : ''}" data-act="filter" data-f="prosp" data-v="${t.id}"><i class="dot"></i>${t.name}<span class="cnt">${t.id === 'todos' ? all.length : cnt(t.id)}</span></button>`).join('')}</div>
      <div class="pfilters">
        ${searchBox('clients', 'Buscar nome, telefone, cidade')}
        <select data-fsel="seg" aria-label="Segmento"><option value="">Todos os segmentos</option>${segs.map(x => `<option ${F.seg === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>
        <button class="chip ${F.nosite ? 'on' : ''}" data-act="ftoggle" data-f="nosite">${ic('globe', 13)}Sem site</button>
        <button class="chip ${F.hot ? 'on' : ''}" data-act="ftoggle" data-f="hot">${ic('flame', 13)}Quentes</button>
        <span class="sp"></span>
        ${unseen ? `<button class="link" data-act="seen-all">${ic('check', 13)}Marcar todos como vistos</button>` : ''}
        <div class="seg"><button class="${F.sort !== 'score' ? 'on' : ''}" data-act="filter" data-f="sort" data-v="recent">Recentes</button><button class="${F.sort === 'score' ? 'on' : ''}" data-act="filter" data-f="sort" data-v="score">Maior score</button></div>
      </div>
      ${rows.length ? `${nSel ? `<div class="bulk-bar"><span class="bulk-n"><b>${nSel}</b> selecionado${nSel > 1 ? 's' : ''}</span>${!allOn ? `<button class="link" data-act="lead-sel-all">Selecionar todos (${total})</button>` : ''}<span class="sp"></span>${btnI('check', 'Marcar vistos', 'data-act="bulk" data-op="seen"', 'sm ghost')}${btnI('x', 'Descartar', 'data-act="bulk" data-op="discard"', 'sm ghost')}${btnI('trash', 'Apagar', 'data-act="bulk" data-op="del"', 'sm del')}<button class="icon-btn" data-act="bulk" data-op="clear" title="Limpar seleção" aria-label="Limpar seleção">${ic('x', 16)}</button></div>` : ''}<div class="leads ${nSel ? 'selecting' : ''}"><div class="lead-h"><span class="lh-first"><button class="check l-sel ${allOn ? 'on' : nSel ? 'some' : ''}" data-act="lead-sel-all" aria-label="Selecionar todos"></button>Contato</span><span>Segmento</span><span>Sinais</span><span>Score</span><span>Etapa</span><span>Chegou</span><span></span></div>${rows.map(leadRow).join('')}</div>
        ${total > rows.length ? `<div class="more"><button class="btn" data-act="more">Carregar mais (${total - rows.length})</button></div>` : ''}`
            : empty('radar', f === 'novo' ? 'Fila zerada. Novos contatos aparecem aqui assim que chegarem.' : 'Nenhum contato nesta visão.')}
    </div>`;
    },
    proposals() {
        const f = state.f.proposals;
        const tot = p => proposalTotal(p).total;
        const sent = db.proposals.filter(p => p.status === 'Enviada');
        const acc = db.proposals.filter(p => p.status === 'Aceita');
        const decided = db.proposals.filter(p => ['Aceita', 'Recusada'].includes(p.status));
        const rate = decided.length ? Math.round(acc.length / decided.length * 100) : 0;
        const rows = db.proposals.filter(p => (f === 'Todas' || p.status === f) && matchQ('props', p.title, cname(p.clientId), pnum(p)))
            .sort((a, b) => b.number - a.number);
        return `<div class="page">
      ${pageHead('Propostas', 'Monte, envie e acompanhe orçamentos de sites e software.', btnI('plus', 'Nova proposta', 'data-act="proposal-new"', 'primary'))}
      <div class="kpis k3">
        ${kpi('blue', 'send', 'Aguardando resposta', brl(sum(sent, tot)), `${sent.length} enviada(s)`)}
        ${kpi('green', 'checkCircle', 'Aceitas', brl(sum(acc, tot)), `+ ${brl(sum(acc, p => proposalTotal(p).monthly))}/mês recorrente`)}
        ${kpi('purple', 'percent', 'Taxa de aceite', rate + '%', `${decided.length} decididas`)}
      </div>
      <div class="toolbar">${chips('proposals', [['Todas', 'Todas'], ...Object.entries(PROPOSAL_STATUS).map(([k, c]) => [k, k, c])])}${searchBox('props', 'Buscar proposta')}</div>
      ${table([
            { l: 'Proposta', w: '2fr', f: p => `<b>${esc(p.title || 'Sem título')}</b> <span class="faint">${pnum(p)}</span>` },
            { l: 'Cliente', w: '1.4fr', f: p => esc(cname(p.clientId) || '—') },
            { l: 'Status', w: '100px', f: p => tag(p.status, PROPOSAL_STATUS[p.status]) },
            { l: 'Total', w: '110px', cls: 'num', f: p => brl(tot(p)) },
            { l: 'Mensal', w: '100px', cls: 'num', f: p => { const m = proposalTotal(p).monthly; return m ? brl(m) : '—'; } },
            { l: 'Validade', w: '90px', cls: 'hm', f: p => fmtDate(p.validUntil) },
            { l: '', w: '76px', f: p => `<button class="btn sm" data-act="doc" data-id="${p.id}">${ic('eye', 14)}Ver</button>` },
        ], rows, p => `data-act="proposal" data-id="${p.id}"`)}
    </div>`;
    },
    projects() {
        const items = db.projects.filter(p => matchQ('proj', p.name, cname(p.clientId), p.type));
        const active = db.projects.filter(p => p.status !== 'Entregue');
        const card = p => {
            const s = pstatus(p.status);
            const late = p.status !== 'Entregue' && p.deadline && p.deadline < today();
            return `<div class="card-title">${esc(p.name)}</div><div class="card-sub">${esc(cname(p.clientId) || '—')} · ${esc(p.type || '')}</div>
        <div class="bar c-${s.color}"><i style="width:${p.progress || 0}%"></i></div>
        <div class="card-foot"><span>${p.progress || 0}%</span><span class="${late ? 'late' : ''}">${ic('calendar', 12)}${fmtDate(p.deadline)}</span><span class="card-val">${brl(p.value)}</span></div>`;
        };
        return `<div class="page full">
      ${pageHead('Projetos', `${active.length} em andamento · ${brl(sum(active, 'value'))} em produção`, btnI('plus', 'Novo projeto', 'data-act="new" data-type="projects"', 'primary'))}
      <div class="toolbar"><span class="faint hint">Arraste os cards entre as colunas para mudar o status</span>${searchBox('proj', 'Buscar projeto')}</div>
      ${board('projects', PROJECT_STATUS, 'status', items, card, 'value')}</div>`;
    },
    tasks() {
        const ts = db.tasks.filter(t => matchQ('tasks', t.title, cname(t.clientId)));
        const t0 = today();
        const groups = [
            ['Atrasadas', 'red', ts.filter(t => !t.done && t.due && t.due < t0)],
            ['Hoje', 'blue', ts.filter(t => !t.done && t.due === t0)],
            ['Próximas', 'purple', ts.filter(t => !t.done && t.due > t0).sort((a, b) => a.due.localeCompare(b.due))],
            ['Sem data', 'gray', ts.filter(t => !t.done && !t.due)],
            ['Concluídas', 'green', ts.filter(t => t.done).slice(0, 15)],
        ];
        const pending = db.tasks.filter(t => !t.done).length;
        return `<div class="page">
      ${pageHead('Tarefas', `${pending} pendente${pending !== 1 ? 's' : ''}`)}
      <form class="quick-add" data-form="quicktask"><input name="title" id="qtTitle" placeholder="Nova tarefa — pressione Enter para adicionar" autocomplete="off" required><input type="date" name="due" value="${t0}"><button class="btn primary">Adicionar</button></form>
      <div class="toolbar" style="border:0;padding-top:0">${searchBox('tasks', 'Filtrar tarefas')}</div>
      ${groups.filter(g => g[2].length).map(([l, c, list]) => `<div class="t-group"><h4><i class="dot c-${c}"></i>${l} <span class="faint">${list.length}</span></h4>${list.map(taskRow).join('')}</div>`).join('') || empty('checkCircle', 'Tudo feito.')}
    </div>`;
    },
    services() {
        return `<div class="page">
      ${pageHead('Serviços', 'Seu catálogo — usado para montar propostas em segundos.', btnI('plus', 'Novo serviço', 'data-act="new" data-type="services"', 'primary'))}
      ${Object.entries(CATEGORY).map(([cat, color]) => {
            const list = db.services.filter(s => s.category === cat);
            if (!list.length)
                return '';
            return `<div class="svc-cat c-${color}"><i class="dot"></i>${cat}<span class="faint">${list.length}</span></div>
          <div class="svc-grid">${list.map(s => `<div class="svc c-${color}" data-act="edit" data-type="services" data-id="${s.id}">
            <h4>${esc(s.name)}</h4><p>${esc(s.desc || '')}</p>
            <div class="price">${brl(s.price)}<small>${isRec(s) ? ' /mês' : ' a partir de'}</small></div></div>`).join('')}</div>`;
        }).join('')}
    </div>`;
    },
    settings() {
        const dark = document.documentElement.dataset.theme === 'dark';
        return `<div class="page narrow">
      ${pageHead('Ajustes')}
      <div class="set-row"><div><h4>Seu nome</h4><p>Usado na saudação do Início.</p></div><input id="setUser" data-setting="userName" value="${esc(db.settings.userName || '')}" placeholder="Como você quer ser chamado?"></div>
      <div class="set-row"><div><h4>Nome da empresa</h4><p>Aparece no menu e nas propostas.</p></div><input id="setCompany" data-setting="company" value="${esc(db.settings.company)}"></div>
      <div class="set-row"><div><h4>Modo escuro</h4><p>Alterna entre o tema claro e escuro.</p></div><button class="switch ${dark ? 'on' : ''}" data-act="theme" aria-label="Modo escuro"></button></div>
      <div class="set-row"><div><h4>Exportar dados</h4><p>Baixa um backup .json com tudo do CRM.</p></div>${btnI('download', 'Exportar', 'data-act="export"')}</div>
      <div class="set-row"><div><h4>Importar dados</h4><p>Restaura um backup .json (substitui os dados atuais).</p></div>${btnI('upload', 'Importar', 'data-act="import"')}</div>
      <div class="set-row"><div><h4>Começar do zero</h4><p>Apaga contatos, negócios, propostas, projetos, tarefas, agenda e financeiro (mantém catálogo e docs).</p></div>${btnI('trash', 'Apagar tudo', 'data-act="wipe"', 'danger')}</div>
      <p class="faint" style="margin-top:24px;font-size:13px">Os dados ficam salvos neste navegador. Exporte backups com frequência.</p>
    </div>`;
    },
};
/* ---------------- modais ---------------- */
function modal(html, cls = '') {
    const prev = $('#modalRoot .modal'), same = prev && prev.className === `modal ${cls}`, top = same ? prev.scrollTop : 0;
    $('#modalRoot').innerHTML = `<div class="overlay ov-${cls || 'default'}"><div class="modal ${cls}" role="dialog" aria-modal="true">${html}</div></div>`;
    document.body.style.overflow = 'hidden';
    if (same) {
        const m = $('#modalRoot .modal');
        m.classList.add('noanim');
        m.parentElement.classList.add('noanim');
        m.scrollTop = top;
    }
}
function closeModal(full = true) {
    $('#modalRoot').innerHTML = '';
    document.body.style.overflow = '';
    draft = null;
    if (full)
        state.peek = null;
}
function backOrClose() {
    if (state.peek && !$('.modal.peek') && client(state.peek))
        openClient(state.peek);
    else
        closeModal();
}
const closeBtn = `<button type="button" class="icon-btn" data-act="close" aria-label="Fechar">${ic('x', 17)}</button>`;
const modalHead = (i, title) => `<div class="modal-head"><span class="mh-ico">${ic(i, 16)}</span><div class="modal-title">${title}</div>${closeBtn}</div>`;
function optionList(opts, val) {
    return opts.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}" ${String(v) === String(val ?? '') ? 'selected' : ''}>${esc(l)}</option>`; }).join('');
}
let field = function field(f, v) {
    let input;
    if (['select', 'client', 'service'].includes(f.t)) {
        const opts = f.t === 'client' ? [['', '— Nenhum —'], ...db.clients.map(c => [c.id, c.name + (c.company ? ' · ' + c.company : '')])]
            : f.t === 'service' ? [['', '— Nenhum —'], ...db.services.map(s => [s.id, s.name])] : f.o;
        input = `<select name="${f.k}">${optionList(opts, v)}</select>`;
    }
    else if (f.t === 'textarea') {
        input = `<textarea name="${f.k}" rows="3">${esc(v)}</textarea>`;
    }
    else {
        input = `<input name="${f.k}" type="${f.t || 'text'}" value="${esc(v)}" ${f.req ? 'required' : ''} ${f.t === 'number' ? 'step="any" inputmode="decimal"' : ''}>`;
    }
    return `<label class="field ${f.full || f.t === 'textarea' ? 'full' : ''}"><span>${f.l}</span>${input}</label>`;
};
let openForm = function openForm(type, id, defaults = {}) {
    const sc = SCHEMAS[type];
    const item = id ? db[type].find(x => x.id === id) : { ...(sc.defaults ? sc.defaults() : {}), ...defaults };
    if (!item)
        return;
    const extra = type === 'deals' && id ? btnI('file', 'Gerar proposta', `type="button" data-act="proposal-new" data-deal="${id}"`) : '';
    modal(`<form data-form="${type}" data-id="${id || ''}">
    ${modalHead(sc.icon, `${id ? 'Editar' : 'Novo'} ${sc.title.toLowerCase()}`)}
    <div class="form-grid">${sc.fields.map(f => field(f, item[f.k])).join('')}</div>
    <div class="modal-foot">${id ? btnI('trash', 'Excluir', `type="button" data-act="del" data-type="${type}" data-id="${id}"`, 'danger') : ''}${extra}
      <span class="sp"></span><button type="button" class="btn" data-act="close">Cancelar</button><button class="btn primary">Salvar</button></div>
  </form>`);
    if (!id && matchMedia('(min-width: 861px)').matches)
        setTimeout(() => $('.modal input')?.focus(), 30);
};
let saveForm = function saveForm(form) {
    const type = form.dataset.form, id = form.dataset.id, sc = SCHEMAS[type];
    const data = {};
    sc.fields.forEach(f => { let v = form.elements[f.k].value; if (f.t === 'number')
        v = v === '' ? 0 : Number(v); data[f.k] = typeof v === 'string' ? v.trim() : v; });
    if (type === 'projects')
        data.progress = Math.max(0, Math.min(100, data.progress || 0));
    if (id) {
        const item = db[type].find(x => x.id === id);
        if (type === 'deals' && data.stage !== item.stage) {
            const st = data.stage;
            delete data.stage;
            Object.assign(item, data);
            setDealStage(item, st);
        }
        else
            Object.assign(item, data);
        if (type === 'projects' && item.status === 'Entregue')
            item.progress = 100;
    }
    else {
        const item = { id: uid(), createdAt: today(), ...data };
        if (type === 'tasks')
            item.done = false;
        if (type === 'clients')
            item.at = Date.now();
        if (type === 'deals' && item.stage === 'ganho')
            item.wonAt = today();
        db[type].push(item);
        const labels = { clients: 'Novo cliente: ' + item.name, deals: 'Novo negócio: ' + item.title, projects: 'Novo projeto: ' + item.name, tasks: 'Nova tarefa: ' + item.title, services: 'Novo serviço: ' + item.name };
        log(sc.icon, labels[type] || `${sc.title}: ${item.title || item.desc || item.name || ''}`);
    }
    save();
    toast(`${sc.title} salvo`);
    afterChange();
};
function afterChange() {
    render();
    if (state.peek && client(state.peek))
        openClient(state.peek);
    else
        closeModal();
}
function setDealStage(d, st) {
    if (!d || d.stage === st)
        return;
    d.stage = st;
    if (st === 'ganho') {
        d.wonAt = today();
        d.prob = 100;
        log('award', 'Negócio ganho: ' + d.title);
        toast(`Negócio fechado · ${brl(d.value)}`);
        const c = client(d.clientId);
        if (c && c.status === 'Lead')
            c.status = 'Ativo';
    }
    else if (st === 'perdido') {
        d.prob = 0;
        log('xCircle', 'Negócio perdido: ' + d.title);
    }
    else
        log('arrowRight', `${d.title} → ${stage(st).name}`);
}
function delItem(type, id) {
    const sc = SCHEMAS[type] || { title: 'Proposta' };
    const go2 = () => { if (type === 'clients' && client(id))
        db.ignoredKeys = [...(db.ignoredKeys || []), dedupeKey(client(id))].slice(-5000); db[type] = db[type].filter(x => x.id !== id); if (type === 'clients' && state.peek === id)
        state.peek = null; };
    if (typeof undoable === 'function')
        undoable(`${sc.title} excluído`, go2);
    else {
        if (!confirm(`Excluir este(a) ${sc.title.toLowerCase()}?`))
            return;
        go2();
        save();
        toast('Excluído');
    }
    afterChange();
}
function toggleTask(id) {
    const t = db.tasks.find(x => x.id === id);
    if (!t)
        return;
    t.done = !t.done;
    t.doneAt = t.done ? Date.now() : null;
    if (t.done) {
        log('check', 'Tarefa concluída: ' + t.title);
        toast('Tarefa concluída');
    }
    save();
    render();
    if ($('.modal.peek'))
        openClient(state.peek);
}
/* ---------- quick add ---------- */
function openQuick() {
    const opts = [
        ['deals', 'pipeline', 'Negócio', 'Novo lead no pipeline', 'blue'],
        ['clients', 'radar', 'Contato', 'Lead para prospecção', 'green'],
        ['proposals', 'file', 'Proposta', 'Orçamento para cliente', 'purple'],
        ['projects', 'layers', 'Projeto', 'Site ou software', 'orange'],
        ['tasks', 'tasks', 'Tarefa', 'Lembrete ou follow-up', 'red'],
        ['events', 'calendar', 'Compromisso', 'Reunião, ligação, entrega', 'yellow'],
        ['finance', 'dollar', 'Lançamento', 'Receita ou despesa', 'brown'],
        ['docs', 'book', 'Página', 'Doc estilo Notion', 'gray'],
    ];
    modal(`${modalHead('plus', 'Criar novo')}<div class="quick-grid">${opts.map(([t, i, l, s, c]) => `<button class="c-${c}" data-act="${t === 'proposals' ? 'proposal-new' : t === 'docs' ? 'doc-new' : 'new'}" data-type="${t}"><span class="qi">${ic(i, 17)}</span><span><b>${l}</b><small>${s}</small></span></button>`).join('')}</div>`, 'small');
}
/* ---------- client peek ---------- */
let openClient = function openClient(id) {
    const c = client(id);
    if (!c)
        return;
    state.peek = id;
    if (c.unseen) {
        c.unseen = false;
        save();
        render();
    }
    const deals = db.deals.filter(d => d.clientId === id);
    const props = db.proposals.filter(p => p.clientId === id);
    const projs = db.projects.filter(p => p.clientId === id);
    const tasks = db.tasks.filter(t => t.clientId === id && !t.done);
    const won = revenue(id);
    const mrr = sum(props.filter(p => p.status === 'Aceita'), p => proposalTotal(p).monthly);
    const wa = waLink(c.phone);
    const prop = (i, l, v) => `<div class="prop"><span>${ic(i, 15)}${l}</span><span>${v || '<span class="faint">Vazio</span>'}</span></div>`;
    const sec = (title, list, row, addAttrs) => `<div class="peek-sec"><h3>${title} <span class="faint">${list.length}</span><button class="link" style="margin-left:auto" ${addAttrs}>${ic('plus', 13)} Adicionar</button></h3>${list.map(row).join('') || '<div class="faint" style="font-size:13px;padding:4px 6px">Nenhum ainda.</div>'}</div>`;
    modal(`<div class="modal-head"><span class="faint crumb-sm">Prosp.Ativa / ${esc(c.company || c.name)}</span>
      ${btnI('edit', 'Editar', `data-act="edit" data-type="clients" data-id="${id}"`, 'sm')}${closeBtn}</div>
    <div class="peek-body">
      ${avatar(c.company || c.name, 'lg')}
      <h1>${esc(c.company || c.name)}</h1><div class="muted">${esc(c.company && c.name !== c.company ? c.name : (c.segment || ''))}</div>
      <div class="stepper">${PSTAGES.map(p => `<button class="step c-${p.color} ${c.pstage === p.id ? 'on' : ''}" data-act="pstage" data-id="${id}" data-v="${p.id}">${p.one}</button>`).join('')}</div>
      <div class="props">
        ${prop('status', 'Status', tag(c.status || 'Lead', CLIENT_STATUS[c.status] || 'gray'))}
        ${prop('mail', 'E-mail', c.email ? `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>` : '')}
        ${prop('chat', 'WhatsApp', c.phone ? (wa ? `<a href="${wa}" target="_blank" rel="noopener">${esc(c.phone)}</a>` : esc(c.phone)) : '')}
        ${prop('pin', 'Cidade', esc(c.city))}
        ${prop('globe', 'Site', c.website ? `<a href="${esc(/^https?:/i.test(c.website) ? c.website : 'https://' + c.website)}" target="_blank" rel="noopener">${esc(c.website)}</a>` : '<span class="sig hot">Sem site — oportunidade</span>')}
        ${prop('at', 'Instagram', esc(c.instagram))}
        ${prop('star', 'Google', c.rating ? `${Number(c.rating).toFixed(1)} <span class="faint">· ${c.reviews || 0} avaliações</span>` : '')}
        ${prop('flame', 'Score', `<span class="score c-${heat(score(c))[1]}" style="max-width:220px"><b>${score(c)}</b><span class="sc-bar"><i style="width:${score(c)}%"></i></span>${tag(heat(score(c))[0], heat(score(c))[1])}</span>`)}
        ${prop('tag', 'Segmento', c.segment ? tag(c.segment, hashColor(c.segment)) : '')}
        ${prop('compass', 'Origem', esc(c.source))}
        ${prop('dollar', 'Faturado', `<b>${brl(won)}</b>${mrr ? ` <span class="faint">+ ${brl(mrr)}/mês</span>` : ''}`)}
        ${prop('calendar', 'Cliente desde', fmtDate(c.createdAt, true))}
      </div>
      <div class="peek-actions">
        ${wa ? `<button class="btn sm wa" data-act="approach" data-id="${id}">Abordar no WhatsApp</button>` : ''}
        ${c.email ? `<a class="btn sm" href="mailto:${esc(c.email)}">${ic('mail', 14)}E-mail</a>` : ''}
        ${btnI('pipeline', 'Negócio', `data-act="new" data-type="deals" data-client="${id}"`, 'sm')}
        ${btnI('file', 'Proposta', `data-act="proposal-new" data-client="${id}"`, 'sm')}
        ${btnI('tasks', 'Tarefa', `data-act="new" data-type="tasks" data-client="${id}"`, 'sm')}
      </div>
      ${c.notes ? `<div class="peek-sec"><h3>Notas</h3><div class="notes">${esc(c.notes)}</div></div>` : ''}
      ${PEEK.map(fn => fn(c)).join('')}
      ${sec('Negócios', deals, d => `<div class="peek-row" data-act="edit" data-type="deals" data-id="${d.id}"><span class="grow">${esc(d.title)}</span>${tag(stage(d.stage).name, stage(d.stage).color)}<b>${brl(d.value)}</b></div>`, `data-act="new" data-type="deals" data-client="${id}"`)}
      ${sec('Propostas', props, p => `<div class="peek-row" data-act="proposal" data-id="${p.id}"><span class="grow">${esc(p.title || 'Proposta')} <span class="faint">${pnum(p)}</span></span>${tag(p.status, PROPOSAL_STATUS[p.status])}<b>${brl(proposalTotal(p).total)}</b></div>`, `data-act="proposal-new" data-client="${id}"`)}
      ${sec('Projetos', projs, p => `<div class="peek-row" data-act="edit" data-type="projects" data-id="${p.id}"><span class="grow">${esc(p.name)}</span>${tag(pstatus(p.status).name, pstatus(p.status).color)}<span class="faint">${p.progress || 0}%</span></div>`, `data-act="new" data-type="projects" data-client="${id}"`)}
      ${sec('Tarefas abertas', tasks, taskRow, `data-act="new" data-type="tasks" data-client="${id}"`)}
    </div>`, 'peek');
};
/* ---------- proposals ---------- */
function openProposal(id, preset = {}) {
    if (id) {
        const p = db.proposals.find(x => x.id === id);
        if (!p)
            return;
        draft = JSON.parse(JSON.stringify(p));
    }
    else {
        const deal = preset.dealId ? db.deals.find(d => d.id === preset.dealId) : null;
        const s = deal && service(deal.serviceId);
        draft = {
            id: '', number: Math.max(0, ...db.proposals.map(p => p.number)) + 1,
            title: deal ? deal.title : '', clientId: preset.clientId || (deal && deal.clientId) || '', dealId: deal ? deal.id : '',
            status: 'Rascunho', discount: 0, validUntil: addDays(15), notes: 'Prazo de entrega: a combinar.\nPagamento: 50% na aprovação + 50% na entrega.',
            items: s ? [{ serviceId: s.id, name: s.name, qty: 1, price: deal.value || s.price, rec: isRec(s) }] : [{ serviceId: '', name: '', qty: 1, price: 0, rec: false }],
        };
    }
    draft._prevStatus = draft.status;
    modal(proposalEditor(), 'wide');
}
function refreshProposal() {
    const m = $('.modal');
    if (!m || !draft)
        return;
    const top = m.scrollTop;
    m.innerHTML = proposalEditor();
    m.scrollTop = top;
}
function totalsHtml(p) {
    const t = proposalTotal(p);
    return `<div><span class="muted">Subtotal (pagamento único)</span><span>${brl(t.once)}</span></div>
    ${t.disc ? `<div><span class="muted">Desconto (${p.discount}%)</span><span>− ${brl(t.disc)}</span></div>` : ''}
    <div class="big"><span>Total</span><span>${brl(t.total)}</span></div>
    ${t.monthly ? `<div class="mrr"><span>+ Recorrente</span><span>${brl(t.monthly)}/mês</span></div>` : ''}`;
}
let proposalEditor = function proposalEditor() {
    const p = draft;
    const svcOpts = sel => `<option value="">Item personalizado</option>` + Object.keys(CATEGORY).map(cat => `<optgroup label="${cat}">${db.services.filter(s => s.category === cat).map(s => `<option value="${s.id}" ${s.id === sel ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</optgroup>`).join('');
    const deals = db.deals.filter(d => !p.clientId || d.clientId === p.clientId);
    return `<form data-form="proposals">
    ${modalHead('file', `${p.id ? 'Proposta' : 'Nova proposta'} <span class="faint">${pnum(p)}</span>`)}
    <div class="form-grid">
      <label class="field full"><span>Título</span><input data-pf="title" value="${esc(p.title)}" placeholder="Ex.: Site institucional + SEO mensal"></label>
      <label class="field"><span>Cliente *</span><select data-pf="clientId">${optionList([['', 'Selecione…'], ...db.clients.map(c => [c.id, c.name + (c.company ? ' · ' + c.company : '')])], p.clientId)}</select></label>
      <label class="field"><span>Negócio vinculado</span><select data-pf="dealId">${optionList([['', '— Nenhum —'], ...deals.map(d => [d.id, d.title])], p.dealId)}</select></label>
      <label class="field"><span>Status</span><select data-pf="status">${optionList(Object.keys(PROPOSAL_STATUS), p.status)}</select></label>
      <label class="field"><span>Válida até</span><input type="date" data-pf="validUntil" value="${esc(p.validUntil)}"></label>
    </div>
    <div class="items-head">Itens da proposta</div>
    <div class="items">${p.items.map((it, i) => `<div class="item-row">
      <select data-pi="${i}" data-pk="serviceId" aria-label="Serviço">${svcOpts(it.serviceId)}</select>
      <input data-pi="${i}" data-pk="name" value="${esc(it.name)}" placeholder="Descrição do item" aria-label="Descrição">
      <input data-pi="${i}" data-pk="qty" type="number" min="1" value="${it.qty}" aria-label="Quantidade" title="Qtd.">
      <input data-pi="${i}" data-pk="price" type="number" step="any" inputmode="decimal" value="${it.price}" aria-label="Preço" title="Preço unitário">
      <label class="rec"><input type="checkbox" data-pi="${i}" data-pk="rec" ${it.rec ? 'checked' : ''}> mensal</label>
      <button type="button" class="icon-btn" data-act="pi-del" data-i="${i}" aria-label="Remover item">${ic('x', 15)}</button></div>`).join('')}</div>
    <button type="button" class="btn ghost add-item" data-act="pi-add">${ic('plus', 15)}Adicionar item</button>
    <div class="form-grid" style="padding-bottom:6px"><label class="field"><span>Desconto (%) no pagamento único</span><input type="number" min="0" max="100" step="any" data-pf="discount" value="${p.discount || 0}"></label></div>
    <div class="totals" id="pTotals">${totalsHtml(p)}</div>
    <div class="form-grid"><label class="field full"><span>Condições / observações</span><textarea data-pf="notes" rows="3">${esc(p.notes)}</textarea></label></div>
    <div class="modal-foot">
      ${p.id ? btnI('trash', 'Excluir', `type="button" data-act="del" data-type="proposals" data-id="${p.id}"`, 'danger') + btnI('eye', 'Visualizar', `type="button" data-act="doc" data-id="${p.id}"`) : ''}
      <span class="sp"></span><button type="button" class="btn" data-act="close">Cancelar</button><button class="btn primary">Salvar proposta</button>
    </div></form>`;
};
function saveProposal() {
    const p = draft;
    if (!p.clientId) {
        toast('Selecione um cliente', 'warn');
        return;
    }
    p.items = p.items.filter(i => i.name.trim() || i.price);
    if (!p.items.length) {
        toast('Adicione pelo menos um item', 'warn');
        return;
    }
    const prev = p._prevStatus;
    delete p._prevStatus;
    if (!p.title)
        p.title = p.items[0].name;
    if (p.id) {
        const i = db.proposals.findIndex(x => x.id === p.id);
        db.proposals[i] = p;
    }
    else {
        p.id = uid();
        p.createdAt = today();
        db.proposals.push(p);
        log('file', `Proposta ${pnum(p)} criada para ${cname(p.clientId)}`);
    }
    if (prev !== p.status)
        onProposalStatus(p);
    save();
    toast('Proposta salva');
    draft = null;
    afterChange();
}
let onProposalStatus = function onProposalStatus(p) {
    const deal = p.dealId && db.deals.find(d => d.id === p.dealId);
    if (p.status === 'Enviada') {
        log('send', `Proposta ${pnum(p)} enviada para ${cname(p.clientId)}`);
        if (deal && ['lead', 'qualificado'].includes(deal.stage))
            setDealStage(deal, 'proposta');
    }
    if (p.status === 'Recusada') {
        log('xCircle', `Proposta ${pnum(p)} recusada`);
        if (deal)
            setDealStage(deal, 'perdido');
    }
    if (p.status === 'Aceita') {
        const t = proposalTotal(p);
        if (typeof financeFromProposal === 'function')
            financeFromProposal(p, t);
        if (deal) {
            deal.value = t.total;
            setDealStage(deal, 'ganho');
        }
        else
            toast('Proposta aceita');
        const c = client(p.clientId);
        if (c)
            c.status = t.monthly ? 'Recorrente' : 'Ativo';
        if (!db.projects.some(x => x.proposalId === p.id)) {
            const s = service(p.items[0].serviceId);
            const typeMap = { s1: 'Site institucional', s2: 'Landing page', s3: 'E-commerce', s4: 'Software sob medida', s5: 'Sistema web', s6: 'App mobile', s7: 'Automação' };
            db.projects.push({ id: uid(), name: p.title, clientId: p.clientId, type: (s && typeMap[s.id]) || 'Outro', status: 'Briefing', progress: 0, deadline: addDays(30), value: t.total, proposalId: p.id, createdAt: today() });
            log('layers', 'Projeto criado: ' + p.title);
            setTimeout(() => toast('Projeto criado automaticamente'), 700);
        }
    }
};
let openDoc = function openDoc(id) {
    const p = db.proposals.find(x => x.id === id);
    if (!p)
        return;
    const c = client(p.clientId) || {};
    const t = proposalTotal(p);
    modal(`<div class="doc-actions">${btnI('arrowLeft', 'Editar', `data-act="proposal" data-id="${p.id}"`, 'sm ghost')}<span class="sp"></span>
      ${btnI('copy', 'Copiar p/ WhatsApp', `data-act="wa-copy" data-id="${p.id}"`, 'sm')}${isNative() ? btnI('send', 'Compartilhar', `data-act="share-doc" data-id="${p.id}"`, 'sm primary') : btnI('printer', 'Imprimir / PDF', 'data-act="print"', 'sm primary')}${closeBtn}</div>
    <article class="doc" id="printArea"><div class="doc-in">
      <div class="doc-top"><div class="doc-brand">${MARK}</div><div class="doc-co">${esc(db.settings.company)}</div><div class="doc-num">Proposta ${pnum(p)}</div></div>
      <h1>${esc(p.title)}</h1>
      <div class="meta">Emitida em ${fmtDate(p.createdAt, true)} · válida até ${fmtDate(p.validUntil, true)}</div>
      <div class="doc-to"><div><small>Para</small><b>${esc(c.name || '—')}</b><br>${esc(c.company || '')}</div><div><small>Contato</small>${esc(c.email || '')}<br>${esc(c.phone || '')}</div></div>
      <table><thead><tr><th>Item</th><th class="r">Qtd.</th><th class="r">Valor unit.</th><th class="r">Subtotal</th></tr></thead><tbody>
        ${p.items.map(i => `<tr><td>${esc(i.name)}${i.rec ? '<span class="mtag">mensal</span>' : ''}</td><td class="r">${i.qty}</td><td class="r">${brl(i.price)}</td><td class="r">${brl(i.qty * i.price)}${i.rec ? '/mês' : ''}</td></tr>`).join('')}
      </tbody></table>
      <div class="doc-total">
        <div><span>Subtotal</span><span>${brl(t.once)}</span></div>
        ${t.disc ? `<div><span>Desconto (${p.discount}%)</span><span>− ${brl(t.disc)}</span></div>` : ''}
        <div class="big"><span>Investimento</span><span>${brl(t.total)}</span></div>
        ${t.monthly ? `<div><span>Recorrente</span><span><b>${brl(t.monthly)}/mês</b></span></div>` : ''}
      </div>
      ${p.notes ? `<div class="doc-notes">${esc(p.notes)}</div>` : ''}
      ${(db.settings.profile || {}).bio ? `<div class="doc-bio">${esc(db.settings.profile.bio)}</div>` : ''}
      <div class="doc-sign"><div>${esc(db.settings.userName || db.settings.company)}${(db.settings.profile || {}).role ? ` · ${esc(db.settings.profile.role)}` : ''}<br><small>${esc(db.settings.company)}${(db.settings.profile || {}).phone ? ' · ' + esc(db.settings.profile.phone) : ''}${(db.settings.profile || {}).email ? ' · ' + esc(db.settings.profile.email) : ''}</small></div><div>${esc(c.name || 'Cliente')} — aceite</div></div>
    </div></article>`, 'wide');
};
let proposalText = function proposalText(id) {
    const p = db.proposals.find(x => x.id === id);
    if (!p)
        return;
    const c = client(p.clientId) || {};
    const t = proposalTotal(p);
    const txt = [
        `*Proposta ${pnum(p)} — ${db.settings.company}*`, '',
        `Olá, ${(c.name || '').split(' ')[0]}! Segue o resumo da proposta *${p.title}*:`, '',
        ...p.items.map(i => `• ${i.name}${i.qty > 1 ? ` (${i.qty}x)` : ''} — ${brl(i.qty * i.price)}${i.rec ? '/mês' : ''}`), '',
        t.disc ? `Desconto: ${p.discount}% (− ${brl(t.disc)})` : null,
        `*Investimento: ${brl(t.total)}*`,
        t.monthly ? `*Recorrente: ${brl(t.monthly)}/mês*` : null, '',
        `Válida até ${fmtDate(p.validUntil, true)}. Podemos seguir?`,
    ].filter(x => x !== null).join('\n');
    return txt;
};
function copyWA(id) {
    const txt = proposalText(id);
    if (!txt)
        return;
    (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast('Texto copiado — cole no WhatsApp'), () => { prompt('Copie o texto:', txt); });
}
/* ---------- command palette ---------- */
function openPalette() {
    modal(`<div class="pal-input">${ic('search', 18)}<input id="palQ" placeholder="Buscar clientes, negócios, propostas, páginas" autocomplete="off"><kbd>Esc</kbd></div><div class="pal-res" id="palRes"></div><div class="pal-foot"><span><kbd>↑</kbd><kbd>↓</kbd> navegar</span><span><kbd>↵</kbd> abrir</span></div>`, 'palette');
    const q = $('#palQ');
    let sel = 0;
    const run = () => {
        const s = q.value.trim().toLowerCase();
        const m = (...x) => !s || x.join(' ').toLowerCase().includes(s);
        const res = [];
        (window.QUICK || []).forEach(q => m(q[1]) && res.push(q));
        NAV.forEach(([id, i, l]) => m(l) && res.push([i, l, 'Página', `data-act="nav" data-view="${id}"`]));
        if (s) {
            db.clients.forEach(c => m(c.name, c.company, c.email, c.phone) && res.push(['user', c.name, c.company, `data-act="client" data-id="${c.id}"`]));
            db.deals.forEach(d => m(d.title, cname(d.clientId)) && res.push(['pipeline', d.title, stage(d.stage).name, `data-act="edit" data-type="deals" data-id="${d.id}"`]));
            db.proposals.forEach(p => m(p.title, pnum(p), cname(p.clientId)) && res.push(['file', p.title || 'Proposta', `${pnum(p)} · ${p.status}`, `data-act="proposal" data-id="${p.id}"`]));
            db.projects.forEach(p => m(p.name, cname(p.clientId)) && res.push(['layers', p.name, p.status, `data-act="edit" data-type="projects" data-id="${p.id}"`]));
            SEARCH.forEach(fn => fn(m, res));
            db.tasks.forEach(t => m(t.title) && res.push(['tasks', t.title, t.done ? 'Concluída' : fmtDate(t.due), `data-act="edit" data-type="tasks" data-id="${t.id}"`]));
        }
        sel = Math.min(sel, Math.max(0, res.length - 1));
        $('#palRes').innerHTML = res.slice(0, 40).map(([i, l, sub, act], n) => `<button class="pal-item ${n === sel ? 'sel' : ''}" ${act}>${ic(i, 16)}<span class="pal-l">${esc(l)}</span><span class="muted">${esc(sub || '')}</span></button>`).join('') || empty('search', 'Nada encontrado');
    };
    q.oninput = () => { sel = 0; run(); };
    q.onkeydown = e => {
        const items = $$('.pal-item');
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % Math.max(1, items.length);
            items.forEach((x, i) => x.classList.toggle('sel', i === sel));
            items[sel]?.scrollIntoView({ block: 'nearest' });
        }
        if (e.key === 'Enter') {
            e.preventDefault();
            items[sel]?.click();
        }
    };
    run();
    setTimeout(() => q.focus(), 30);
}
/* ---------- dados: export / import ---------- */
async function exportData() {
    const P = window.Capacitor && window.Capacitor.Plugins;
    if (isNative() && P && P.Filesystem && P.Share) {
        try {
            const name = `karyvon-backup-${today()}.json`;
            const r = await P.Filesystem.writeFile({ path: name, data: JSON.stringify(db), directory: 'CACHE', encoding: 'utf8' });
            await P.Share.share({ title: name, url: r.uri });
        }
        catch (e) {
            toast('Não foi possível exportar', 'warn');
        }
        return;
    }
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `crm-backup-${today()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('Backup exportado');
}
$('#importFile').addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file)
        return;
    const r = new FileReader();
    r.onload = () => {
        try {
            const d = JSON.parse(String(r.result));
            if (!Array.isArray(d.clients) || !Array.isArray(d.deals))
                throw new Error();
            db = { settings: { company: 'Karyvon', api: {} }, services: [], proposals: [], projects: [], tasks: [], activities: [], events: [], finance: [], docs: [], notes: [], tabs: [], ...d };
            save();
            render();
            toast('Dados importados');
        }
        catch (err) {
            toast('Arquivo inválido', 'warn');
        }
        e.target.value = '';
    };
    r.readAsText(file);
});
/* ---------- Prosp.Ativa: ingestão / API / simulador ---------- */
const pick = (o, ...keys) => {
    for (const k of keys) {
        const v = k.split('.').reduce((a, p) => (a == null ? a : a[p]), o);
        if (v != null && String(v).trim() !== '')
            return String(v).trim();
    }
    return '';
};
function normalize(raw, source) {
    const person = pick(raw, 'name', 'nome', 'contact_name', 'contato', 'responsavel', 'owner');
    const company = pick(raw, 'company', 'empresa', 'business_name', 'businessName', 'title', 'nome_fantasia', 'razao_social');
    return {
        name: person || company || 'Sem nome', company: company || '',
        phone: pick(raw, 'phone', 'telefone', 'whatsapp', 'phone_number', 'phoneNumber', 'phoneUnformatted', 'celular', 'tel'),
        email: pick(raw, 'email', 'e-mail', 'mail', 'emails.0'),
        website: pick(raw, 'website', 'site', 'web', 'domain') || (u => /google\.[a-z.]+\/maps|goo\.gl\/maps/i.test(u) ? '' : u)(pick(raw, 'url')),
        instagram: pick(raw, 'instagram', 'ig', 'instagram_url', 'instagrams.0'),
        city: pick(raw, 'city', 'cidade', 'municipio', 'location.city'),
        address: pick(raw, 'address', 'endereco', 'full_address', 'formatted_address'),
        segment: pick(raw, 'categoryName', 'category', 'categoria', 'segment', 'segmento', 'niche', 'nicho', 'categories.0', 'type'),
        rating: Number(String(pick(raw, 'totalScore', 'rating', 'nota', 'stars', 'avaliacao')).replace(',', '.')) || 0,
        reviews: parseInt(pick(raw, 'reviews', 'reviews_count', 'reviewsCount', 'user_ratings_total', 'avaliacoes'), 10) || 0,
        source: pick(raw, 'source', 'origem', 'fonte') || source,
        // campos extras do agente de prospecção (OpenBot)
        cnpj: pick(raw, 'cnpj'), razao: pick(raw, 'razao', 'razao_social'), notes: pick(raw, 'notes', 'notas', 'analise'),
        kscore: (v => v === '' ? undefined : Math.max(0, Math.min(100, Number(v) || 0)))(pick(raw, 'score', 'kscore')),
    };
}
const dedupeKey = c => {
    const d = String(c.phone || '').replace(/\D/g, '').slice(-11);
    return d.length >= 8 ? 'p' + d : c.email ? 'e' + c.email.toLowerCase() : 'n' + (c.name + '|' + c.company).toLowerCase();
};
const fresh = new Set();
function ingest(list, source = 'API') {
    if (!Array.isArray(list))
        list = [list];
    const keys = new Set([...db.clients.map(dedupeKey), ...(db.ignoredKeys || [])]);
    const added = [];
    list.forEach(raw => {
        if (!raw || typeof raw !== 'object')
            return;
        const c = normalize(raw, source), k = dedupeKey(c);
        if (keys.has(k))
            return;
        keys.add(k);
        const item = { id: uid(), ...c, status: 'Lead', pstage: 'novo', unseen: true, at: Date.now(), createdAt: today(), notes: c.notes || '' };
        for (const k of ['cnpj', 'razao', 'kscore'])
            if (item[k] === '' || item[k] === undefined)
                delete item[k];
        db.clients.push(item);
        fresh.add(item.id);
        added.push(item);
    });
    if (added.length) {
        const nm = added[0].company || added[0].name;
        log('radar', added.length === 1 ? `Novo contato: ${nm}` : `${added.length} novos contatos recebidos`);
        save();
        render();
        setTimeout(() => fresh.clear(), 1800);
        toast(added.length === 1 ? `Novo contato · ${nm}` : `${added.length} novos contatos`);
    }
    return added.length;
}
window.Karyvon = { ingest };
window.addEventListener('message', e => { if (e.data && e.data.type === 'karyvon:contacts')
    ingest(e.data.contacts, 'API'); });
const APIFY = 'https://api.apify.com/v2';
const DEFAULT_ACTOR = 'compass~crawler-google-places'; // Google Maps Scraper
const apiCfg = () => db.settings.api || {};
const actorId = a => (a.actor || DEFAULT_ACTOR).trim().replace('/', '~');
const apiHeaders = a => a.token ? { Authorization: 'Bearer ' + a.token } : {};
function apiUrl(a) {
    if (a.provider === 'apify') {
        if (!a.token)
            return '';
        return a.dataset
            ? `${APIFY}/datasets/${encodeURIComponent(a.dataset)}/items?clean=true&desc=1&limit=1000`
            : `${APIFY}/acts/${encodeURIComponent(actorId(a))}/runs/last/dataset/items?status=SUCCEEDED&clean=true&desc=1&limit=1000`;
    }
    return a.url || '';
}
let pollTimer = null;
const RUN_ST = { SUCCEEDED: 'concluída', RUNNING: 'rodando', READY: 'na fila', FAILED: 'falhou', ABORTED: 'cancelada', 'TIMED-OUT': 'tempo esgotado', 'TIMING-OUT': 'expirando', ABORTING: 'cancelando' };
async function apifyGet(path, a) {
    const r = await fetch(APIFY + path, { headers: apiHeaders(a) });
    if (r.status === 401 || r.status === 403)
        throw new Error('token inválido ou sem permissão');
    if (r.status === 404) {
        const e = new Error('não encontrado');
        e.code = 404;
        throw e;
    }
    if (!r.ok)
        throw new Error('HTTP ' + r.status);
    return r.json();
}
// lê as últimas execuções concluídas do actor (pula as já importadas)
async function pollApify(a) {
    if (a.dataset)
        return { items: await apifyGet(`/datasets/${encodeURIComponent(a.dataset)}/items?clean=true&limit=5000`, a) };
    let runs;
    try {
        runs = ((await apifyGet(`/acts/${encodeURIComponent(actorId(a))}/runs?desc=1&limit=10`, a)).data || {}).items || [];
    }
    catch (e) {
        if (e.code === 404)
            throw new Error(`actor "${actorId(a)}" não encontrado — toque em Configurar → Testar conexão`);
        throw e;
    }
    const done = a.doneDatasets || [];
    const fresh = runs.filter(r => r.status === 'SUCCEEDED' && r.defaultDatasetId && !done.includes(r.defaultDatasetId));
    let items = [];
    for (const r of fresh) {
        items = items.concat(await apifyGet(`/datasets/${r.defaultDatasetId}/items?clean=true&limit=5000`, a));
        done.push(r.defaultDatasetId);
    }
    a.doneDatasets = done.slice(-80);
    return { items, lastRun: runs[0], runs };
}
async function pollOnce(manual) {
    const a = apiCfg(), url = apiUrl(a);
    if (!url)
        return;
    try {
        let list, info = {};
        if (a.provider === 'apify') {
            info = await pollApify(a);
            list = info.items;
            save();
        }
        else {
            const r = await fetch(url, { headers: apiHeaders(a) });
            if (r.status === 401 || r.status === 403)
                throw new Error('token inválido');
            if (!r.ok)
                throw new Error('HTTP ' + r.status);
            const j = await r.json();
            list = Array.isArray(j) ? j : (j.data || j.results || j.items || j.contacts || j.leads || []);
        }
        const n = ingest(list, a.provider === 'apify' ? 'Google Maps' : 'API');
        const lr = info.lastRun;
        state.api = { ok: true, at: Date.now(), note: a.provider !== 'apify' || a.dataset ? '' : lr
                ? `última busca ${RUN_ST[lr.status] || lr.status} ${ago(Date.parse(lr.finishedAt || lr.startedAt))}`
                : 'nenhuma busca encontrada neste actor' };
        if (manual)
            toast(n ? `${n} contato${n > 1 ? 's novos importados' : ' novo importado'}` : list.length ? `Nada novo: ${list.length} contato(s) lido(s), todos já estavam na base` : 'Nenhum contato novo nas buscas concluídas', n || list.length ? 'ok' : 'warn');
        if (!n && state.view === 'clients')
            render();
    }
    catch (e) {
        state.api = { ok: false, err: e.message || 'erro de conexão', at: Date.now() };
        if (manual)
            toast('Falha: ' + state.api.err, 'warn');
        if (state.view === 'clients')
            render();
    }
}
function startPolling() {
    clearInterval(pollTimer);
    pollTimer = null;
    const a = apiCfg();
    if (!apiUrl(a))
        return;
    pollOnce();
    pollTimer = setInterval(pollOnce, Math.max(10, Number(a.interval) || 60) * 1000);
}
// diagnóstico: valida o token, o actor e lista os actors realmente usados na conta
async function testApify(f) {
    const box = $('#apiTest');
    if (!box || !f)
        return;
    const a = { token: f.elements.token.value.trim(), actor: f.elements.actor.value.trim() || DEFAULT_ACTOR };
    const line = (ok, html) => `<div class="at-line ${ok ? 'ok' : 'bad'}">${ic(ok ? 'checkCircle' : 'alert', 15)}<span>${html}</span></div>`;
    if (!a.token) {
        box.innerHTML = line(false, 'Cole o token da Apify primeiro.');
        return;
    }
    box.innerHTML = `<div class="at-line">${ic('clock', 15)}<span>Testando…</span></div>`;
    let out = '';
    try {
        const me = (await apifyGet('/users/me', a)).data || {};
        out += line(true, `Token válido · conta <b>${esc(me.username || me.id || '')}</b>`);
    }
    catch (e) {
        box.innerHTML = line(false, `Token: ${esc(e.message)}`);
        return;
    }
    try {
        const runs = ((await apifyGet(`/acts/${encodeURIComponent(actorId(a))}/runs?desc=1&limit=10`, a)).data || {}).items || [];
        const okRuns = runs.filter(r => r.status === 'SUCCEEDED');
        out += runs.length
            ? line(okRuns.length > 0, `Actor <b>${esc(actorId(a))}</b>: ${runs.length} execução(ões), ${okRuns.length} concluída(s) · última ${RUN_ST[runs[0].status] || runs[0].status} ${ago(Date.parse(runs[0].finishedAt || runs[0].startedAt))}`)
            : line(false, `Actor <b>${esc(actorId(a))}</b> não tem nenhuma execução nesta conta.`);
    }
    catch (e) {
        out += line(false, `Actor <b>${esc(actorId(a))}</b>: ${e.code === 404 ? 'não encontrado' : esc(e.message)}`);
    }
    try {
        const all = ((await apifyGet('/actor-runs?desc=1&limit=25', a)).data || {}).items || [];
        const ids = [...new Set(all.map(r => r.actId))].slice(0, 6);
        if (ids.length) {
            const names = await Promise.all(ids.map(id => apifyGet(`/acts/${id}`, a).then(x => x.data).catch(() => null)));
            out += `<div class="at-sub">Actors usados recentemente na sua conta:</div>` + names.filter(Boolean).map(n => {
                const full = `${n.username}~${n.name}`, cnt = all.filter(r => r.actId === n.id).length;
                return `<div class="at-actor"><span><b>${esc(n.title || n.name)}</b><small>${esc(full)} · ${cnt} execução(ões)</small></span>${full === actorId(a) ? '<em>em uso</em>' : `<button type="button" class="btn sm" data-act="api-use-actor" data-v="${esc(full)}">Usar este</button>`}</div>`;
            }).join('');
        }
        else
            out += line(false, 'Nenhuma execução encontrada na conta. Rode uma busca na Apify ou use “Buscar leads”.');
    }
    catch (e) { /* lista opcional */ }
    box.innerHTML = out;
}
/* buscar leads: dispara o Google Maps Scraper na conta Apify */
function openApifyRun() {
    const last = db.settings.lastSearch || {};
    modal(`<form data-form="apify-run">${modalHead('radar', 'Buscar leads no Google Maps')}
    <div class="form-grid">
      <label class="field full"><span>O que buscar</span><input name="q" required value="${esc(last.q || '')}" placeholder="Ex.: dentista, pizzaria, advogado"><small>Separe várias buscas por vírgula.</small></label>
      <label class="field"><span>Cidade</span><input name="loc" required value="${esc(last.loc || '')}" placeholder="Ex.: Campinas, SP"></label>
      <label class="field"><span>Máximo por busca</span><input name="max" type="number" min="1" max="500" value="${last.max || 50}"></label>
    </div>
    <div class="api-help">A busca roda na sua conta Apify (consome créditos) e leva alguns minutos. Os contatos entram na Prosp.Ativa sozinhos quando ela terminar.</div>
    <div class="modal-foot"><span class="sp"></span><button type="button" class="btn" data-act="close">Cancelar</button><button class="btn primary">Iniciar busca</button></div>
  </form>`, 'small');
}
async function runApify(f) {
    const a = apiCfg(), E = f.elements, btn = f.querySelector('.btn.primary');
    const terms = E.q.value.split(',').map(x => x.trim()).filter(Boolean);
    const input = { searchStringsArray: terms, locationQuery: E.loc.value.trim(), maxCrawledPlacesPerSearch: Math.max(1, Math.min(500, Number(E.max.value) || 50)), language: 'pt-BR' };
    db.settings.lastSearch = { q: E.q.value.trim(), loc: input.locationQuery, max: input.maxCrawledPlacesPerSearch };
    btn.disabled = true;
    btn.textContent = 'Iniciando…';
    try {
        const r = await fetch(`${APIFY}/acts/${encodeURIComponent(actorId(a))}/runs`, { method: 'POST', headers: { ...apiHeaders(a), 'Content-Type': 'application/json' }, body: JSON.stringify(input) });
        if (r.status === 401 || r.status === 403)
            throw new Error('token inválido');
        if (!r.ok)
            throw new Error('HTTP ' + r.status);
        const j = await r.json();
        state.apifyRun = { id: j.data && j.data.id, label: `${terms.join(', ')} · ${input.locationQuery}`, at: Date.now() };
        log('radar', `Busca iniciada: ${state.apifyRun.label}`);
        save();
        closeModal();
        render();
        toast('Busca iniciada — os contatos chegam em alguns minutos');
        watchRun();
    }
    catch (e) {
        btn.disabled = false;
        btn.textContent = 'Iniciar busca';
        toast('Não foi possível iniciar: ' + e.message, 'warn');
    }
}
function watchRun() {
    clearInterval(state.runTimer);
    const run = state.apifyRun;
    if (!run || !run.id)
        return;
    state.runTimer = setInterval(async () => {
        try {
            const r = await fetch(`${APIFY}/actor-runs/${run.id}`, { headers: apiHeaders(apiCfg()) });
            const st = ((await r.json()).data || {}).status;
            if (['SUCCEEDED', 'FAILED', 'ABORTED', 'TIMED-OUT'].includes(st)) {
                clearInterval(state.runTimer);
                state.apifyRun = null;
                if (st === 'SUCCEEDED') {
                    toast('Busca concluída');
                    await pollOnce();
                }
                else
                    toast('A busca terminou sem sucesso (' + st + ')', 'warn');
                if (state.view === 'clients')
                    render();
            }
        }
        catch (e) { /* tenta de novo no próximo ciclo */ }
    }, 15000);
}
const fillTpl = (tpl, c) => tpl.replace(/\{(\w+)\}/g, (m, k) => ({
    nome: c.company && c.name !== c.company ? c.name.split(' ')[0] : '', empresa: c.company || c.name, cidade: c.city || '', segmento: c.segment || '',
}[k] ?? m)).replace(/ +([,!.?])/g, '$1').replace(/ {2,}/g, ' ');
function approach(id) {
    const c = client(id);
    if (!c)
        return;
    const wa = waLink(c.phone);
    if (!wa) {
        toast('Contato sem telefone', 'warn');
        return;
    }
    openExternal(`${wa}?text=${encodeURIComponent(fillTpl(db.settings.waTemplate || DEFAULT_TPL, c))}`);
    if (typeof addNote === 'function')
        addNote(id, 'whatsapp', 'Abordagem enviada pelo WhatsApp.');
    if (c.pstage === 'novo')
        setPStage(id, 'contatado');
    else {
        c.unseen = false;
        save();
        render();
    }
}
function setPStage(id, v) {
    const c = client(id);
    if (!c || c.pstage === v)
        return;
    const nm = c.company || c.name;
    c.pstage = v;
    c.unseen = false;
    if (v === 'contatado')
        c.contactedAt = Date.now();
    if (v === 'convertido') {
        if (!c.status || c.status === 'Lead')
            c.status = 'Ativo';
        log('award', 'Contato convertido: ' + nm);
        save();
        render();
        toast('Convertido em cliente — crie o negócio');
        openForm('deals', null, { clientId: id, title: (c.website ? 'Projeto ' : 'Site ') + nm, stage: 'qualificado', prob: 40 });
        return;
    }
    log(v === 'descartado' ? 'xCircle' : 'arrowRight', `${nm} → ${pst(v).one}`);
    save();
    render();
    if ($('.modal.peek'))
        openClient(id);
    else if (v === 'descartado')
        toast('Contato descartado');
}
function openApi() {
    const a = apiCfg(), prov = a.provider || (a.url ? 'url' : 'apify');
    modal(`<form data-form="api" data-provider="${prov}">${modalHead('plug', 'Fonte de contatos')}
    <div class="form-grid">
      <div class="field full"><span>Fonte</span><div class="prov-seg">
        <label><input type="radio" name="provider" value="apify" ${prov === 'apify' ? 'checked' : ''}><span>Apify · Google Maps</span></label>
        <label><input type="radio" name="provider" value="url" ${prov === 'url' ? 'checked' : ''}><span>URL própria</span></label></div></div>
      <label class="field full only-apify"><span>Token da Apify</span><input name="token" type="password" autocomplete="off" value="${esc(prov === 'apify' ? a.token || '' : '')}" placeholder="apify_api_…"><small>Apify → Settings → API &amp; Integrations. Fica salvo só neste aparelho.</small></label>
      <label class="field only-apify"><span>Actor</span><input name="actor" value="${esc(a.actor || DEFAULT_ACTOR)}"><small>Padrão: Google Maps Scraper</small></label>
      <label class="field only-apify"><span>Dataset ID (opcional)</span><input name="datasetId" value="${esc(a.dataset || '')}" placeholder="vazio = última busca"></label>
      <label class="field full only-url"><span>Endpoint (GET que retorna JSON)</span><input name="url" type="url" value="${esc(a.url || '')}" placeholder="https://sua-api.com/leads"></label>
      <label class="field only-url"><span>Token Bearer (opcional)</span><input name="utoken" type="password" autocomplete="off" value="${esc(prov === 'url' ? a.token || '' : '')}"></label>
      <label class="field"><span>Verificar a cada (segundos)</span><input name="interval" type="number" min="10" value="${a.interval || 60}"></label>
      <label class="field full"><span>Mensagem de abordagem no WhatsApp</span><textarea name="wa" rows="4">${esc(db.settings.waTemplate || DEFAULT_TPL)}</textarea><small>Variáveis: {nome}, {empresa}, {cidade}, {segmento}</small></label>
    </div>
    <div class="api-help only-apify">Lê as <b>últimas buscas concluídas</b> do actor (ou o dataset informado): nome, telefone, site, nota, avaliações, categoria e cidade. Use <b>Buscar leads</b> na Prosp.Ativa para rodar uma busca nova. Contatos repetidos são ignorados.</div>
    <div class="api-help only-url"><b>Formato aceito:</b> lista JSON <code>[...]</code> ou <code>{"data": [...]}</code> com campos como <code>name</code>, <code>company</code>, <code>phone</code>, <code>email</code>, <code>website</code>, <code>city</code>, <code>category</code>, <code>rating</code>, <code>reviews</code>. Contatos repetidos são ignorados.</div>
    <div class="api-test only-apify" id="apiTest"></div>
    <div class="modal-foot">${apiUrl(a) ? btnI('x', 'Desconectar', 'type="button" data-act="api-off"', 'danger') : ''}${btnI('checkCircle', 'Testar conexão', 'type="button" data-act="api-test"', 'only-apify')}<span class="sp"></span><button type="button" class="btn" data-act="close">Cancelar</button><button class="btn primary">Salvar e conectar</button></div>
  </form>`);
}
function saveApi(f) {
    const E = f.elements, prov = E.provider.value, interval = Math.max(10, Number(E.interval.value) || 60);
    db.settings.api = prov === 'apify'
        ? { provider: 'apify', token: E.token.value.trim(), actor: E.actor.value.trim() || DEFAULT_ACTOR, dataset: E.datasetId.value.trim(), interval }
        : { provider: 'url', url: E.url.value.trim(), token: E.utoken.value.trim(), interval };
    db.settings.waTemplate = E.wa.value.trim() || DEFAULT_TPL;
    save();
    closeModal();
    startPolling();
    render();
    toast(apiUrl(db.settings.api) ? (prov === 'apify' ? 'Apify conectada — lendo a última busca' : 'API conectada') : 'Configurações salvas');
}
/* ---------------- eventos ---------------- */
document.addEventListener('click', e => {
    if (e.target.classList.contains('overlay'))
        return backOrClose();
    const a = e.target.closest('[data-act]');
    if (!a)
        return;
    const { act, type, id } = a.dataset;
    switch (act) {
        case 'nav':
            closeModal();
            closeMenu();
            go(a.dataset.view, a.dataset.arg);
            break;
        case 'menu':
            toggleMenu();
            break;
        case 'theme':
            toggleTheme();
            break;
        case 'close':
            backOrClose();
            break;
        case 'quick':
            closeMenu();
            openQuick();
            break;
        case 'palette':
            closeMenu();
            openPalette();
            break;
        case 'new': {
            if (type === 'proposals')
                return openProposal();
            const defs = a.dataset.k ? { [a.dataset.k]: a.dataset.v } : a.dataset.client ? { clientId: a.dataset.client } : {};
            openForm(type, null, defs);
            break;
        }
        case 'edit':
            openForm(type, id);
            break;
        case 'del':
            delItem(type, id);
            break;
        case 'client':
            openClient(id);
            break;
        case 'toggle':
            toggleTask(id);
            break;
        case 'proposal':
            openProposal(id);
            break;
        case 'proposal-new':
            openProposal(null, { dealId: a.dataset.deal, clientId: a.dataset.client });
            break;
        case 'doc':
            openDoc(id);
            break;
        case 'print':
            window.print();
            break;
        case 'wa-copy':
            copyWA(id);
            break;
        case 'pi-add':
            draft.items.push({ serviceId: '', name: '', qty: 1, price: 0, rec: false });
            refreshProposal();
            break;
        case 'pi-del':
            draft.items.splice(+a.dataset.i, 1);
            if (!draft.items.length)
                draft.items.push({ serviceId: '', name: '', qty: 1, price: 0, rec: false });
            refreshProposal();
            break;
        case 'filter':
            state.f[a.dataset.f] = a.dataset.v;
            state.limit = 60;
            if (a.dataset.f === 'prosp')
                state.sel.clear();
            render();
            break;
        case 'ftoggle':
            state.f[a.dataset.f] = !state.f[a.dataset.f];
            render();
            break;
        case 'approach':
            approach(id);
            break;
        case 'pstage':
            setPStage(id, a.dataset.v);
            break;
        case 'api':
            openApi();
            break;
        case 'apify-run':
            openApifyRun();
            break;
        case 'api-sync':
            toast('Sincronizando com a Apify…');
            pollOnce(true);
            break;
        case 'api-test':
            testApify(a.closest('form'));
            break;
        case 'api-use-actor': {
            const f = a.closest('form');
            f.elements.actor.value = a.dataset.v;
            f.elements.datasetId.value = '';
            toast('Actor selecionado — toque em Salvar e conectar');
            break;
        }
        case 'api-off':
            db.settings.api = {};
            save();
            startPolling();
            closeModal();
            render();
            toast('API desconectada');
            break;
        case 'more':
            state.limit = (state.limit || 60) + 60;
            render();
            break;
        case 'lead-sel': {
            const sel = state.sel;
            sel.has(id) ? sel.delete(id) : sel.add(id);
            render();
            break;
        }
        case 'lead-sel-all': {
            const ids = state.visibleIds || [], all = ids.length && ids.every(i => state.sel.has(i));
            ids.forEach(i => all ? state.sel.delete(i) : state.sel.add(i));
            render();
            break;
        }
        case 'bulk': {
            const ids = [...state.sel], op = a.dataset.op, n = ids.length;
            if (op === 'clear') {
                state.sel.clear();
                render();
                break;
            }
            if (op === 'seen')
                ids.forEach(i => { const c = client(i); if (c)
                    c.unseen = false; });
            if (op === 'discard')
                ids.forEach(i => { const c = client(i); if (c) {
                    c.pstage = 'descartado';
                    c.unseen = false;
                } });
            if (op === 'del') {
                if (n > 20 && !confirm(`Apagar ${n} contatos?`))
                    break;
                const gone = new Set(ids);
                db.ignoredKeys = [...new Set([...(db.ignoredKeys || []), ...db.clients.filter(c => gone.has(c.id)).map(dedupeKey)])].slice(-5000);
                undoable(`${n} contato${n > 1 ? 's apagados' : ' apagado'}`, () => {
                    db.clients = db.clients.filter(c => !gone.has(c.id));
                    db.notes = db.notes.filter(x => !gone.has(x.clientId));
                });
                state.sel.clear();
                render();
                break;
            }
            state.sel.clear();
            save();
            render();
            toast(op === 'del' ? `${n} apagado${n > 1 ? 's' : ''}` : op === 'discard' ? `${n} descartado${n > 1 ? 's' : ''}` : 'Marcados como vistos');
            break;
        }
        case 'seen-all':
            db.clients.forEach(c => { c.unseen = false; });
            save();
            render();
            break;
        case 'export':
            exportData();
            break;
        case 'import':
            $('#importFile').click();
            break;
        default:
            if (ACTIONS[act])
                ACTIONS[act](a, e);
            break;
        case 'wipe':
            if (confirm('Apagar todos os clientes, negócios, propostas, projetos e tarefas?')) {
                Object.assign(db, { clients: [], deals: [], proposals: [], projects: [], tasks: [], activities: [], events: [], finance: [], notes: [] });
                save();
                render();
                toast('CRM zerado');
            }
            break;
    }
});
document.addEventListener('submit', e => {
    const f = e.target.closest('form[data-form]');
    if (!f)
        return;
    e.preventDefault();
    const type = f.dataset.form;
    if (type === 'proposals')
        return saveProposal();
    if (type === 'api')
        return saveApi(f);
    if (type === 'apify-run')
        return runApify(f);
    if (FORMS[type])
        return FORMS[type](f);
    if (type === 'quicktask') {
        const title = f.elements.title.value.trim();
        if (!title)
            return;
        db.tasks.push({ id: uid(), title, due: f.elements.due.value, priority: 'Média', clientId: '', done: false, createdAt: today() });
        log('tasks', 'Nova tarefa: ' + title);
        save();
        render();
        setTimeout(() => $('#qtTitle')?.focus(), 0);
        return;
    }
    saveForm(f);
});
document.addEventListener('input', e => {
    const t = e.target;
    if (t.name === 'provider' && t.form && t.form.dataset.form === 'api') {
        t.form.dataset.provider = t.value;
        return;
    }
    if (t.dataset.fsel) {
        state.f[t.dataset.fsel] = t.value;
        render();
        return;
    }
    if (t.dataset.q !== undefined) {
        state.q[t.dataset.q] = t.value;
        render();
        return;
    }
    if (t.dataset.setting) {
        db.settings[t.dataset.setting] = t.value;
        save();
        if (t.dataset.setting === 'company')
            $('#wsName').textContent = t.value;
        return;
    }
    // auto-preenche valor do negócio ao escolher serviço
    if (t.name === 'serviceId' && t.form && t.form.dataset.form === 'deals') {
        const s = service(t.value), v = t.form.elements.value;
        if (s && (!v.value || v.value === '0'))
            v.value = s.price;
        if (s && !t.form.elements.title.value)
            t.form.elements.title.value = s.name;
    }
    if (!draft)
        return;
    if (t.dataset.pf !== undefined) {
        draft[t.dataset.pf] = t.dataset.pf === 'discount' ? Math.max(0, Math.min(100, Number(t.value) || 0)) : t.value;
        if (t.dataset.pf === 'clientId') {
            if (draft.dealId && db.deals.find(d => d.id === draft.dealId)?.clientId !== t.value)
                draft.dealId = '';
            refreshProposal();
        }
        else if (t.dataset.pf === 'dealId') {
            const d = db.deals.find(x => x.id === t.value);
            if (d && !draft.clientId) {
                draft.clientId = d.clientId;
                refreshProposal();
            }
        }
        else
            $('#pTotals').innerHTML = totalsHtml(draft);
    }
    if (t.dataset.pi !== undefined) {
        const it = draft.items[+t.dataset.pi], k = t.dataset.pk;
        if (k === 'rec')
            it.rec = t.checked;
        else if (k === 'qty' || k === 'price')
            it[k] = Number(t.value) || 0;
        else
            it[k] = t.value;
        if (k === 'serviceId') {
            const s = service(t.value);
            if (s) {
                it.name = s.name;
                it.price = s.price;
                it.rec = isRec(s);
            }
            refreshProposal();
        }
        else
            $('#pTotals').innerHTML = totalsHtml(draft);
    }
});
document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openPalette();
    }
    if (e.key === 'Escape') {
        if ($('#modalRoot').innerHTML)
            backOrClose();
        else
            closeMenu();
    }
});
/* ---------- drag & drop (desktop) ---------- */
let drag = null;
document.addEventListener('dragstart', e => {
    const c = e.target.closest && e.target.closest('[data-drag]');
    if (!c)
        return;
    drag = { id: c.dataset.id, type: c.dataset.drag };
    c.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', drag.id);
});
document.addEventListener('dragend', () => { $$('.dragging, .over').forEach(x => x.classList.remove('dragging', 'over')); drag = null; });
document.addEventListener('dragover', e => {
    const col = e.target.closest && e.target.closest('[data-drop]');
    if (!col || !drag || col.dataset.drop !== drag.type)
        return;
    e.preventDefault();
    $$('.col.over').forEach(x => x !== col && x.classList.remove('over'));
    col.classList.add('over');
});
document.addEventListener('drop', e => {
    const col = e.target.closest && e.target.closest('[data-drop]');
    if (!col || !drag || col.dataset.drop !== drag.type)
        return;
    e.preventDefault();
    const item = db[drag.type].find(x => x.id === drag.id), to = col.dataset.col;
    if (drag.type === 'deals')
        setDealStage(item, to);
    else if (item.status !== to) {
        item.status = to;
        if (to === 'Entregue') {
            item.progress = 100;
            toast('Projeto entregue');
        }
        log('layers', `${item.name} → ${to}`);
    }
    drag = null;
    save();
    render();
});
/* ---------------- init ---------------- */
document.addEventListener('DOMContentLoaded', () => { parseHash(); render(); startPolling(); });

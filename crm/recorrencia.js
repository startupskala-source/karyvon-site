'use strict';
/* =========================================================
   Recorrência automática: toda mensalidade ativa ganha o
   lançamento do mês sozinha, mesmo que a anterior não tenha
   sido paga. Idempotente: o id é "rec-<série>-<AAAA-MM>", então
   celular e PC geram o MESMO item (a nuvem junta, não duplica).
   Uma série para quando o último lançamento dela é marcado
   como "Não repete".
   ========================================================= */
const monthOf = (d) => (d || '').slice(0, 7);
const recId = (series, month) => `rec-${series}-${month}`;
/** Chave estável da série (mesma descrição/cliente/proposta = mesma mensalidade). */
function seriesKey(f) {
    if (f.seriesId)
        return f.seriesId;
    const base = [f.kind, f.proposalId || '', f.clientId || '', (f.desc || '').trim().toLowerCase()].join('|');
    let h = 0x811c9dc5;
    for (let i = 0; i < base.length; i++) {
        h ^= base.charCodeAt(i);
        h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(36);
}
/** Mesmo dia do mês da série, ajustado para meses curtos. */
function dueIn(month, day) {
    const [y, m] = month.split('-').map(Number), last = new Date(y, m, 0).getDate();
    return `${month}-${String(Math.min(day, last)).padStart(2, '0')}`;
}
function addMonth(month) {
    const [y, m] = month.split('-').map(Number), d = new Date(y, m, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
/** Dia de vencimento da série (o do primeiro lançamento: 31 continua 31 em dezembro, mesmo depois de novembro). */
function seriesDay(sk, fallback) {
    const first = db.finance.filter(f => f.seriesId === sk && f.due).sort((a, b) => a.due.localeCompare(b.due))[0];
    return Number(((first && first.due) || fallback || '').slice(8, 10)) || 1;
}
/** Próximo vencimento da série depois de `due`. */
const nextDueOfSeries = (sk, due) => dueIn(addMonth(monthOf(due)), seriesDay(sk, due));
/** Gera o que falta até o mês atual. Devolve quantos lançamentos criou. */
function recorrenciaRun() {
    const groups = new Map();
    for (const f of db.finance) {
        if (String(f.recurring) !== '1' && !f.seriesId)
            continue;
        const k = seriesKey(f);
        if (!groups.has(k))
            groups.set(k, []);
        groups.get(k).push(f);
    }
    const now = monthOf(today());
    let created = 0, touched = false;
    for (const [k, list] of groups) {
        list.sort((a, b) => (a.due || '').localeCompare(b.due || ''));
        for (const f of list)
            if (f.seriesId !== k) {
                f.seriesId = k;
                touched = true;
            }
        const last = list[list.length - 1];
        if (String(last.recurring) !== '1' || !last.due)
            continue; // série encerrada
        // só o último da série pode "lançar o próximo" ao ser pago (evita duplicar com o gerador)
        for (const f of list.slice(0, -1))
            if (!f.spawned) {
                f.spawned = true;
                touched = true;
            }
        const day = seriesDay(k, list[0].due);
        const have = new Set(list.map(f => monthOf(f.due)));
        let m = addMonth(monthOf(last.due)), guard = 0;
        while (m <= now && guard++ < 36) {
            if (!have.has(m)) {
                const id = recId(k, m);
                if (!db.finance.some(x => x.id === id)) {
                    db.finance.push({ ...last, id, due: dueIn(m, day), paid: '0', paidAt: '', spawned: false, auto: true, createdAt: today() });
                    last.spawned = true;
                    created++;
                }
            }
            m = addMonth(m);
        }
    }
    if (created) {
        log('repeat', `${created} mensalidade${created > 1 ? 's' : ''} lançada${created > 1 ? 's' : ''} automaticamente`);
        toast(`${created} mensalidade${created > 1 ? 's' : ''} do mês lançada${created > 1 ? 's' : ''}`);
    }
    if (created || touched) {
        save();
        render();
    }
    return created;
}
// roda depois que a nuvem sincronizou (para não gerar com dados velhos) e de 30 em 30 min
(function agendarRecorrencia() {
    const tentar = () => {
        const nuvem = typeof KS !== 'undefined' && KS.token();
        if (nuvem && KS.status() !== 'ok')
            return setTimeout(tentar, 5000); // espera ficar "Salvo na nuvem"
        try {
            recorrenciaRun();
        }
        catch (e) {
            console.error('[recorrência]', e);
        }
    };
    document.addEventListener('DOMContentLoaded', () => setTimeout(tentar, 4000));
    setInterval(tentar, 30 * 60e3);
})();

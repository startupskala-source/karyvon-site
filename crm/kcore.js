'use strict';
const KCore = (() => {
    let w = null;
    const enc = new TextEncoder();
    const put = (s) => {
        const b = enc.encode(s);
        if (!w || b.length > w.in_max())
            return -1;
        new Uint8Array(w.memory.buffer).set(b, w.in_ptr());
        return b.length;
    };
    const ready = (async () => {
        try {
            const r = await fetch('kcore.wasm');
            if (!r.ok)
                throw new Error('kcore.wasm ' + r.status);
            const { instance } = await WebAssembly.instantiate(await r.arrayBuffer(), {});
            w = instance.exports;
            // confere o núcleo antes de confiar nele (valor de referência do CRC-16/CCITT-FALSE)
            if (w.crc16(put('123456789')) !== 0x29B1) {
                w = null;
                throw new Error('kcore: autoteste falhou');
            }
        }
        catch (e) {
            w = null;
            console.info('[kcore] usando a versão TypeScript:', e.message);
        }
        return !!w;
    })();
    return {
        ready,
        get native() { return !!w; },
        /** Matriz do QR (true = escuro), ou null se o núcleo C++ não estiver disponível. */
        qr(text) {
            const n = w ? put(text) : -1;
            if (!w || n < 0)
                return null;
            const size = w.qr_encode(n);
            if (!size)
                return null;
            const out = new Uint8Array(w.memory.buffer, w.out_ptr(), size * size);
            const m = [];
            for (let y = 0; y < size; y++) {
                const row = new Array(size);
                for (let x = 0; x < size; x++)
                    row[x] = out[y * size + x] === 1;
                m.push(row);
            }
            return m;
        },
        /** CRC-16 do BR Code em hexadecimal, ou null sem o núcleo C++. */
        crc16(text) {
            const n = w ? put(text) : -1;
            return w && n >= 0 ? w.crc16(n).toString(16).toUpperCase().padStart(4, '0') : null;
        },
    };
})();

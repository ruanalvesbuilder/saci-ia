import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buscarJson } from '../src/http.js';

const sequencia = (...status: number[]) => {
    let chamadas = 0;
    const f = (async () => new Response(JSON.stringify({ ok: true }), { status: status[chamadas++] ?? 200 })) as unknown as typeof fetch;
    return { f, chamadas: () => chamadas };
};

test('tenta de novo uma vez quando o serviço limita (429)', async () => {
    const s = sequencia(429, 200);
    assert.deepEqual(await buscarJson('https://x', { fetch: s.f, esperaLimiteMs: 1 }, 'não achei'), { ok: true });
    assert.equal(s.chamadas(), 2);
});

test('429 duas vezes vira mensagem clara', async () => {
    const s = sequencia(429, 429);
    await assert.rejects(buscarJson('https://x', { fetch: s.f, esperaLimiteMs: 1 }, 'não achei'), /Muitas consultas seguidas/);
    assert.equal(s.chamadas(), 2);
});

test('envia User-Agent (a BrasilAPI bloqueia CNPJ sem ele)', async () => {
    let recebido: Headers | undefined;
    const f = (async (_u: string, init: RequestInit) => {
        recebido = new Headers(init.headers);
        return new Response('{}', { status: 200 });
    }) as unknown as typeof fetch;
    await buscarJson('https://x', { fetch: f }, 'x');
    assert.match(recebido?.get('user-agent') ?? '', /^ferramentas-br\//);
    await buscarJson('https://x', { fetch: f, userAgent: 'minha-loja/1.0' }, 'x');
    assert.equal(recebido?.get('user-agent'), 'minha-loja/1.0');
});

test('404 e erro de rede', async () => {
    await assert.rejects(buscarJson('https://x', { fetch: sequencia(404).f }, 'não achei'), /não achei/);
    const falha = (async () => {
        throw new Error('rede');
    }) as unknown as typeof fetch;
    await assert.rejects(buscarJson('https://x', { fetch: falha }, 'x'), /indisponível/);
});

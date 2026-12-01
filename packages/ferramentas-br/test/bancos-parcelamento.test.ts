import { test } from 'node:test';
import assert from 'node:assert/strict';
import { consultarBanco } from '../src/bancos.js';
import { simularParcelamento } from '../src/parcelamento.js';

test('consulta banco e mapeia a resposta da BrasilAPI', async () => {
    let url = '';
    const f = (async (u: string) => {
        url = u;
        return new Response(JSON.stringify({ ispb: '00000000', name: 'BCO DO BRASIL S.A.', code: 1, fullName: 'Banco do Brasil S.A.' }), { status: 200 });
    }) as unknown as typeof fetch;
    const b = await consultarBanco('001', { fetch: f });
    assert.equal(url, 'https://brasilapi.com.br/api/banks/v1/1');
    assert.deepEqual(b, { codigo: 1, nome: 'BCO DO BRASIL S.A.', nomeCompleto: 'Banco do Brasil S.A.', ispb: '00000000' });
});

test('banco inexistente e código inválido', async () => {
    const f = (async () => new Response('{}', { status: 404 })) as unknown as typeof fetch;
    await assert.rejects(consultarBanco('999', { fetch: f }), /não encontrado/);
    await assert.rejects(consultarBanco('abcd'), /inválido/);
});

test('parcelamento pela tabela Price', () => {
    const p = simularParcelamento(1000, 12, 2);
    assert.equal(p.parcela, 94.56);
    assert.equal(p.total, 1134.72);
    assert.equal(p.juros, 134.72);
});

test('parcelamento sem juros e validações', () => {
    assert.equal(simularParcelamento(300, 3, 0).parcela, 100);
    assert.throws(() => simularParcelamento(0, 3, 1), /Valor inválido/);
    assert.throws(() => simularParcelamento(100, 0, 1), /parcelas/);
});

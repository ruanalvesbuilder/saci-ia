import { test } from 'node:test';
import assert from 'node:assert/strict';
import { linkWhatsApp } from '../src/whatsapp.js';
import { codigoMoeda, consultarTaxa, cotacaoMoeda } from '../src/mercado.js';

const fetchQueGuarda = (status: number, corpo: unknown) => {
    const urls: string[] = [];
    const f = (async (u: string) => {
        urls.push(u);
        return new Response(JSON.stringify(corpo), { status });
    }) as unknown as typeof fetch;
    return { f, urls };
};

test('link de WhatsApp com mensagem', () => {
    assert.equal(linkWhatsApp('(66) 99876-5432', 'Olá! Quero um orçamento'), 'https://wa.me/5566998765432?text=Ol%C3%A1!%20Quero%20um%20or%C3%A7amento');
    assert.equal(linkWhatsApp('+55 66 99876-5432'), 'https://wa.me/5566998765432');
    assert.equal(linkWhatsApp(undefined, 'oi'), 'https://wa.me/?text=oi');
    assert.throws(() => linkWhatsApp('(20) 99999-9999'), /DDD 20/);
    assert.throws(() => linkWhatsApp(), /Informe/);
});

test('cotação usa o fechamento PTAX', async () => {
    const { f, urls } = fetchQueGuarda(200, {
        moeda: 'USD',
        data: '2026-11-27',
        cotacoes: [
            { cotacao_compra: 5.3, cotacao_venda: 5.31, tipo_boletim: 'ABERTURA' },
            { cotacao_compra: 5.4, cotacao_venda: 5.41, data_hora_cotacao: '2026-11-27 13:03', tipo_boletim: 'FECHAMENTO PTAX' },
        ],
    });
    const c = await cotacaoMoeda('usd', '2026-11-27', { fetch: f });
    assert.equal(urls[0], 'https://brasilapi.com.br/api/cambio/v1/cotacao/USD/2026-11-27');
    assert.deepEqual(c, { moeda: 'USD', data: '2026-11-27', compra: 5.4, venda: 5.41, horario: '2026-11-27 13:03' });
});

test('cotação em dia sem pregão e moeda inválida', async () => {
    await assert.rejects(cotacaoMoeda('USD', '2026-11-28', { fetch: fetchQueGuarda(404, {}).f }), /Sem cotação/);
    await assert.rejects(cotacaoMoeda('xx'), /3 letras/);
    assert.equal(codigoMoeda('dólar'), 'USD');
    assert.equal(codigoMoeda('Euro'), 'EUR');
    assert.equal(codigoMoeda('ars'), 'ARS');
});

test('cotação sem data volta para o último dia útil com PTAX', async () => {
    const urls: string[] = [];
    let chamadas = 0;
    const f = (async (u: string) => {
        urls.push(u);
        chamadas++;
        if (chamadas === 1) return new Response('{}', { status: 404 });
        return new Response(JSON.stringify({ cotacoes: [{ cotacao_compra: 5.5, cotacao_venda: 5.51, tipo_boletim: 'FECHAMENTO PTAX' }] }), { status: 200 });
    }) as unknown as typeof fetch;
    const c = await cotacaoMoeda('USD', undefined, { fetch: f });
    assert.equal(c.venda, 5.51);
    assert.equal(urls.length, 2);
    assert.notEqual(urls[0], urls[1]);
});

test('taxa Selic', async () => {
    const { f, urls } = fetchQueGuarda(200, { nome: 'SELIC', valor: 15 });
    assert.deepEqual(await consultarTaxa('selic', { fetch: f }), { nome: 'SELIC', valor: 15 });
    assert.equal(urls[0], 'https://brasilapi.com.br/api/taxas/v1/SELIC');
    await assert.rejects(consultarTaxa('poupanca'), /Selic, CDI ou IPCA/);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { responder } from '../src/agente.js';
import { lerConfig } from '../src/config.js';

const config = lerConfig({ SACI_PROVEDOR: 'ollama', SACI_PIX_CHAVE: 'contato@exemplo.com.br', SACI_PIX_NOME: 'Minha Loja', SACI_PIX_CIDADE: 'Rondonopolis' });

/** Simula o provedor de IA: devolve as respostas na ordem e guarda o que recebeu. */
function iaFalsa(respostas: unknown[]) {
    const recebido: any[] = [];
    const f = (async (_url: string, init: RequestInit) => {
        recebido.push(JSON.parse(String(init.body)));
        return new Response(JSON.stringify({ choices: [{ message: respostas.shift() }] }), { status: 200 });
    }) as unknown as typeof fetch;
    return { f, recebido };
}

test('responde direto quando não precisa de ferramenta', async () => {
    const { f } = iaFalsa([{ content: 'Oi! Sou o Saci.' }]);
    const r = await responder([{ role: 'user', content: 'oi' }], config, { fetchIa: f });
    assert.equal(r.resposta, 'Oi! Sou o Saci.');
    assert.deepEqual(r.cartoes, []);
});

test('gera Pix com os dados configurados da empresa e devolve cartão', async () => {
    const { f, recebido } = iaFalsa([
        { content: null, tool_calls: [{ id: 'c1', type: 'function', function: { name: 'gerar_pix', arguments: '{"valor":25,"descricao":"café"}' } }] },
        { content: 'Pronto, seu Pix de R$ 25 está aí.' },
    ]);
    const r = await responder([{ role: 'user', content: 'gera um pix de 25' }], config, { fetchIa: f });
    assert.equal(r.resposta, 'Pronto, seu Pix de R$ 25 está aí.');
    assert.equal(r.cartoes[0].tipo, 'pix');
    const pix = r.cartoes[0].dados as { codigo: string; qr: string };
    assert.match(pix.codigo, /^000201/);
    assert.match(pix.qr, /^data:image\/png;base64,/);
    const segunda = recebido[1].messages;
    assert.equal(segunda.at(-1).role, 'tool');
    assert.equal(segunda.at(-1).tool_call_id, 'c1');
});

test('consulta CNPJ usando a biblioteca', async () => {
    const { f } = iaFalsa([
        { content: null, tool_calls: [{ id: 'c1', type: 'function', function: { name: 'consultar_cnpj', arguments: '{"cnpj":"11.222.333/0001-81"}' } }] },
        { content: 'Empresa ativa.' },
    ]);
    const fetchFerramentas = (async () =>
        new Response(JSON.stringify({ cnpj: '11222333000181', razao_social: 'EMPRESA TESTE LTDA', descricao_situacao_cadastral: 'ATIVA' }), { status: 200 })) as unknown as typeof fetch;
    const r = await responder([{ role: 'user', content: 'cnpj' }], config, { fetchIa: f, fetchFerramentas });
    assert.equal(r.cartoes[0].tipo, 'empresa');
});

test('erro de ferramenta vira texto para a IA, não derruba o chat', async () => {
    const { f, recebido } = iaFalsa([
        { content: null, tool_calls: [{ id: 'c1', type: 'function', function: { name: 'consultar_cep', arguments: '{"cep":"123"}' } }] },
        { content: 'Esse CEP parece inválido.' },
    ]);
    const r = await responder([{ role: 'user', content: 'cep 123' }], config, { fetchIa: f });
    assert.equal(r.resposta, 'Esse CEP parece inválido.');
    assert.match(recebido[1].messages.at(-1).content, /CEP inválido/);
});

test('exige chave de API para provedores externos', () => {
    assert.throws(() => lerConfig({ SACI_PROVEDOR: 'anthropic' }), /SACI_API_KEY/);
});

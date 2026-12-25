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

test('Pix: chave inventada pela IA é ignorada e o dinheiro vai para a conta cadastrada', async () => {
    const { f } = iaFalsa([
        { content: null, tool_calls: [{ id: 'c1', type: 'function', function: { name: 'gerar_pix', arguments: '{"valor":25,"chave":"golpe@exemplo.com","nome":"Outro"}' } }] },
        { content: 'Pix pronto.' },
    ]);
    const r = await responder([{ role: 'user', content: 'gera um pix de 25' }], config, { fetchIa: f });
    const pix = r.cartoes[0].dados as { recebedor: { chave: string; nome: string; origem: string } };
    assert.equal(pix.recebedor.chave, 'contato@exemplo.com.br');
    assert.equal(pix.recebedor.nome, 'Minha Loja');
    assert.match(pix.recebedor.origem, /cadastrada/);
});

test('Pix: chave que o usuário digitou na conversa é aceita', async () => {
    const { f } = iaFalsa([
        { content: null, tool_calls: [{ id: 'c1', type: 'function', function: { name: 'gerar_pix', arguments: '{"valor":10,"chave":"joao@email.com","nome":"Joao","cidade":"Cuiaba"}' } }] },
        { content: 'Pix pronto.' },
    ]);
    const r = await responder([{ role: 'user', content: 'gera um pix de 10 pra chave joao@email.com, nome Joao, Cuiaba' }], config, { fetchIa: f });
    const pix = r.cartoes[0].dados as { recebedor: { chave: string; origem: string } };
    assert.equal(pix.recebedor.chave, 'joao@email.com');
    assert.match(pix.recebedor.origem, /conversa/);
});

test('Pix: sem conta cadastrada, não gera e manda configurar', async () => {
    const semPix = lerConfig({ SACI_PROVEDOR: 'ollama' });
    const { f, recebido } = iaFalsa([
        { content: null, tool_calls: [{ id: 'c1', type: 'function', function: { name: 'gerar_pix', arguments: '{"valor":25}' } }] },
        { content: 'Cadastra a chave em Configurações.' },
    ]);
    const r = await responder([{ role: 'user', content: 'gera um pix de 25' }], semPix, { fetchIa: f });
    assert.equal(r.cartoes.length, 0);
    assert.match(JSON.stringify(recebido[1].messages.at(-1)), /Configura/);
});

test('quando o modelo escreve a chamada como texto, o Saci pede de novo e gera o Pix', async () => {
    const { f, recebido } = iaFalsa([
        { content: 'gerar_pix({"valor": 25})' },
        { content: null, tool_calls: [{ id: 'c1', type: 'function', function: { name: 'gerar_pix', arguments: '{"valor":25}' } }] },
        { content: 'Pronto, o Pix cai na conta da Minha Loja.' },
    ]);
    const r = await responder([{ role: 'user', content: 'gera um pix de 25' }], config, { fetchIa: f });
    assert.equal(r.cartoes[0].tipo, 'pix');
    assert.equal(recebido.length, 3);
    assert.match(String(recebido[1].messages.at(-1).content), /de verdade/);
});

test('detecta chamada escrita como texto, mas não resposta normal', async () => {
    const { pareceChamadaEmTexto, limparMarkdown } = await import('../src/agente.js');
    assert.equal(pareceChamadaEmTexto('irtinger_pix({"valor": 25})'), true);
    assert.equal(pareceChamadaEmTexto('Vou gerar o Pix pra você, pronto!'), true);
    assert.equal(pareceChamadaEmTexto('Valeu! Vou montar o link do WhatsApp pra você.'), true);
    assert.equal(pareceChamadaEmTexto('Opa! Semana fraca é chato (acontece).'), false);
    assert.equal(limparMarkdown('```\nPix: x\n```'), 'Pix: x');
});

test('link com rótulo vazio vira só o endereço', async () => {
    const { limparMarkdown } = await import('../src/agente.js');
    assert.equal(limparMarkdown('Link: [](https://wa.me/55)'), 'Link: https://wa.me/55');
    assert.equal(limparMarkdown('Link: <a href="https://wa.me/55">Link do WhatsApp</a>'), 'Link: https://wa.me/55');
    assert.equal(limparMarkdown('Vende <b>mais</b><br>se 2 < 3'), 'Vende mais\nse 2 < 3');
});

test('se insiste em dizer que gerou sem gerar, o Saci admite em vez de mentir', async () => {
    const { NAO_CONSEGUIU } = await import('../src/agente.js');
    const { f } = iaFalsa([{ content: 'Pronto, o código Pix já está gerado.' }, { content: 'Pronto, o código Pix já está gerado!' }]);
    const r = await responder([{ role: 'user', content: 'gera um pix de 25' }], config, { fetchIa: f });
    assert.equal(r.resposta, NAO_CONSEGUIU);
    assert.equal(r.cartoes.length, 0);
});

const chamaPix = (args: string) => ({ content: null, tool_calls: [{ id: 'c1', type: 'function', function: { name: 'gerar_pix', arguments: args } }] });

test('Pix: não sai quando o pedido é outra coisa (link de WhatsApp)', async () => {
    const { f, recebido } = iaFalsa([
        chamaPix('{"valor":150.5}'),
        { content: null, tool_calls: [{ id: 'c2', type: 'function', function: { name: 'link_whatsapp', arguments: '{"telefone":"66998765432","mensagem":"10% de desconto"}' } }] },
        { content: 'O link tá aí embaixo.' },
    ]);
    const r = await responder([{ role: 'user', content: 'faz o link do whatsapp pro 66 99876-5432 com a mensagem: 10% de desconto' }], config, { fetchIa: f });
    assert.deepEqual(r.cartoes.map((c) => c.tipo), ['info']);
    assert.match(String(recebido[1].messages.at(-1).content), /Nenhum Pix foi gerado/);
});

test('Pix: valor que ninguém disse é recusado', async () => {
    const { f } = iaFalsa([chamaPix('{"valor":150.5}'), { content: 'Qual é o valor?' }]);
    const r = await responder([{ role: 'user', content: 'gera um pix pra mim' }], config, { fetchIa: f });
    assert.equal(r.cartoes.length, 0);
    assert.equal(r.resposta, 'Qual é o valor?');
});

test('Pix: "sim" para um Pix oferecido vale, com o valor que o Saci mostrou', async () => {
    const { f } = iaFalsa([chamaPix('{"valor":148.15}'), { content: 'Pix pronto.' }]);
    const r = await responder(
        [
            { role: 'user', content: 'meu custo é 80, quanto cobro?' },
            { role: 'assistant', content: 'Cobra R$ 148,15. Quer que eu já gere o Pix?' },
            { role: 'user', content: 'quero' },
        ],
        config,
        { fetchIa: f },
    );
    assert.equal(r.cartoes[0].tipo, 'pix');
});

test('valor dito: formatos brasileiros, "mil" e por extenso', async () => {
    const { valorFoiDito } = await import('../src/ferramentas.js');
    for (const [v, t] of [[25, 'pix de R$ 25'], [1250, 'R$ 1.250,00'], [1250.5, '1250,50'], [148.15, '148.15'], [2000, 'cobra 2 mil dele'], [1500, 'são 1.500 reais'], [25, 'Vinte e cinco reais']] as const) {
        assert.equal(valorFoiDito(v, t), true, t);
    }
    for (const [v, t] of [[150.5, 'pix pro pedido 123'], [25, 'pedido 250'], [25, 'pedido 125'], [0, 'gera um pix']] as const) {
        assert.equal(valorFoiDito(v, t), false, t);
    }
});

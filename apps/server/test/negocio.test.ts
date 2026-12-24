import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFINICOES, executar } from '../src/ferramentas.js';
import { SISTEMA } from '../src/agente.js';
import { lerConfig } from '../src/config.js';

const config = lerConfig({ SACI_PROVEDOR: 'ollama' });
const json = async (nome: string, args: Record<string, unknown>, f?: typeof fetch) => JSON.parse((await executar(nome, args, config, f)).resultado);

test('chat tem 14 ferramentas', () => {
    assert.equal(DEFINICOES.length, 14);
});

test('calcular_preco: preço de venda e ponto de equilíbrio', async () => {
    assert.equal((await json('calcular_preco', { acao: 'preco', custo: 80, margem: 40 })).preco, 133.33);
    assert.equal((await json('calcular_preco', { acao: 'equilibrio', custos_fixos: 5000, preco_unitario: 50, custo_variavel: 30 })).unidades, 250);
});

test('calcular_trabalhista: 13º e férias', async () => {
    assert.equal((await json('calcular_trabalhista', { tipo: 'decimo_terceiro', salario: 3000, meses: 5 })).bruto, 1250);
    assert.equal((await json('calcular_trabalhista', { tipo: 'ferias', salario: 3000 })).bruto, 4000);
});

test('link_whatsapp e indicadores', async () => {
    assert.equal((await json('link_whatsapp', { telefone: '66998765432', mensagem: 'oi' })).link, 'https://wa.me/5566998765432?text=oi');
    const f = (async () => new Response(JSON.stringify({ nome: 'CDI', valor: 14.9 }), { status: 200 })) as unknown as typeof fetch;
    assert.deepEqual(await json('indicadores', { tipo: 'cdi' }, f), { nome: 'CDI', valor: 14.9 });
});

test('personalidade v1 no prompt de sistema', () => {
    assert.match(SISTEMA, /Você é o Saci/);
    assert.match(SISTEMA, /nunca movimenta dinheiro/);
    assert.match(SISTEMA, /Não finja ser humano/);
});

test('limpa markdown da resposta da IA', async () => {
    const { limparMarkdown } = await import('../src/agente.js');
    assert.equal(limparMarkdown('Aqui: ![Link](https://wa.me/55?text=oi)'), 'Aqui: https://wa.me/55?text=oi');
    assert.equal(limparMarkdown('É o **Banco do Brasil**.'), 'É o Banco do Brasil.');
    assert.equal(limparMarkdown('## Título\nVeja [o site](https://x.com)'), 'Título\nVeja o site: https://x.com');
});

test('apaga link inventado e mantém link que veio da ferramenta', async () => {
    const { removerLinksInventados } = await import('../src/agente.js');
    const fontes = '{"link":"https://wa.me/5566998765432?text=oi"}';
    assert.equal(removerLinksInventados('Seu QR: https://example.com/qr.png\nPronto.', fontes), 'Seu QR:\nPronto.');
    assert.equal(removerLinksInventados('Abra https://wa.me/5566998765432?text=oi', fontes), 'Abra https://wa.me/5566998765432?text=oi');
});

test('link entre < > que veio da ferramenta fica sem os sinais', async () => {
    const { removerLinksInventados } = await import('../src/agente.js');
    const fontes = '{"link":"https://wa.me/5566998765432?text=oi"}';
    assert.equal(removerLinksInventados('Link: <https://wa.me/5566998765432?text=oi>', fontes), 'Link: https://wa.me/5566998765432?text=oi');
    assert.equal(removerLinksInventados('Link: <https://inventado.com/x>', fontes), 'Link:');
});

test('personalidade v2: fala como sócio, sem frases de robô', async () => {
    const { SISTEMA, tirarJeitoDeRobo } = await import('../src/agente.js');
    assert.match(SISTEMA, /PENSAR COMO SÓCIO/);
    assert.match(SISTEMA, /WhatsApp/);
    assert.equal(tirarJeitoDeRobo('Claro! o preço fica em R$ 12,00.'), 'O preço fica em R$ 12,00.');
    assert.equal(tirarJeitoDeRobo('Certamente, vou gerar.'), 'Vou gerar.');
    assert.equal(tirarJeitoDeRobo('Ótimo! O Pix tá pronto.'), 'O Pix tá pronto.');
    assert.equal(tirarJeitoDeRobo('Pronto, Pix gerado.\nEspero ter ajudado! 😊'), 'Pronto, Pix gerado.');
    assert.equal(tirarJeitoDeRobo('A empresa tá ativa.\n\nSe precisar de mais alguma informação, fala logo!'), 'A empresa tá ativa.');
    assert.equal(tirarJeitoDeRobo('Claramente dá lucro.'), 'Claramente dá lucro.');
    assert.equal(tirarJeitoDeRobo('Opa! Bora lá.'), 'Opa! Bora lá.');
});

test('tira marcador técnico que o modelo escreve no lugar do QR', async () => {
    const { tirarJeitoDeRobo } = await import('../src/agente.js');
    assert.equal(tirarJeitoDeRobo('Fechou! O Pix tá aí embaixo:\n\npix_qr_code\n\nSó mandar.'), 'Fechou! O Pix tá aí embaixo:\n\nSó mandar.');
    assert.equal(tirarJeitoDeRobo('Use o e_mail certo.'), 'Use o e_mail certo.');
});

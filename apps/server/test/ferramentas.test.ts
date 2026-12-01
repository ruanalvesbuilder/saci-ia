import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFINICOES, executar } from '../src/ferramentas.js';
import { lerConfig } from '../src/config.js';

const config = lerConfig({ SACI_PROVEDOR: 'ollama' });
const json = async (nome: string, args: Record<string, unknown>, f?: typeof fetch) => JSON.parse((await executar(nome, args, config, f)).resultado);

test('todas as ferramentas declaradas têm nome único', () => {
    const nomes = DEFINICOES.map((d) => d.function.name);
    assert.equal(new Set(nomes).size, nomes.length);
    assert.equal(nomes.length, 10);
});

test('validar_documento: CPF, placa e telefone', async () => {
    assert.deepEqual(await json('validar_documento', { tipo: 'cpf', valor: '52998224725' }), { tipo: 'cpf', valido: true, formatado: '529.982.247-25' });
    assert.equal((await json('validar_documento', { tipo: 'placa', valor: 'ABC1234' })).mercosul, 'ABC1C34');
    const tel = await json('validar_documento', { tipo: 'telefone', valor: '(20) 99999-9999' });
    assert.equal(tel.valido, false);
    assert.match(tel.motivo, /DDD 20/);
});

test('feriados e dias úteis', async () => {
    assert.equal((await json('feriados_nacionais', { ano: 2026 })).feriados.length, 13);
    assert.equal((await json('dias_uteis', { acao: 'somar', data: '2026-12-23', dias: 2 })).resultado, '2026-12-28');
    assert.equal((await json('dias_uteis', { acao: 'verificar', data: '2026-12-25' })).feriado.nome, 'Natal');
});

test('extenso, parcelamento e banco', async () => {
    assert.equal((await json('valor_por_extenso', { valor: 2500 })).extenso, 'dois mil e quinhentos reais');
    assert.equal((await json('simular_parcelamento', { valor: 1000, parcelas: 12, taxa_mensal: 2 })).parcela, 94.56);
    const f = (async () => new Response(JSON.stringify({ ispb: '60746948', name: 'BCO BRADESCO S.A.', code: 237, fullName: 'Banco Bradesco S.A.' }), { status: 200 })) as unknown as typeof fetch;
    assert.equal((await json('consultar_banco', { codigo: '237' }, f)).nome, 'BCO BRADESCO S.A.');
});

test('erro da ferramenta volta como texto para a IA, sem derrubar o chat', async () => {
    const r = await executar('ler_boleto', { linha: '123' }, config);
    assert.match(r.resultado, /^Erro: Boleto inválido/);
});

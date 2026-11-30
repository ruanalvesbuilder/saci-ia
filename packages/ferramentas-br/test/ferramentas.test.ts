import { test } from 'node:test';
import assert from 'node:assert/strict';
import { consultarCep, consultarCnpj, crc16, formatarCnpj, gerarPix, validarCep, validarCnpj } from '../src/index.js';

const fetchFalso = (status: number, corpo: unknown) =>
    (async () => new Response(JSON.stringify(corpo), { status })) as unknown as typeof fetch;

test('valida CNPJ numérico', () => {
    assert.equal(validarCnpj('11.222.333/0001-81'), true);
    assert.equal(validarCnpj('11.222.333/0001-82'), false);
    assert.equal(validarCnpj('00000000000000'), false);
    assert.equal(validarCnpj('123'), false);
});

test('valida CNPJ alfanumérico (exemplo da Receita Federal)', () => {
    assert.equal(validarCnpj('12.ABC.345/01DE-35'), true);
    assert.equal(validarCnpj('12.ABC.345/01DE-36'), false);
});

test('formata CNPJ', () => {
    assert.equal(formatarCnpj('11222333000181'), '11.222.333/0001-81');
});

test('valida CEP', () => {
    assert.equal(validarCep('78700-000'), true);
    assert.equal(validarCep('7870'), false);
});

test('Pix reproduz o exemplo do manual do Banco Central', () => {
    const esperado =
        '00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***63041D3D';
    assert.equal(gerarPix({ chave: '123e4567-e12b-12d1-a456-426655440000', nome: 'Fulano de Tal', cidade: 'BRASILIA' }), esperado);
});

test('Pix com valor, descrição e acentos', () => {
    const codigo = gerarPix({ chave: 'contato@exemplo.com.br', nome: 'João Açaí', cidade: 'Rondonópolis', valor: 25, descricao: 'Café' });
    assert.match(codigo, /540525\.00/);
    assert.match(codigo, /5909Joao Acai/);
    assert.match(codigo, /6012Rondonopolis/);
    assert.equal(codigo.slice(-4), crc16(codigo.slice(0, -4)));
});

test('Pix rejeita valor inválido', () => {
    assert.throws(() => gerarPix({ chave: 'x', nome: 'A', cidade: 'B', valor: -1 }));
});

test('consulta CNPJ com resposta mapeada', async () => {
    const empresa = await consultarCnpj('11.222.333/0001-81', {
        fetch: fetchFalso(200, {
            cnpj: '11222333000181', razao_social: 'EMPRESA TESTE LTDA', nome_fantasia: '', descricao_situacao_cadastral: 'ATIVA',
            logradouro: 'RUA A', numero: '10', bairro: 'CENTRO', municipio: 'RONDONOPOLIS', uf: 'MT', cep: '78700000',
        }),
    });
    assert.equal(empresa.razaoSocial, 'EMPRESA TESTE LTDA');
    assert.equal(empresa.nomeFantasia, null);
    assert.equal(empresa.situacao, 'ATIVA');
    assert.match(empresa.endereco, /RONDONOPOLIS\/MT/);
});

test('consulta CNPJ inválido nem chama a rede', async () => {
    await assert.rejects(consultarCnpj('123', { fetch: fetchFalso(500, {}) }), /CNPJ inválido/);
});

test('consulta CEP e trata 404', async () => {
    const e = await consultarCep('78700000', { fetch: fetchFalso(200, { cep: '78700000', city: 'Rondonópolis', state: 'MT' }) });
    assert.deepEqual(e, { cep: '78700-000', logradouro: null, bairro: null, cidade: 'Rondonópolis', uf: 'MT' });
    await assert.rejects(consultarCep('00000000', { fetch: fetchFalso(404, {}) }), /não encontrado/);
});

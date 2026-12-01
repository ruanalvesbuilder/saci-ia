import { test } from 'node:test';
import assert from 'node:assert/strict';
import { consultarCnpj } from '../src/cnpj.js';

const resposta = (extra: Record<string, unknown>) =>
    (async () =>
        new Response(JSON.stringify({ cnpj: '11222333000181', razao_social: 'EMPRESA TESTE LTDA', ...extra }), { status: 200 })) as unknown as typeof fetch;

test('CNPJ traz sócios, Simples, MEI, porte e capital social', async () => {
    const e = await consultarCnpj('11.222.333/0001-81', {
        fetch: resposta({
            porte: 'MICRO EMPRESA',
            capital_social: 50000,
            opcao_pelo_simples: true,
            opcao_pelo_mei: false,
            qsa: [{ nome_socio: 'MARIA DA SILVA', qualificacao_socio: 'Sócio-Administrador', data_entrada_sociedade: '2015-03-10' }],
        }),
    });
    assert.equal(e.simples, true);
    assert.equal(e.mei, false);
    assert.equal(e.porte, 'MICRO EMPRESA');
    assert.equal(e.capitalSocial, 50000);
    assert.deepEqual(e.socios, [{ nome: 'MARIA DA SILVA', qualificacao: 'Sócio-Administrador', desde: '2015-03-10' }]);
});

test('CNPJ sem esses campos devolve nulos e lista vazia', async () => {
    const e = await consultarCnpj('11.222.333/0001-81', { fetch: resposta({}) });
    assert.equal(e.simples, null);
    assert.equal(e.porte, null);
    assert.deepEqual(e.socios, []);
});

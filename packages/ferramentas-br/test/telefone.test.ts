import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analisarTelefone, ufDoDdd, validarTelefone } from '../src/telefone.js';

test('celular com +55 e máscara', () => {
    const t = analisarTelefone('+55 (66) 99876-5432');
    assert.equal(t.tipo, 'celular');
    assert.equal(t.uf, 'MT');
    assert.equal(t.formatado, '(66) 99876-5432');
    assert.equal(t.e164, '+5566998765432');
});

test('telefone fixo', () => {
    const t = analisarTelefone('11 3456-7890');
    assert.equal(t.tipo, 'fixo');
    assert.equal(t.uf, 'SP');
    assert.equal(t.formatado, '(11) 3456-7890');
});

test('DDD para UF', () => {
    assert.equal(ufDoDdd('61'), 'DF');
    assert.equal(ufDoDdd(99), 'MA');
    assert.equal(ufDoDdd('20'), null);
});

test('rejeita DDD inexistente, sem DDD e celular sem o 9', () => {
    assert.equal(validarTelefone('(20) 99999-9999'), false);
    assert.equal(validarTelefone('99999-9999'), false);
    assert.equal(validarTelefone('(66) 8999-9999'), false);
    assert.throws(() => analisarTelefone('(23) 3456-7890'), /DDD 23/);
});

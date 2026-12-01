import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analisarPlaca, validarPlaca } from '../src/placa.js';

test('converte placa antiga para Mercosul', () => {
    const p = analisarPlaca('abc-1234');
    assert.equal(p.formato, 'antiga');
    assert.equal(p.mercosul, 'ABC1C34');
});

test('converte Mercosul para antiga quando possível', () => {
    assert.equal(analisarPlaca('ABC1C34').antiga, 'ABC1234');
    assert.equal(analisarPlaca('BRA2E19').antiga, 'BRA2419');
    assert.equal(analisarPlaca('BRA2Z19').antiga, null);
});

test('rejeita formatos inválidos', () => {
    assert.equal(validarPlaca('AB12345'), false);
    assert.equal(validarPlaca('ABCD123'), false);
    assert.equal(validarPlaca(''), false);
});

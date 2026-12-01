import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatarCpf, validarCpf } from '../src/cpf.js';

test('valida CPF com e sem máscara', () => {
    assert.equal(validarCpf('529.982.247-25'), true);
    assert.equal(validarCpf('52998224725'), true);
});

test('rejeita CPF com dígito errado, tamanho errado ou repetido', () => {
    assert.equal(validarCpf('529.982.247-26'), false);
    assert.equal(validarCpf('5299822472'), false);
    assert.equal(validarCpf('111.111.111-11'), false);
    assert.equal(validarCpf(''), false);
});

test('formata CPF', () => {
    assert.equal(formatarCpf('52998224725'), '529.982.247-25');
    assert.throws(() => formatarCpf('123'), /11 dígitos/);
});

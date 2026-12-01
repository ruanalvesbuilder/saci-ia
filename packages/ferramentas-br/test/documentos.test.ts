import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analisarTituloEleitor, validarPis, validarRenavam, validarTituloEleitor } from '../src/documentos.js';

// Dígitos calculados à mão a partir dos pesos oficiais de cada documento.

test('RENAVAM', () => {
    assert.equal(validarRenavam('06396452506'), true);
    assert.equal(validarRenavam('6396452506'), true); // RENAVAM antigo, sem o zero à esquerda
    assert.equal(validarRenavam('06396452507'), false);
    assert.equal(validarRenavam('11111111111'), false);
});

test('PIS/PASEP', () => {
    assert.equal(validarPis('120.54888.73-9'), true);
    assert.equal(validarPis('12054888738'), false);
    assert.equal(validarPis('123'), false);
});

test('título de eleitor informa a UF', () => {
    assert.deepEqual(analisarTituloEleitor('1023 4567 0680'), { valido: true, uf: 'PR' });
    assert.equal(validarTituloEleitor('102345670681'), false);
    assert.equal(validarTituloEleitor('102345679980'), false); // UF 99 não existe
});

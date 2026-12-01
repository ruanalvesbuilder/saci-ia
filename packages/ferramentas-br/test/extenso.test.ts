import { test } from 'node:test';
import assert from 'node:assert/strict';
import { numeroPorExtenso, valorPorExtenso } from '../src/extenso.js';

test('números por extenso', () => {
    assert.equal(numeroPorExtenso(0), 'zero');
    assert.equal(numeroPorExtenso(100), 'cem');
    assert.equal(numeroPorExtenso(101), 'cento e um');
    assert.equal(numeroPorExtenso(1500), 'mil e quinhentos');
    assert.equal(numeroPorExtenso(2345), 'dois mil trezentos e quarenta e cinco');
    assert.equal(numeroPorExtenso(1_200_000), 'um milhão e duzentos mil');
    assert.equal(numeroPorExtenso(3_000_000_000), 'três bilhões');
});

test('valores em reais', () => {
    assert.equal(valorPorExtenso(1), 'um real');
    assert.equal(valorPorExtenso(0.01), 'um centavo');
    assert.equal(valorPorExtenso(0), 'zero reais');
    assert.equal(valorPorExtenso(2500), 'dois mil e quinhentos reais');
    assert.equal(valorPorExtenso(1234.56), 'mil duzentos e trinta e quatro reais e cinquenta e seis centavos');
    assert.equal(valorPorExtenso(1_000_000), 'um milhão de reais');
});

test('recusa valores inválidos', () => {
    assert.throws(() => valorPorExtenso(-1), /Valor inválido/);
    assert.throws(() => numeroPorExtenso(1.5), /inteiro/);
});

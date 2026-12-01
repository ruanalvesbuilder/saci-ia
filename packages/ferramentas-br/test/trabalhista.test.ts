import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decimoTerceiro, ferias } from '../src/trabalhista.js';

test('13º integral e proporcional', () => {
    assert.deepEqual(decimoTerceiro(3000), { meses: 12, bruto: 3000, primeiraParcela: 1500, segundaParcelaBruta: 1500 });
    assert.equal(decimoTerceiro(3000, 5).bruto, 1250);
    assert.throws(() => decimoTerceiro(3000, 13), /1 a 12/);
});

test('férias com um terço', () => {
    const f = ferias(3000);
    assert.equal(f.valorDias, 3000);
    assert.equal(f.tercoConstitucional, 1000);
    assert.equal(f.bruto, 4000);
});

test('férias vendendo 10 dias', () => {
    const f = ferias(3000, 20, 10);
    assert.equal(f.valorDias, 2000);
    assert.equal(f.tercoConstitucional, 666.67);
    assert.equal(f.abono, 1333.33);
    assert.equal(f.bruto, 4000);
    assert.throws(() => ferias(3000, 25, 10), /não podem passar de 30/);
});

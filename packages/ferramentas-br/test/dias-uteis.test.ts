import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contarDiasUteis, ehDiaUtil, proximoDiaUtil, somarDiasUteis } from '../src/dias-uteis.js';

test('fim de semana e feriado não são dias úteis; Carnaval é', () => {
    assert.equal(ehDiaUtil('2026-11-28'), false); // sábado
    assert.equal(ehDiaUtil('2026-04-03'), false); // Sexta-feira Santa
    assert.equal(ehDiaUtil('2026-02-17'), true); // Carnaval é ponto facultativo
    assert.equal(ehDiaUtil('2026-11-30'), true);
});

test('próximo dia útil pula fim de semana e feriado', () => {
    assert.equal(proximoDiaUtil('2026-04-03'), '2026-04-06');
    assert.equal(proximoDiaUtil('2026-11-30'), '2026-11-30');
});

test('soma e subtrai dias úteis', () => {
    assert.equal(somarDiasUteis('2026-12-23', 2), '2026-12-28'); // pula Natal e fim de semana
    assert.equal(somarDiasUteis('2026-12-28', -2), '2026-12-23');
    assert.equal(somarDiasUteis('2026-12-23', 0), '2026-12-23');
});

test('conta dias úteis entre datas', () => {
    assert.equal(contarDiasUteis('2026-12-01', '2026-12-31'), 21);
    assert.equal(contarDiasUteis('2026-12-31', '2026-12-01'), -21);
});

test('recusa data inexistente', () => {
    assert.throws(() => ehDiaUtil('2026-02-30'), /não existe/);
    assert.throws(() => ehDiaUtil('30/11/2026'), /AAAA-MM-DD/);
});

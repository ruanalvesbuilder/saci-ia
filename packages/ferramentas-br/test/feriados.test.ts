import { test } from 'node:test';
import assert from 'node:assert/strict';
import { feriadoNaData, feriadosNacionais, pascoa } from '../src/feriados.js';

test('calcula a Páscoa', () => {
    assert.equal(pascoa(2024).toISOString().slice(0, 10), '2024-03-31');
    assert.equal(pascoa(2025).toISOString().slice(0, 10), '2025-04-20');
    assert.equal(pascoa(2026).toISOString().slice(0, 10), '2026-04-05');
});

test('lista feriados de 2026 em ordem, com móveis corretos', () => {
    const f = feriadosNacionais(2026);
    assert.equal(f[0].data, '2026-01-01');
    assert.deepEqual(
        f.filter((x) => x.tipo === 'facultativo').map((x) => x.data),
        ['2026-02-16', '2026-02-17', '2026-06-04'],
    );
    assert.equal(f.find((x) => x.nome === 'Sexta-feira Santa')?.data, '2026-04-03');
    assert.equal(f.length, 13);
});

test('Consciência Negra só a partir de 2024', () => {
    assert.ok(feriadoNaData('2024-11-20'));
    assert.equal(feriadosNacionais(2023).some((x) => x.data === '2023-11-20'), false);
});

test('feriadoNaData devolve null em dia comum e recusa ano absurdo', () => {
    assert.equal(feriadoNaData('2026-03-10'), null);
    assert.equal(feriadoNaData('2026-12-25')?.nome, 'Natal');
    assert.throws(() => feriadosNacionais(10), /Ano inválido/);
});

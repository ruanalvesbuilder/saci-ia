import { test } from 'node:test';
import assert from 'node:assert/strict';
import { codigoBarrasParaLinha, lerBoleto, modulo10, modulo11Boleto, montarCodigoBarras } from '../src/boleto.js';

// Banco do Brasil (001), moeda 9, fator 1100, R$ 150,50 e campo livre fictício.
const codigo = montarCodigoBarras('0019' + '1100' + '0000015050' + '0000001234567890123456717');
const linha = codigoBarrasParaLinha(codigo);
const hoje = new Date(Date.UTC(2026, 10, 30));

test('módulos 10 e 11 com valores calculados à mão', () => {
    assert.equal(modulo10('001900000'), 9); // da direita: 9×1 + 1×2 = 11 → 10 - 1 = 9
    assert.equal(modulo11Boleto('0'.repeat(43)), 1);
});

test('lê a linha digitável: banco, valor e vencimento no ciclo novo', () => {
    const b = lerBoleto(linha, hoje);
    assert.equal(b.banco, '001');
    assert.equal(b.valor, 150.5);
    assert.equal(b.vencimento, '2025-06-02'); // 22/02/2025 + 100 dias
    assert.equal(b.codigoBarras, codigo);
    assert.equal(b.linhaDigitavel.length, 47);
});

test('aceita o código de barras e a linha com pontos e espaços', () => {
    assert.equal(lerBoleto(codigo, hoje).valor, 150.5);
    const formatada = `${linha.slice(0, 5)}.${linha.slice(5, 10)} ${linha.slice(10, 15)}.${linha.slice(15, 21)}`+ linha.slice(21);
    assert.equal(lerBoleto(formatada, hoje).banco, '001');
});

test('detecta dígito errado', () => {
    const errada = linha.slice(0, 5) + ((Number(linha[5]) + 1) % 10) + linha.slice(6);
    assert.throws(() => lerBoleto(errada, hoje), /campo 1/);
    const codigoErrado = codigo.slice(0, 4) + ((Number(codigo[4]) + 1) % 10) + codigo.slice(5);
    assert.throws(() => lerBoleto(codigoErrado, hoje), /dígito geral/);
});

test('recusa arrecadação e tamanho errado', () => {
    assert.throws(() => lerBoleto('8'.repeat(48)), /arrecadação/);
    assert.throws(() => lerBoleto('123'), /47 dígitos/);
});

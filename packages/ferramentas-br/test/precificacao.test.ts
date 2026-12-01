import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pontoDeEquilibrio, precoDeVenda } from '../src/precificacao.js';

test('preço de venda com margem sobre o preço', () => {
    const p = precoDeVenda(80, 40);
    assert.equal(p.preco, 133.33);
    assert.equal(p.lucro, 53.33);
    assert.equal(p.markup, 1.67);
});

test('preço de venda com margem e imposto do Simples', () => {
    const p = precoDeVenda(100, 30, 6);
    assert.equal(p.preco, 156.25); // 100 ÷ 0,64
    assert.equal(p.imposto, 9.38);
    assert.equal(p.lucro, 46.88);
});

test('preço recusa margem impossível', () => {
    assert.throws(() => precoDeVenda(100, 60, 40), /menos de 100%/);
    assert.throws(() => precoDeVenda(0, 10), /Custo inválido/);
});

test('ponto de equilíbrio', () => {
    const p = pontoDeEquilibrio(5000, 50, 30);
    assert.deepEqual(p, { unidades: 250, faturamento: 12500, margemContribuicao: 20 });
    assert.equal(pontoDeEquilibrio(1000, 30, 0).unidades, 34); // arredonda para cima
    assert.throws(() => pontoDeEquilibrio(1000, 20, 25), /maior que o custo variável/);
});

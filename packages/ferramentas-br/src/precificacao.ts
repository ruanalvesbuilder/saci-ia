import { centavos } from './util.js';

export interface PrecoDeVenda {
    custo: number;
    preco: number;
    lucro: number;
    imposto: number;
    /** Quanto o preço é maior que o custo, em vezes (ex.: 1.8). */
    markup: number;
    margemPercentual: number;
    impostoPercentual: number;
}

function percentual(nome: string, v: number): number {
    if (!Number.isFinite(v) || v < 0 || v >= 100) throw new Error(`${nome} inválido: use um percentual de 0 a 99.`);
    return v / 100;
}

/**
 * Preço de venda pelo custo, com margem e imposto calculados SOBRE O PREÇO (como o comércio pensa):
 * preço = custo ÷ (1 − margem − imposto).
 */
export function precoDeVenda(custo: number, margemPercentual: number, impostoPercentual = 0): PrecoDeVenda {
    if (!Number.isFinite(custo) || custo <= 0) throw new Error('Custo inválido: use um valor maior que zero.');
    const m = percentual('Margem', margemPercentual);
    const i = percentual('Imposto', impostoPercentual);
    if (m + i >= 1) throw new Error('Margem mais imposto precisam somar menos de 100%.');
    const preco = centavos(custo / (1 - m - i));
    return {
        custo,
        preco,
        lucro: centavos(preco * m),
        imposto: centavos(preco * i),
        markup: Math.round((preco / custo) * 100) / 100,
        margemPercentual,
        impostoPercentual,
    };
}

export interface PontoDeEquilibrio {
    /** Unidades que precisam ser vendidas no período para empatar. */
    unidades: number;
    /** Faturamento que empata os custos. */
    faturamento: number;
    margemContribuicao: number;
}

/** Quantas unidades vender para pagar os custos fixos do período. */
export function pontoDeEquilibrio(custosFixos: number, precoUnitario: number, custoVariavelUnitario: number): PontoDeEquilibrio {
    if (!Number.isFinite(custosFixos) || custosFixos < 0) throw new Error('Custos fixos inválidos.');
    const margem = precoUnitario - custoVariavelUnitario;
    if (!Number.isFinite(margem) || margem <= 0) throw new Error('O preço precisa ser maior que o custo variável de cada unidade.');
    const unidades = Math.ceil(custosFixos / margem);
    return { unidades, faturamento: centavos(unidades * precoUnitario), margemContribuicao: centavos(margem) };
}

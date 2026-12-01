import { centavos } from './util.js';

export interface Parcelamento {
    parcelas: number;
    parcela: number;
    total: number;
    juros: number;
    taxaMensal: number;
}

/** Simula parcelamento pela tabela Price (parcelas iguais, juros compostos). Taxa em % ao mês. */
export function simularParcelamento(valor: number, parcelas: number, taxaMensal: number): Parcelamento {
    if (!Number.isFinite(valor) || valor <= 0) throw new Error('Valor inválido: use um número maior que zero.');
    if (!Number.isInteger(parcelas) || parcelas < 1 || parcelas > 480) throw new Error('Número de parcelas inválido (1 a 480).');
    if (!Number.isFinite(taxaMensal) || taxaMensal < 0 || taxaMensal > 100) throw new Error('Taxa inválida: use % ao mês entre 0 e 100.');
    const i = taxaMensal / 100;
    const bruta = i === 0 ? valor / parcelas : (valor * i) / (1 - (1 + i) ** -parcelas);
    const parcela = centavos(bruta);
    const total = centavos(parcela * parcelas);
    return { parcelas, parcela, total, juros: centavos(total - valor), taxaMensal };
}

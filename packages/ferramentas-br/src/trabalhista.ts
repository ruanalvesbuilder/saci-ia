import { centavos } from './util.js';

function salarioValido(salario: number): void {
    if (!Number.isFinite(salario) || salario <= 0) throw new Error('Salário inválido: use um valor maior que zero.');
}

export interface DecimoTerceiro {
    meses: number;
    bruto: number;
    primeiraParcela: number;
    segundaParcelaBruta: number;
}

/**
 * 13º salário bruto proporcional (Lei 4.090/1962): salário ÷ 12 × meses trabalhados
 * (conta o mês com 15 dias ou mais). Os descontos de INSS e IR saem da segunda parcela e não entram aqui.
 */
export function decimoTerceiro(salario: number, meses = 12): DecimoTerceiro {
    salarioValido(salario);
    if (!Number.isInteger(meses) || meses < 1 || meses > 12) throw new Error('Meses trabalhados: use de 1 a 12.');
    const bruto = centavos((salario / 12) * meses);
    const primeiraParcela = centavos(bruto / 2);
    return { meses, bruto, primeiraParcela, segundaParcelaBruta: centavos(bruto - primeiraParcela) };
}

export interface Ferias {
    dias: number;
    valorDias: number;
    tercoConstitucional: number;
    /** Abono pecuniário: dias vendidos (até 10, art. 143 da CLT), já com o terço correspondente. */
    abono: number;
    bruto: number;
}

/**
 * Férias brutas: dias de descanso + 1/3 constitucional (CF art. 7º, XVII).
 * `diasVendidos` (até 10) entra como abono pecuniário, com o terço correspondente.
 * Não calcula INSS, IR nem médias de horas extras e comissões.
 */
export function ferias(salario: number, dias = 30, diasVendidos = 0): Ferias {
    salarioValido(salario);
    if (!Number.isInteger(diasVendidos) || diasVendidos < 0 || diasVendidos > 10) throw new Error('Dias vendidos: use de 0 a 10.');
    if (!Number.isInteger(dias) || dias < 1 || dias + diasVendidos > 30) throw new Error('Dias de férias mais dias vendidos não podem passar de 30.');
    const diaria = salario / 30;
    const valorDias = centavos(diaria * dias);
    const tercoConstitucional = centavos(valorDias / 3);
    const abono = centavos(diaria * diasVendidos * (4 / 3));
    return { dias, valorDias, tercoConstitucional, abono, bruto: centavos(valorDias + tercoConstitucional + abono) };
}

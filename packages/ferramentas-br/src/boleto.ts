import { isoData, somarDias, somenteDigitos } from './util.js';

export interface Boleto {
    banco: string;
    valor: number | null;
    vencimento: string | null;
    codigoBarras: string;
    linhaDigitavel: string;
}

/** Módulo 10 dos campos da linha digitável (pesos 2 e 1 da direita para a esquerda). */
export function modulo10(numero: string): number {
    let soma = 0;
    let peso = 2;
    for (let i = numero.length - 1; i >= 0; i--) {
        const p = Number(numero[i]) * peso;
        soma += p > 9 ? p - 9 : p;
        peso = peso === 2 ? 1 : 2;
    }
    return (10 - (soma % 10)) % 10;
}

/** Módulo 11 do dígito geral do código de barras (pesos 2 a 9). Resultado 0, 10 ou 11 vira 1. */
export function modulo11Boleto(numero: string): number {
    let soma = 0;
    let peso = 2;
    for (let i = numero.length - 1; i >= 0; i--) {
        soma += Number(numero[i]) * peso;
        peso = peso === 9 ? 2 : peso + 1;
    }
    const dv = 11 - (soma % 11);
    return dv === 0 || dv === 10 || dv === 11 ? 1 : dv;
}

/** Monta o código de barras (44 dígitos) com o dígito geral calculado. Recebe os 43 dígitos sem o DV. */
export function montarCodigoBarras(semDv: string): string {
    const d = somenteDigitos(semDv);
    if (d.length !== 43) throw new Error('Informe os 43 dígitos do código de barras sem o dígito geral.');
    return d.slice(0, 4) + modulo11Boleto(d) + d.slice(4);
}

/** Converte código de barras (44) em linha digitável (47). */
export function codigoBarrasParaLinha(codigo: string): string {
    const c = somenteDigitos(codigo);
    if (c.length !== 44) throw new Error('Código de barras deve ter 44 dígitos.');
    const campo1 = c.slice(0, 4) + c.slice(19, 24);
    const campo2 = c.slice(24, 34);
    const campo3 = c.slice(34, 44);
    return campo1 + modulo10(campo1) + campo2 + modulo10(campo2) + campo3 + modulo10(campo3) + c[4] + c.slice(5, 19);
}

function linhaParaCodigo(linha: string): string {
    const campos = [linha.slice(0, 10), linha.slice(10, 21), linha.slice(21, 32)];
    campos.forEach((campo, i) => {
        if (modulo10(campo.slice(0, -1)) !== Number(campo.at(-1))) throw new Error(`Boleto inválido: dígito do campo ${i + 1} não confere.`);
    });
    return linha.slice(0, 4) + linha[32] + linha.slice(33, 47) + linha.slice(4, 9) + linha.slice(10, 20) + linha.slice(21, 31);
}

const BASE_ANTIGA = Date.UTC(1997, 9, 7);
const BASE_NOVA = Date.UTC(2025, 1, 22); // fator 1000 a partir de 22/02/2025 (Febraban)

/** O fator de vencimento reinicia em 2025; escolhe o ciclo mais próximo da data de referência. */
function vencimentoDoFator(fator: number, referencia: Date): string | null {
    if (fator === 0) return null;
    const antiga = somarDias(new Date(BASE_ANTIGA), fator);
    const nova = somarDias(new Date(BASE_NOVA), fator - 1000);
    const ref = referencia.getTime();
    return isoData(Math.abs(antiga.getTime() - ref) <= Math.abs(nova.getTime() - ref) ? antiga : nova);
}

/** Lê boleto bancário pela linha digitável (47) ou código de barras (44), conferindo os dígitos. */
export function lerBoleto(entrada: string, referencia: Date = new Date()): Boleto {
    const d = somenteDigitos(entrada);
    if (d.startsWith('8')) throw new Error('Boleto de arrecadação (contas de consumo e tributos) ainda não é suportado.');
    let codigo: string;
    if (d.length === 47) codigo = linhaParaCodigo(d);
    else if (d.length === 44) codigo = d;
    else throw new Error('Boleto inválido: use a linha digitável (47 dígitos) ou o código de barras (44).');

    if (modulo11Boleto(codigo.slice(0, 4) + codigo.slice(5)) !== Number(codigo[4])) {
        throw new Error('Boleto inválido: dígito geral não confere.');
    }
    const valorCentavos = Number(codigo.slice(9, 19));
    return {
        banco: codigo.slice(0, 3),
        valor: valorCentavos ? valorCentavos / 100 : null,
        vencimento: vencimentoDoFator(Number(codigo.slice(5, 9)), referencia),
        codigoBarras: codigo,
        linhaDigitavel: codigoBarrasParaLinha(codigo),
    };
}

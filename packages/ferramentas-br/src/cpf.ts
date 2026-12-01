import { digitosRepetidos, somenteDigitos } from './util.js';

export function limparCpf(cpf: string): string {
    return somenteDigitos(cpf);
}

function digitoVerificador(base: string): number {
    let soma = 0;
    for (let i = 0; i < base.length; i++) soma += Number(base[i]) * (base.length + 1 - i);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
}

/** Valida CPF pelos dois dígitos verificadores. Aceita com ou sem máscara. */
export function validarCpf(cpf: string): boolean {
    const d = limparCpf(cpf);
    if (d.length !== 11 || digitosRepetidos(d)) return false;
    const dv1 = digitoVerificador(d.slice(0, 9));
    const dv2 = digitoVerificador(d.slice(0, 9) + dv1);
    return d.endsWith(`${dv1}${dv2}`);
}

/** Formata como 000.000.000-00. */
export function formatarCpf(cpf: string): string {
    const d = limparCpf(cpf);
    if (d.length !== 11) throw new Error('CPF deve ter 11 dígitos.');
    return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

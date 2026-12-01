import { digitosRepetidos, somenteDigitos } from './util.js';

/** RENAVAM: 11 dígitos, último é o verificador (pesos 3298765432). */
export function validarRenavam(renavam: string): boolean {
    const d = somenteDigitos(renavam).padStart(11, '0');
    if (d.length !== 11 || digitosRepetidos(d)) return false;
    const pesos = '3298765432';
    let soma = 0;
    for (let i = 0; i < 10; i++) soma += Number(d[i]) * Number(pesos[i]);
    const dv = (soma * 10) % 11;
    return (dv === 10 ? 0 : dv) === Number(d[10]);
}

/** PIS/PASEP/NIS/NIT: 11 dígitos, pesos 3298765432. */
export function validarPis(pis: string): boolean {
    const d = somenteDigitos(pis);
    if (d.length !== 11 || digitosRepetidos(d)) return false;
    const pesos = '3298765432';
    let soma = 0;
    for (let i = 0; i < 10; i++) soma += Number(d[i]) * Number(pesos[i]);
    const resto = soma % 11;
    return (resto < 2 ? 0 : 11 - resto) === Number(d[10]);
}

const UF_TITULO = ['', 'SP', 'MG', 'RJ', 'RS', 'BA', 'PR', 'CE', 'PE', 'SC', 'GO', 'MA', 'PB', 'PA', 'ES', 'PI', 'RN', 'AL', 'MT', 'MS', 'DF', 'SE', 'AM', 'RO', 'AC', 'AP', 'RR', 'TO', 'Exterior'];

export interface TituloEleitor {
    valido: boolean;
    /** UF de emissão (ou "Exterior"), quando o código é conhecido. */
    uf: string | null;
}

/** Título de eleitor: 12 dígitos (8 sequenciais, 2 da UF e 2 verificadores). */
export function analisarTituloEleitor(titulo: string): TituloEleitor {
    const d = somenteDigitos(titulo).padStart(12, '0');
    if (d.length !== 12 || digitosRepetidos(d)) return { valido: false, uf: null };
    const codUf = Number(d.slice(8, 10));
    const uf = UF_TITULO[codUf] || null;
    if (!uf) return { valido: false, uf: null };
    const spOuMg = codUf === 1 || codUf === 2;
    const ajuste = (r: number) => (r === 10 ? 0 : r === 0 && spOuMg ? 1 : r);

    let soma = 0;
    for (let i = 0; i < 8; i++) soma += Number(d[i]) * (i + 2);
    const dv1 = ajuste(soma % 11);
    const dv2 = ajuste((Number(d[8]) * 7 + Number(d[9]) * 8 + dv1 * 9) % 11);
    return { valido: `${dv1}${dv2}` === d.slice(10), uf };
}

export function validarTituloEleitor(titulo: string): boolean {
    return analisarTituloEleitor(titulo).valido;
}

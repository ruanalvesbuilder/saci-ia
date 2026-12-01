import { somenteDigitos } from './util.js';

const DDD_UF: Record<string, string> = {};
const faixas: [string, number[]][] = [
    ['SP', [11, 12, 13, 14, 15, 16, 17, 18, 19]], ['RJ', [21, 22, 24]], ['ES', [27, 28]],
    ['MG', [31, 32, 33, 34, 35, 37, 38]], ['PR', [41, 42, 43, 44, 45, 46]], ['SC', [47, 48, 49]],
    ['RS', [51, 53, 54, 55]], ['DF', [61]], ['GO', [62, 64]], ['TO', [63]], ['MT', [65, 66]],
    ['MS', [67]], ['AC', [68]], ['RO', [69]], ['BA', [71, 73, 74, 75, 77]], ['SE', [79]],
    ['PE', [81, 87]], ['AL', [82]], ['PB', [83]], ['RN', [84]], ['CE', [85, 88]], ['PI', [86, 89]],
    ['PA', [91, 93, 94]], ['AM', [92, 97]], ['RR', [95]], ['AP', [96]], ['MA', [98, 99]],
];
for (const [uf, ddds] of faixas) for (const ddd of ddds) DDD_UF[String(ddd)] = uf;

/** UF do DDD, ou null se o DDD não existe. */
export function ufDoDdd(ddd: string | number): string | null {
    return DDD_UF[somenteDigitos(String(ddd))] ?? null;
}

export interface Telefone {
    ddd: string;
    numero: string;
    tipo: 'celular' | 'fixo';
    uf: string;
    formatado: string;
    /** Formato internacional, usado por WhatsApp e APIs: +5566999990000 */
    e164: string;
}

/** Analisa telefone brasileiro com DDD (aceita +55, parênteses, espaços e hífen). */
export function analisarTelefone(telefone: string): Telefone {
    let d = somenteDigitos(telefone);
    if ((d.length === 12 || d.length === 13) && d.startsWith('55')) d = d.slice(2);
    if (d.length === 11 || d.length === 10) {
        // ok
    } else {
        throw new Error('Telefone inválido: informe DDD + número (10 ou 11 dígitos).');
    }
    const ddd = d.slice(0, 2);
    const numero = d.slice(2);
    const uf = ufDoDdd(ddd);
    if (!uf) throw new Error(`DDD ${ddd} não existe.`);
    let tipo: Telefone['tipo'];
    if (numero.length === 9 && numero[0] === '9') tipo = 'celular';
    else if (numero.length === 8 && '2345'.includes(numero[0])) tipo = 'fixo';
    else throw new Error('Telefone inválido: celular tem 9 dígitos começando com 9; fixo tem 8 começando de 2 a 5.');
    const corte = numero.length - 4;
    return {
        ddd,
        numero,
        tipo,
        uf,
        formatado: `(${ddd}) ${numero.slice(0, corte)}-${numero.slice(corte)}`,
        e164: `+55${ddd}${numero}`,
    };
}

export function validarTelefone(telefone: string): boolean {
    try {
        analisarTelefone(telefone);
        return true;
    } catch {
        return false;
    }
}

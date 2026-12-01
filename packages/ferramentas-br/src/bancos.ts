import { buscarJson, type Opcoes } from './http.js';
import { somenteDigitos } from './util.js';

export interface Banco {
    codigo: number;
    nome: string;
    nomeCompleto: string;
    ispb: string;
}

interface RespostaBrasilApi {
    ispb: string;
    name: string;
    code: number;
    fullName: string;
}

/** Consulta banco pelo código de compensação (ex.: 001, 237, 260) na BrasilAPI. */
export async function consultarBanco(codigo: string | number, opcoes: Opcoes = {}): Promise<Banco> {
    const c = somenteDigitos(String(codigo));
    if (!c || c.length > 3) throw new Error('Código de banco inválido: use até 3 dígitos (ex.: 001).');
    const r = await buscarJson<RespostaBrasilApi>(`https://brasilapi.com.br/api/banks/v1/${Number(c)}`, opcoes, 'Banco não encontrado.');
    return { codigo: r.code, nome: r.name, nomeCompleto: r.fullName, ispb: r.ispb };
}

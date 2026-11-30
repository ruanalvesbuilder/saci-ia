import { buscarJson, type Opcoes } from './http.js';

export function limparCep(cep: string): string {
    return cep.replace(/\D/g, '');
}

export function validarCep(cep: string): boolean {
    return /^\d{8}$/.test(limparCep(cep));
}

export interface Endereco {
    cep: string;
    logradouro: string | null;
    bairro: string | null;
    cidade: string;
    uf: string;
}

interface RespostaBrasilApi {
    cep: string;
    street?: string;
    neighborhood?: string;
    city: string;
    state: string;
}

/** Consulta o endereço de um CEP (BrasilAPI). */
export async function consultarCep(cep: string, opcoes: Opcoes = {}): Promise<Endereco> {
    if (!validarCep(cep)) throw new Error('CEP inválido: use 8 dígitos.');
    const r = await buscarJson<RespostaBrasilApi>(`https://brasilapi.com.br/api/cep/v2/${limparCep(cep)}`, opcoes, 'CEP não encontrado.');
    const c = limparCep(r.cep);
    return {
        cep: `${c.slice(0, 5)}-${c.slice(5)}`,
        logradouro: r.street || null,
        bairro: r.neighborhood || null,
        cidade: r.city,
        uf: r.state,
    };
}

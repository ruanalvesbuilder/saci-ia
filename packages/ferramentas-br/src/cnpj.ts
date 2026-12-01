import { buscarJson, type Opcoes } from './http.js';

/** Remove máscara e deixa maiúsculo. Aceita CNPJ numérico e alfanumérico (a partir de jul/2026). */
export function limparCnpj(cnpj: string): string {
    return cnpj.replace(/[.\-/\s]/g, '').toUpperCase();
}

function digitoVerificador(base: string): number {
    let peso = 2;
    let soma = 0;
    for (let i = base.length - 1; i >= 0; i--) {
        soma += (base.charCodeAt(i) - 48) * peso;
        peso = peso === 9 ? 2 : peso + 1;
    }
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
}

/** Valida CNPJ numérico ou alfanumérico (regra da Receita Federal). */
export function validarCnpj(cnpj: string): boolean {
    const c = limparCnpj(cnpj);
    if (!/^[0-9A-Z]{12}[0-9]{2}$/.test(c)) return false;
    if (/^(\d)\1{13}$/.test(c)) return false;
    const d1 = digitoVerificador(c.slice(0, 12));
    const d2 = digitoVerificador(c.slice(0, 12) + d1);
    return c.endsWith(`${d1}${d2}`);
}

/** Formata como 00.000.000/0000-00. */
export function formatarCnpj(cnpj: string): string {
    const c = limparCnpj(cnpj);
    return `${c.slice(0, 2)}.${c.slice(2, 5)}.${c.slice(5, 8)}/${c.slice(8, 12)}-${c.slice(12)}`;
}

export interface Empresa {
    cnpj: string;
    razaoSocial: string;
    nomeFantasia: string | null;
    situacao: string;
    abertura: string | null;
    atividadePrincipal: string | null;
    municipio: string | null;
    uf: string | null;
    endereco: string;
    /** Porte declarado (ex.: MICRO EMPRESA). */
    porte: string | null;
    capitalSocial: number | null;
    /** Optante pelo Simples Nacional (null quando a Receita não informa). */
    simples: boolean | null;
    mei: boolean | null;
    /** Quadro de sócios e administradores (QSA). */
    socios: { nome: string; qualificacao: string | null; desde: string | null }[];
}

interface RespostaBrasilApi {
    cnpj: string;
    razao_social: string;
    nome_fantasia?: string;
    descricao_situacao_cadastral?: string;
    data_inicio_atividade?: string;
    cnae_fiscal_descricao?: string;
    logradouro?: string;
    numero?: string;
    bairro?: string;
    municipio?: string;
    uf?: string;
    cep?: string;
    porte?: string;
    capital_social?: number;
    opcao_pelo_simples?: boolean | null;
    opcao_pelo_mei?: boolean | null;
    qsa?: { nome_socio: string; qualificacao_socio?: string; data_entrada_sociedade?: string }[];
}

/** Consulta dados públicos de uma empresa pelo CNPJ (BrasilAPI). */
export async function consultarCnpj(cnpj: string, opcoes: Opcoes = {}): Promise<Empresa> {
    if (!validarCnpj(cnpj)) throw new Error('CNPJ inválido.');
    const r = await buscarJson<RespostaBrasilApi>(`https://brasilapi.com.br/api/cnpj/v1/${limparCnpj(cnpj)}`, opcoes, 'CNPJ não encontrado.');
    const endereco = [r.logradouro, r.numero, r.bairro, r.municipio && r.uf ? `${r.municipio}/${r.uf}` : r.municipio, r.cep]
        .filter(Boolean)
        .join(', ');
    return {
        cnpj: formatarCnpj(r.cnpj),
        razaoSocial: r.razao_social,
        nomeFantasia: r.nome_fantasia || null,
        situacao: r.descricao_situacao_cadastral ?? 'desconhecida',
        abertura: r.data_inicio_atividade ?? null,
        atividadePrincipal: r.cnae_fiscal_descricao ?? null,
        municipio: r.municipio ?? null,
        uf: r.uf ?? null,
        endereco,
        porte: r.porte || null,
        capitalSocial: typeof r.capital_social === 'number' ? r.capital_social : null,
        simples: r.opcao_pelo_simples ?? null,
        mei: r.opcao_pelo_mei ?? null,
        socios: (r.qsa ?? []).map((s) => ({ nome: s.nome_socio, qualificacao: s.qualificacao_socio || null, desde: s.data_entrada_sociedade || null })),
    };
}

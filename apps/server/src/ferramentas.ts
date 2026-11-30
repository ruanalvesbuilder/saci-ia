import { consultarCep, consultarCnpj, gerarPix } from '@saci-ia/ferramentas-br';
import QRCode from 'qrcode';
import type { Config } from './config.js';

/** Cartão que a tela desenha junto com a resposta. */
export type Cartao =
    | { tipo: 'empresa'; dados: Awaited<ReturnType<typeof consultarCnpj>> }
    | { tipo: 'endereco'; dados: Awaited<ReturnType<typeof consultarCep>> }
    | { tipo: 'pix'; dados: { codigo: string; qr: string; valor: number | null; descricao: string | null } };

export interface DefinicaoFerramenta {
    type: 'function';
    function: { name: string; description: string; parameters: Record<string, unknown> };
}

export const DEFINICOES: DefinicaoFerramenta[] = [
    {
        type: 'function',
        function: {
            name: 'consultar_cnpj',
            description: 'Consulta dados públicos de uma empresa brasileira pelo CNPJ: razão social, situação, atividade e endereço.',
            parameters: { type: 'object', properties: { cnpj: { type: 'string', description: 'CNPJ com ou sem máscara' } }, required: ['cnpj'] },
        },
    },
    {
        type: 'function',
        function: {
            name: 'consultar_cep',
            description: 'Consulta o endereço de um CEP brasileiro.',
            parameters: { type: 'object', properties: { cep: { type: 'string', description: 'CEP com 8 dígitos' } }, required: ['cep'] },
        },
    },
    {
        type: 'function',
        function: {
            name: 'gerar_pix',
            description:
                'Gera um código Pix copia e cola com QR Code para receber um pagamento. Use os dados de recebimento configurados da empresa quando o usuário não informar chave, nome ou cidade.',
            parameters: {
                type: 'object',
                properties: {
                    valor: { type: 'number', description: 'Valor em reais, ex.: 150.5' },
                    descricao: { type: 'string', description: 'Mensagem para quem paga' },
                    chave: { type: 'string', description: 'Chave Pix de quem recebe (opcional)' },
                    nome: { type: 'string', description: 'Nome de quem recebe (opcional)' },
                    cidade: { type: 'string', description: 'Cidade de quem recebe (opcional)' },
                },
            },
        },
    },
];

type Args = Record<string, unknown>;
const texto = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);

/** Executa uma ferramenta. Devolve o texto para a IA e, quando houver, o cartão para a tela. */
export async function executar(nome: string, args: Args, config: Config, f?: typeof fetch): Promise<{ resultado: string; cartao?: Cartao }> {
    try {
        if (nome === 'consultar_cnpj') {
            const dados = await consultarCnpj(String(args.cnpj ?? ''), { fetch: f });
            return { resultado: JSON.stringify(dados), cartao: { tipo: 'empresa', dados } };
        }
        if (nome === 'consultar_cep') {
            const dados = await consultarCep(String(args.cep ?? ''), { fetch: f });
            return { resultado: JSON.stringify(dados), cartao: { tipo: 'endereco', dados } };
        }
        if (nome === 'gerar_pix') {
            const chave = texto(args.chave) ?? config.pix.chave;
            const nomeRecebedor = texto(args.nome) ?? config.pix.nome;
            const cidade = texto(args.cidade) ?? config.pix.cidade;
            if (!chave || !nomeRecebedor || !cidade) {
                return { resultado: 'Faltam dados de recebimento: peça ao usuário a chave Pix, o nome e a cidade de quem recebe.' };
            }
            const valor = typeof args.valor === 'number' ? args.valor : undefined;
            const descricao = texto(args.descricao);
            const codigo = gerarPix({ chave, nome: nomeRecebedor, cidade, valor, descricao });
            const qr = await QRCode.toDataURL(codigo, { margin: 1, width: 240 });
            return {
                resultado: JSON.stringify({ gerado: true, valor: valor ?? null, descricao: descricao ?? null }),
                cartao: { tipo: 'pix', dados: { codigo, qr, valor: valor ?? null, descricao: descricao ?? null } },
            };
        }
        return { resultado: `Ferramenta desconhecida: ${nome}` };
    } catch (erro) {
        return { resultado: `Erro: ${(erro as Error).message}` };
    }
}

import {
    analisarPlaca,
    analisarTelefone,
    analisarTituloEleitor,
    consultarCep,
    consultarCnpj,
    formatarCnpj,
    formatarCpf,
    gerarPix,
    validarCnpj,
    validarCpf,
    validarPis,
    validarRenavam,
    contarDiasUteis,
    ehDiaUtil,
    feriadoNaData,
    feriadosNacionais,
    proximoDiaUtil,
    somarDiasUteis,
    consultarBanco,
    lerBoleto,
    simularParcelamento,
    valorPorExtenso,
} from '@saci-ia/ferramentas-br';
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
    {
        type: 'function',
        function: {
            name: 'validar_documento',
            description:
                'Confere se um documento brasileiro é válido (dígitos verificadores) e devolve formatado: CPF, CNPJ, PIS/PASEP, título de eleitor, RENAVAM, placa de veículo ou telefone. Não consulta cadastro de pessoas.',
            parameters: {
                type: 'object',
                properties: {
                    tipo: { type: 'string', enum: ['cpf', 'cnpj', 'pis', 'titulo_eleitor', 'renavam', 'placa', 'telefone'] },
                    valor: { type: 'string', description: 'O número ou texto do documento, com ou sem máscara' },
                },
                required: ['tipo', 'valor'],
            },
        },
    },
    {
        type: 'function',
        function: {
            name: 'feriados_nacionais',
            description: 'Lista os feriados nacionais e pontos facultativos de um ano no Brasil.',
            parameters: { type: 'object', properties: { ano: { type: 'number', description: 'Ano com 4 dígitos' } }, required: ['ano'] },
        },
    },
    {
        type: 'function',
        function: {
            name: 'dias_uteis',
            description:
                'Calcula dias úteis no Brasil (segunda a sexta, fora de feriado nacional). Ações: "verificar" se a data é útil, "proximo" dia útil, "somar" N dias úteis a uma data, "contar" dias úteis entre duas datas. Datas no formato AAAA-MM-DD.',
            parameters: {
                type: 'object',
                properties: {
                    acao: { type: 'string', enum: ['verificar', 'proximo', 'somar', 'contar'] },
                    data: { type: 'string', description: 'Data base AAAA-MM-DD' },
                    dias: { type: 'number', description: 'Quantidade de dias úteis (ação somar; negativo subtrai)' },
                    ate: { type: 'string', description: 'Data final AAAA-MM-DD (ação contar)' },
                },
                required: ['acao', 'data'],
            },
        },
    },
    {
        type: 'function',
        function: {
            name: 'ler_boleto',
            description: 'Lê um boleto bancário pela linha digitável ou código de barras, confere os dígitos e informa banco, valor e vencimento. Não paga o boleto.',
            parameters: { type: 'object', properties: { linha: { type: 'string', description: 'Linha digitável (47 dígitos) ou código de barras (44)' } }, required: ['linha'] },
        },
    },
    {
        type: 'function',
        function: {
            name: 'valor_por_extenso',
            description: 'Escreve um valor em reais por extenso, para recibo, contrato ou cheque.',
            parameters: { type: 'object', properties: { valor: { type: 'number', description: 'Valor em reais, ex.: 1234.56' } }, required: ['valor'] },
        },
    },
    {
        type: 'function',
        function: {
            name: 'simular_parcelamento',
            description: 'Simula parcelas iguais pela tabela Price: valor da parcela, total pago e juros.',
            parameters: {
                type: 'object',
                properties: {
                    valor: { type: 'number', description: 'Valor financiado em reais' },
                    parcelas: { type: 'number', description: 'Número de parcelas' },
                    taxa_mensal: { type: 'number', description: 'Juros em % ao mês (0 para sem juros)' },
                },
                required: ['valor', 'parcelas', 'taxa_mensal'],
            },
        },
    },
    {
        type: 'function',
        function: {
            name: 'consultar_banco',
            description: 'Consulta um banco brasileiro pelo código de compensação (ex.: 001, 237, 260): nome e ISPB.',
            parameters: { type: 'object', properties: { codigo: { type: 'string', description: 'Código do banco com até 3 dígitos' } }, required: ['codigo'] },
        },
    },
];

type Args = Record<string, unknown>;

function validarDocumento(tipo: string, valor: string): Record<string, unknown> {
    switch (tipo) {
        case 'cpf':
            return validarCpf(valor) ? { valido: true, formatado: formatarCpf(valor) } : { valido: false };
        case 'cnpj':
            return validarCnpj(valor) ? { valido: true, formatado: formatarCnpj(valor) } : { valido: false };
        case 'pis':
            return { valido: validarPis(valor) };
        case 'titulo_eleitor':
            return analisarTituloEleitor(valor) as unknown as Record<string, unknown>;
        case 'renavam':
            return { valido: validarRenavam(valor) };
        case 'placa':
            return { valido: true, ...analisarPlaca(valor) };
        case 'telefone':
            return { valido: true, ...analisarTelefone(valor) };
        default:
            throw new Error(`Tipo de documento desconhecido: ${tipo}`);
    }
}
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
        if (nome === 'validar_documento') {
            const tipo = String(args.tipo ?? '');
            const valor = String(args.valor ?? '');
            let resultado: Record<string, unknown>;
            try {
                resultado = validarDocumento(tipo, valor);
            } catch (erro) {
                // Placa e telefone explicam o motivo quando não são válidos.
                if (tipo === 'placa' || tipo === 'telefone') resultado = { valido: false, motivo: (erro as Error).message };
                else throw erro;
            }
            return { resultado: JSON.stringify({ tipo, ...resultado }) };
        }
        if (nome === 'feriados_nacionais') {
            const ano = Number(args.ano);
            return { resultado: JSON.stringify({ ano, feriados: feriadosNacionais(ano) }) };
        }
        if (nome === 'dias_uteis') {
            const data = String(args.data ?? '');
            const acao = String(args.acao ?? '');
            if (acao === 'verificar') return { resultado: JSON.stringify({ data, util: ehDiaUtil(data), feriado: feriadoNaData(data) }) };
            if (acao === 'proximo') return { resultado: JSON.stringify({ data, proximoDiaUtil: proximoDiaUtil(data) }) };
            if (acao === 'somar') {
                const dias = Number(args.dias);
                return { resultado: JSON.stringify({ data, dias, resultado: somarDiasUteis(data, dias) }) };
            }
            if (acao === 'contar') {
                const ate = String(args.ate ?? '');
                return { resultado: JSON.stringify({ de: data, ate, diasUteis: contarDiasUteis(data, ate) }) };
            }
            return { resultado: 'Ação inválida: use verificar, proximo, somar ou contar.' };
        }
        if (nome === 'ler_boleto') {
            return { resultado: JSON.stringify(lerBoleto(String(args.linha ?? ''))) };
        }
        if (nome === 'valor_por_extenso') {
            const valor = Number(args.valor);
            return { resultado: JSON.stringify({ valor, extenso: valorPorExtenso(valor) }) };
        }
        if (nome === 'simular_parcelamento') {
            return { resultado: JSON.stringify(simularParcelamento(Number(args.valor), Number(args.parcelas), Number(args.taxa_mensal ?? 0))) };
        }
        if (nome === 'consultar_banco') {
            return { resultado: JSON.stringify(await consultarBanco(String(args.codigo ?? ''), { fetch: f })) };
        }
        return { resultado: `Ferramenta desconhecida: ${nome}` };
    } catch (erro) {
        return { resultado: `Erro: ${(erro as Error).message}` };
    }
}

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
    consultarTaxa,
    cotacaoMoeda,
    decimoTerceiro,
    ferias,
    linkWhatsApp,
    pontoDeEquilibrio,
    precoDeVenda,
} from '@saci-ia/ferramentas-br';
import QRCode from 'qrcode';
import type { Config } from './config.js';
import { dataBr, infoBoleto, infoDecimo, infoEquilibrio, infoFeriados, infoFerias, infoLinhas, infoParcelamento, infoPreco, reais, type Info } from './cartoes.js';

/** Cartão que a tela desenha junto com a resposta. */
export type Cartao =
    | { tipo: 'empresa'; dados: Awaited<ReturnType<typeof consultarCnpj>> }
    | { tipo: 'endereco'; dados: Awaited<ReturnType<typeof consultarCep>> }
    | { tipo: 'pix'; dados: { codigo: string; qr: string; valor: number | null; descricao: string | null; recebedor: { nome: string; chave: string; cidade: string; origem: string } } }
    | { tipo: 'info'; dados: Info };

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
                'Gera um código Pix copia e cola com QR Code para receber um pagamento. Por padrão o dinheiro cai na conta Pix cadastrada da empresa. Só passe chave, nome e cidade se o usuário escreveu a chave na conversa; nunca invente chave.',
            parameters: {
                type: 'object',
                properties: {
                    valor: { type: 'number', description: 'Valor em reais que o usuário disse. Se ele não disse, pergunte antes.' },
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
    {
        type: 'function',
        function: {
            name: 'calcular_preco',
            description:
                'Contas de preço para quem vende: "preco" calcula o preço de venda pelo custo, com margem e imposto sobre o preço (ex.: 6% do Simples); "equilibrio" diz quantas unidades vender para pagar os custos fixos.',
            parameters: {
                type: 'object',
                properties: {
                    acao: { type: 'string', enum: ['preco', 'equilibrio'] },
                    custo: { type: 'number', description: 'Custo da unidade em reais (ação preco)' },
                    margem: { type: 'number', description: 'Margem de lucro em % sobre o preço (ação preco)' },
                    imposto: { type: 'number', description: 'Imposto em % sobre o preço, 0 se não souber (ação preco)' },
                    custos_fixos: { type: 'number', description: 'Custos fixos do período em reais (ação equilibrio)' },
                    preco_unitario: { type: 'number', description: 'Preço de venda da unidade (ação equilibrio)' },
                    custo_variavel: { type: 'number', description: 'Custo variável da unidade (ação equilibrio)' },
                },
                required: ['acao'],
            },
        },
    },
    {
        type: 'function',
        function: {
            name: 'calcular_trabalhista',
            description: 'Calcula valores brutos de 13º salário (integral ou proporcional) ou de férias com 1/3 e venda de até 10 dias. Não desconta INSS nem IR.',
            parameters: {
                type: 'object',
                properties: {
                    tipo: { type: 'string', enum: ['decimo_terceiro', 'ferias'] },
                    salario: { type: 'number', description: 'Salário mensal bruto em reais' },
                    meses: { type: 'number', description: 'Meses trabalhados no ano, 1 a 12 (13º)' },
                    dias: { type: 'number', description: 'Dias de férias (padrão 30)' },
                    dias_vendidos: { type: 'number', description: 'Dias de férias vendidos, 0 a 10' },
                },
                required: ['tipo', 'salario'],
            },
        },
    },
    {
        type: 'function',
        function: {
            name: 'link_whatsapp',
            description: 'Gera link de WhatsApp (wa.me) para o cliente clicar e conversar, com mensagem pronta opcional.',
            parameters: {
                type: 'object',
                properties: {
                    telefone: { type: 'string', description: 'Telefone com DDD (opcional)' },
                    mensagem: { type: 'string', description: 'Mensagem que já aparece escrita (opcional)' },
                },
            },
        },
    },
    {
        type: 'function',
        function: {
            name: 'indicadores',
            description: 'Indicadores do mercado: cotação de moeda em reais (PTAX do Banco Central) ou taxa atual de Selic, CDI ou IPCA em % ao ano.',
            parameters: {
                type: 'object',
                properties: {
                    tipo: { type: 'string', enum: ['cotacao', 'selic', 'cdi', 'ipca'] },
                    moeda: { type: 'string', description: 'Código da moeda, ex.: USD, EUR (cotação)' },
                    data: { type: 'string', description: 'Data AAAA-MM-DD; sem data, usa hoje (cotação)' },
                },
                required: ['tipo'],
            },
        },
    },
];

type Args = Record<string, unknown>;

const com = (dados: unknown, info: Info): { resultado: string; cartao: Cartao } => ({ resultado: JSON.stringify(dados), cartao: { tipo: 'info', dados: info } });

const NOMES_DOC: Record<string, string> = { cpf: 'CPF', cnpj: 'CNPJ', pis: 'PIS/PASEP', titulo_eleitor: 'Título de eleitor', renavam: 'RENAVAM', placa: 'Placa', telefone: 'Telefone' };

function infoDocumento(tipo: string, valor: string, r: Record<string, unknown>): Info {
    const linhas: [string, string][] = [];
    if (r.formatado) linhas.push(['Formatado', String(r.formatado)]);
    if (r.uf) linhas.push(['UF', String(r.uf)]);
    if (r.tipo) linhas.push(['Tipo', String(r.tipo)]);
    if (r.mercosul) linhas.push(['Mercosul', String(r.mercosul)]);
    if (r.antiga) linhas.push(['Padrão antigo', String(r.antiga)]);
    if (r.e164) linhas.push(['WhatsApp', String(r.e164)]);
    return { titulo: `${NOMES_DOC[tipo] ?? tipo} ${valor}`, destaque: r.valido ? 'Válido' : 'Inválido', linhas, nota: r.motivo ? String(r.motivo) : 'Confere só os dígitos; não consulta cadastro.' };
}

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
/** O que já foi dito, para conferir se a IA não inventou dados de dinheiro. */
export interface Conversa {
    /** Só o que o usuário escreveu: uma chave Pix tem de aparecer aqui. */
    usuario: string;
    /** Últimas falas (usuário e Saci): o assunto precisa ser cobrança para sair um Pix. */
    recente: string;
    /** Tudo, com resultados de ferramentas: o valor do Pix tem de aparecer aqui. */
    tudo: string;
}

/** O valor aparece no texto? Aceita "25", "R$ 1.250,00", "148.15", "2 mil" e por extenso ("vinte e cinco reais"). */
export function valorFoiDito(valor: number, conversa: string): boolean {
    const igual = (n: number) => Math.abs(n - valor) < 0.005;
    for (const [, numero, mil] of conversa.matchAll(/(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)(\s*mil\b)?/gi)) {
        const brasileiro = /,|\.\d{3}(?!\d)/.test(numero) ? numero.replace(/\./g, '').replace(',', '.') : numero;
        if (igual(Number(brasileiro) * (mil ? 1000 : 1))) return true;
    }
    if (!(valor > 0)) return false;
    return conversa.toLowerCase().includes(valorPorExtenso(valor).toLowerCase());
}

const ASSUNTO_COBRANCA = /\bpix\b|\bqr\b|cobr|pag(?:a|o|u|ue)|receb/i;

export async function executar(nome: string, args: Args, config: Config, f?: typeof fetch, conversa?: Conversa): Promise<{ resultado: string; cartao?: Cartao }> {
    try {
        if (nome === 'consultar_cnpj') {
            const dados = await consultarCnpj(String(args.cnpj ?? ''), { fetch: f });
            // Empresa grande tem dezenas de sócios: a IA recebe só os 10 primeiros e o total (a tela mostra todos).
            // Valores já formatados: modelos pequenos erram a leitura de números longos (120000000000 virou "12 bilhões").
            const paraIa = {
                ...dados,
                capitalSocial: dados.capitalSocial === null ? null : reais(dados.capitalSocial),
                socios: dados.socios.slice(0, 10),
                sociosTotal: dados.socios.length,
            };
            return { resultado: JSON.stringify(paraIa), cartao: { tipo: 'empresa', dados } };
        }
        if (nome === 'consultar_cep') {
            const dados = await consultarCep(String(args.cep ?? ''), { fetch: f });
            return { resultado: JSON.stringify(dados), cartao: { tipo: 'endereco', dados } };
        }
        if (nome === 'gerar_pix') {
            // Modelo pequeno já gerou Pix quando pediram link de WhatsApp, com o valor de exemplo da ferramenta.
            if (conversa && !ASSUNTO_COBRANCA.test(conversa.recente)) {
                return { resultado: 'Nenhum Pix foi gerado: o usuário não pediu cobrança. Releia o último pedido e chame a ferramenta certa para ele.' };
            }
            if (conversa && typeof args.valor === 'number' && !valorFoiDito(args.valor, conversa.tudo)) {
                return { resultado: 'Nenhum Pix foi gerado: esse valor não apareceu na conversa. Pergunte ao usuário qual é o valor.' };
            }
            // Para onde vai o dinheiro: chave digitada pelo usuário nesta conversa ou a conta cadastrada da empresa.
            const chaveInformada = texto(args.chave);
            const doUsuario = Boolean(chaveInformada && conversa?.usuario.includes(chaveInformada));
            const chave = doUsuario ? chaveInformada : config.pix.chave;
            const nomeRecebedor = (doUsuario ? texto(args.nome) : null) ?? config.pix.nome;
            const cidade = (doUsuario ? texto(args.cidade) : null) ?? config.pix.cidade;
            if (!chave || !nomeRecebedor || !cidade) {
                return {
                    resultado:
                        'Não há conta Pix cadastrada. Explique que, para gerar o Pix, a pessoa precisa cadastrar a chave Pix, o nome e a cidade de quem recebe em Configurações (ou escrever aqui a chave, o nome e a cidade). Não gere nada antes disso.',
                };
            }
            const recebedor = { nome: nomeRecebedor, chave, cidade, origem: doUsuario ? 'informada na conversa' : 'conta cadastrada da empresa' };
            const valor = typeof args.valor === 'number' ? args.valor : undefined;
            const descricao = texto(args.descricao);
            const codigo = gerarPix({ chave, nome: nomeRecebedor, cidade, valor, descricao });
            const qr = await QRCode.toDataURL(codigo, { margin: 1, width: 240 });
            return {
                resultado: JSON.stringify({ gerado: true, valor: valor ?? null, descricao: descricao ?? null, recebedor }),
                cartao: { tipo: 'pix', dados: { codigo, qr, valor: valor ?? null, descricao: descricao ?? null, recebedor } },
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
            return com({ tipo, ...resultado }, infoDocumento(tipo, valor, resultado));
        }
        if (nome === 'feriados_nacionais') {
            const ano = Number(args.ano);
            const feriados = feriadosNacionais(ano);
            return com({ ano, feriados }, infoFeriados(ano, feriados));
        }
        if (nome === 'dias_uteis') {
            const data = String(args.data ?? '');
            const acao = String(args.acao ?? '');
            if (acao === 'verificar') {
                const util = ehDiaUtil(data);
                const feriado = feriadoNaData(data);
                const motivo = feriado ? feriado.nome : util ? 'dia comum' : 'fim de semana';
                return com({ data, util, feriado }, infoLinhas(dataBr(data), [['Situação', motivo]], util ? 'Dia útil' : 'Não é dia útil'));
            }
            if (acao === 'proximo') {
                const proximo = proximoDiaUtil(data);
                return com({ data, proximoDiaUtil: proximo }, infoLinhas('Próximo dia útil', [['A partir de', dataBr(data)]], dataBr(proximo)));
            }
            if (acao === 'somar') {
                const dias = Number(args.dias);
                const fim = somarDiasUteis(data, dias);
                return com({ data, dias, resultado: fim }, infoLinhas(`${dias} dias úteis`, [['A partir de', dataBr(data)]], dataBr(fim), 'Conta fins de semana e feriados nacionais.'));
            }
            if (acao === 'contar') {
                const ate = String(args.ate ?? '');
                const total = contarDiasUteis(data, ate);
                return com({ de: data, ate, diasUteis: total }, infoLinhas('Dias úteis no período', [['De', dataBr(data)], ['Até', dataBr(ate)]], `${total} dias úteis`));
            }
            return { resultado: 'Ação inválida: use verificar, proximo, somar ou contar.' };
        }
        if (nome === 'ler_boleto') {
            const boleto = lerBoleto(String(args.linha ?? ''));
            return com(boleto, infoBoleto(boleto));
        }
        if (nome === 'valor_por_extenso') {
            const valor = Number(args.valor);
            const extenso = valorPorExtenso(valor);
            return com({ valor, extenso }, infoLinhas('Valor por extenso', [], reais(valor), extenso));
        }
        if (nome === 'simular_parcelamento') {
            const p = simularParcelamento(Number(args.valor), Number(args.parcelas), Number(args.taxa_mensal ?? 0));
            return com(p, infoParcelamento(p));
        }
        if (nome === 'consultar_banco') {
            const b = await consultarBanco(String(args.codigo ?? ''), { fetch: f });
            return com(b, infoLinhas(b.nomeCompleto, [['Código', String(b.codigo).padStart(3, '0')], ['ISPB', b.ispb]]));
        }
        if (nome === 'calcular_preco') {
            if (args.acao === 'equilibrio') {
                const p = pontoDeEquilibrio(Number(args.custos_fixos), Number(args.preco_unitario), Number(args.custo_variavel ?? 0));
                return com(p, infoEquilibrio(p));
            }
            const p = precoDeVenda(Number(args.custo), Number(args.margem), Number(args.imposto ?? 0));
            return com(p, infoPreco(p));
        }
        if (nome === 'calcular_trabalhista') {
            const salario = Number(args.salario);
            if (args.tipo === 'ferias') {
                const fe = ferias(salario, args.dias === undefined ? 30 : Number(args.dias), Number(args.dias_vendidos ?? 0));
                return com(fe, infoFerias(fe));
            }
            const d = decimoTerceiro(salario, args.meses === undefined ? 12 : Number(args.meses));
            return com(d, infoDecimo(d));
        }
        if (nome === 'link_whatsapp') {
            const link = linkWhatsApp(texto(args.telefone), texto(args.mensagem));
            const qr = await QRCode.toDataURL(link, { margin: 1, width: 240 });
            return com({ link }, { titulo: 'Link de WhatsApp', linhas: [], link: { texto: 'Abrir conversa', url: link }, qr, nota: link });
        }
        if (nome === 'indicadores') {
            if (args.tipo === 'cotacao') {
                const c = await cotacaoMoeda(String(args.moeda ?? 'USD'), texto(args.data), { fetch: f });
                return com(c, infoLinhas(`${c.moeda} em reais (PTAX)`, [['Compra', reais(c.compra)], ['Data', dataBr(c.data)]], reais(c.venda), 'Cotação de venda do Banco Central.'));
            }
            const t = await consultarTaxa(String(args.tipo ?? ''), { fetch: f });
            return com(t, infoLinhas(t.nome, [], `${t.valor.toLocaleString('pt-BR')}% ao ano`, 'Fonte: Banco Central, via BrasilAPI.'));
        }
        return { resultado: `Ferramenta desconhecida: ${nome}` };
    } catch (erro) {
        return { resultado: `Erro: ${(erro as Error).message}` };
    }
}

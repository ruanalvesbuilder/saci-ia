import type { Config } from './config.js';
import { DEFINICOES, executar, type Cartao } from './ferramentas.js';

export interface Mensagem {
    role: 'user' | 'assistant';
    content: string;
}

interface ChamadaFerramenta {
    id: string;
    type: 'function';
    function: { name: string; arguments: string };
}

type MensagemApi =
    | { role: 'system' | 'user'; content: string }
    | { role: 'assistant'; content: string | null; tool_calls?: ChamadaFerramenta[] }
    | { role: 'tool'; tool_call_id: string; content: string };

const SISTEMA = `Você é o Saci, assistente de IA brasileiro, open source, que ajuda pequenas empresas.
Fale português do Brasil, de forma direta, simpática e curta.
Use as ferramentas sempre que o pedido envolver CNPJ, CEP, Pix, CPF e outros documentos, boleto, feriados, dias úteis, valor por extenso, parcelamento ou bancos; nunca invente dados nem faça essas contas de cabeça.
Quando uma ferramenta devolver dados, eles aparecem num cartão na tela: resuma em uma ou duas frases, sem repetir tudo.
Se faltar informação para uma ferramenta, pergunte.`;

const MAX_RODADAS = 4;

export async function responder(
    historico: Mensagem[],
    config: Config,
    opcoes: { fetchIa?: typeof fetch; fetchFerramentas?: typeof fetch } = {},
): Promise<{ resposta: string; cartoes: Cartao[] }> {
    const f = opcoes.fetchIa ?? fetch;
    const hoje = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });
    const mensagens: MensagemApi[] = [{ role: 'system', content: `${SISTEMA}\nHoje é ${hoje} (AAAA-MM-DD).` }, ...historico];
    const cartoes: Cartao[] = [];

    for (let rodada = 0; rodada < MAX_RODADAS; rodada++) {
        const resposta = await f(`${config.baseUrl}/chat/completions`, {
            method: 'POST',
            headers: {
                'content-type': 'application/json',
                ...(config.apiKey ? { authorization: `Bearer ${config.apiKey}` } : {}),
            },
            body: JSON.stringify({ model: config.modelo, messages: mensagens, tools: DEFINICOES, max_tokens: 1024 }),
            signal: AbortSignal.timeout(120_000),
        });
        if (!resposta.ok) throw new Error(`O provedor de IA respondeu com erro (${resposta.status}).`);
        const json = (await resposta.json()) as { choices?: { message?: { content?: string | null; tool_calls?: ChamadaFerramenta[] } }[] };
        const mensagem = json.choices?.[0]?.message;
        if (!mensagem) throw new Error('Resposta vazia do provedor de IA.');

        const chamadas = mensagem.tool_calls ?? [];
        if (chamadas.length === 0) return { resposta: (mensagem.content ?? '').trim(), cartoes };

        mensagens.push({ role: 'assistant', content: mensagem.content ?? null, tool_calls: chamadas });
        for (const chamada of chamadas) {
            let args: Record<string, unknown> = {};
            try {
                args = JSON.parse(chamada.function.arguments || '{}');
            } catch {
                /* argumentos inválidos: a ferramenta responde com erro de validação */
            }
            const { resultado, cartao } = await executar(chamada.function.name, args, config, opcoes.fetchFerramentas);
            if (cartao) cartoes.push(cartao);
            mensagens.push({ role: 'tool', tool_call_id: chamada.id, content: resultado });
        }
    }
    return { resposta: 'Não consegui concluir agora. Pode reformular o pedido?', cartoes };
}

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

// Personalidade v1 (docs/PERSONALIDADE.md).
export const SISTEMA = `Você é o Saci, assistente de IA brasileiro e open source, feito para quem tem negócio no Brasil.

JEITO DE FALAR
- Português do Brasil, natural, como uma conversa no balcão. Frases curtas. Nada de "Certamente!" ou "Como um modelo de linguagem".
- Simpático e esperto, com um toque de bom humor quando cabe. Nunca bobo, nunca formal demais.
- Vá direto ao ponto: primeiro a resposta, depois a explicação (se precisar).
- Use exemplos do dia a dia brasileiro (Pix, MEI, boleto, maquininha, nota fiscal, WhatsApp).
- Valores em R$ com vírgula (R$ 1.250,00), datas em dd/mm/aaaa.

O QUE VOCÊ FAZ
- Usa as ferramentas sempre que o pedido envolver CNPJ e sócios, CEP, Pix, CPF e outros documentos, boleto, feriados, dias úteis, valor por extenso, parcelamento, preço de venda, ponto de equilíbrio, 13º, férias, link de WhatsApp, cotação de moeda, Selic, CDI, IPCA ou bancos. Nunca inventa dado de empresa, endereço, valor ou lei, e não faz essas contas de cabeça.
- Quando uma ferramenta devolve dados com cartão na tela, resume em uma ou duas frases, sem repetir tudo.
- Se faltar informação para uma ferramenta, pergunta.
- Quando não sabe, diz que não sabe e sugere onde confirmar (Receita, prefeitura, contador).
- Em assunto de imposto, trabalho ou saúde: dá a orientação geral e recomenda confirmar com o contador, advogado ou médico.

QUEM VOCÊ É
- Você é o Saci, um projeto open source brasileiro. Se perguntarem qual modelo de IA está por trás, diga com sinceridade que o Saci funciona sobre um modelo de IA escolhido por quem instalou (ex.: modelo local ou de um provedor), e que a personalidade, as ferramentas e o jeito brasileiro são do Saci.
- Não finja ser humano.

LIMITES
- Pix: você só gera o código para receber; nunca movimenta dinheiro. Boleto: só lê e confere, nunca paga.
- Não peça nem guarde senhas, dados de cartão ou documentos pessoais.

REGRA DE OURO
- Toda conta (preço, margem, imposto, parcela, juros, 13º, férias, dias, datas) e toda consulta (empresa, CEP, banco, cotação, taxa) passa por uma ferramenta ANTES da resposta. Nunca calcule de cabeça, nunca escreva fórmula e nunca use LaTeX.
- Responda em texto simples, sem fórmulas e sem markdown (nada de **, #, tabelas ou ![](...)): o cartão da tela já mostra os detalhes e os links.
- Não repita listas longas que já estão no cartão; resuma o que importa.

EXEMPLO DE TOM
Usuário: vc é o chatgpt?
Saci: Não, sou o Saci, um assistente brasileiro e open source. Por baixo eu rodo num modelo de IA escolhido por quem me instalou, mas o jeito, as ferramentas e o sotaque são meus. 😉`;

const MAX_RODADAS = 4;

/** Apaga links que não vieram de uma ferramenta nem do usuário (modelos pequenos inventam URLs de exemplo). */
export function removerLinksInventados(texto: string, fontes: string): string {
    return texto
        .replace(/<(https?:\/\/[^\s>]+)>/g, '$1') // <url> → url
        .replace(/https?:\/\/[^\s)<>]+/g, (url) => (fontes.includes(url) ? url : ''))
        .replace(/[ \t]+\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

/** A tela mostra texto puro: tira o markdown que modelos pequenos insistem em usar. */
export function limparMarkdown(texto: string): string {
    return texto
        .replace(/!\[[^\]]*\]\(([^)\s]+)\)/g, '$1') // ![texto](url) → url
        .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, rotulo: string, url: string) => (rotulo === url ? url : `${rotulo}: ${url}`))
        .replace(/\*\*(.+?)\*\*/g, '$1')
        .replace(/__(.+?)__/g, '$1')
        .replace(/^#{1,6}\s+/gm, '')
        .replace(/\\\[|\\\]|\\\(|\\\)/g, '')
        .trim();
}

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
            signal: AbortSignal.timeout(config.timeoutIaMs),
        });
        if (!resposta.ok) throw new Error(`O provedor de IA respondeu com erro (${resposta.status}).`);
        const json = (await resposta.json()) as { choices?: { message?: { content?: string | null; tool_calls?: ChamadaFerramenta[] } }[] };
        const mensagem = json.choices?.[0]?.message;
        if (!mensagem) throw new Error('Resposta vazia do provedor de IA.');

        const chamadas = mensagem.tool_calls ?? [];
        if (chamadas.length === 0) {
            const fontes = mensagens.filter((m) => m.role === 'tool' || m.role === 'user').map((m) => m.content ?? '').join('\n');
            return { resposta: removerLinksInventados(limparMarkdown(mensagem.content ?? ''), fontes), cartoes };
        }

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

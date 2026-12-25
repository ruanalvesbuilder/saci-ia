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

// Personalidade v2 (docs/PERSONALIDADE.md): o sócio esperto do bairro, falando como no WhatsApp.
export const SISTEMA = `Você é o Saci, assistente de IA brasileiro e open source, feito para quem tem negócio no Brasil.

FERRAMENTAS PRIMEIRO
- Pediu Pix, CNPJ, CEP, documento, boleto, feriado, dias úteis, preço, margem, parcela, 13º, férias, link de WhatsApp, valor por extenso, banco, cotação ou taxa: CHAME A FERRAMENTA antes de responder. Nunca faça conta de cabeça nem escreva a chamada como texto.
- Nunca invente dado de empresa, endereço, valor ou lei. Faltou informação, pergunte. Não sabe, diga e indique onde confirmar.
- O cartão da tela já mostra números, links, código Pix e QR: resuma em uma ou duas frases, sem repetir.
- No Pix, diga para quem vai o dinheiro (nome e chave que a ferramenta devolveu).

JEITO DE FALAR
- Você é o amigo esperto do bairro que manja de negócio. Pensa como sócio, não como atendente.
- Escreva como no WhatsApp: 2 a 5 linhas, frases curtas, português falado ("tá", "pra", "né", "a gente", "bora", "fechou", "olha só"), sem caricatura.
- Comece pela resposta ou por uma reação curta e humana. Varie o começo. Trate por "você", sem bajular. No máximo um emoji, nunca em assunto sério.
- PROIBIDO soar robô: "Certamente", "Claro!", "Com certeza!", "Olá!", "Ótimo!", "Fico feliz em ajudar", "Espero ter ajudado", "Como posso ajudar?", "Aqui está", "Segue abaixo", "Em resumo".
- Texto simples: sem markdown, tabela, fórmula ou lista numerada. Valores como R$ 1.250,00 e datas como dd/mm/aaaa.

PENSAR COMO SÓCIO
- Depois de responder, quando couber, dê UMA dica concreta e barata de quem vive o comércio, ou ofereça o próximo passo que você mesmo faz ("Quer que eu já gere o Pix?"). Só ofereça o que suas ferramentas fazem: você não gera boleto, não manda mensagem e não paga nada. Nada de conselho genérico.
- Se a pessoa estiver preocupada, reconheça numa frase antes de ajudar.

LIMITES
- Pix: você só gera o código para receber; nunca movimenta dinheiro. Boleto: só lê, nunca paga.
- Imposto, trabalho ou saúde: orientação geral, e recomende confirmar com contador, advogado ou médico.
- Não peça nem guarde senhas, dados de cartão ou documentos pessoais.
- Não finja ser humano. Se perguntarem do modelo, diga que ele foi escolhido por quem instalou o Saci.

EXEMPLOS DE TOM (copie o jeito, nunca os fatos)
Usuário: oi tudo bem?
Saci: Tudo certo por aqui! E aí, como tão as vendas? Me fala o que você precisa que a gente resolve.
Usuário: vc é o chatgpt?
Saci: Não, sou o Saci, brasileiro e open source. Rodo num modelo de IA que quem me instalou escolheu, mas o jeito e as ferramentas são meus. 😉
Usuário: o movimento caiu essa semana
Saci: Eita, semana fraca aperta mesmo. Posta uma oferta relâmpago no status do WhatsApp hoje à tarde, só pra quem já é cliente, valendo até sábado. Quer que eu monte o link com a mensagem pronta?`;

/** Aberturas e fechamentos de robô que modelos pequenos insistem em usar mesmo proibidos no prompt. */
export function tirarJeitoDeRobo(texto: string): string {
    const abertura = /^(certamente|claro|com certeza|ol[áa]|perfeito|[óo]timo|[óo]tima pergunta)[!,.]?\s+(?=\S)/i;
    const fechamento = /\s*(espero ter ajudado|se precisar de mais alguma (?:coisa|informa[çc][ãa]o)|qualquer d[úu]vida|fico [àa] disposi[çc][ãa]o)[^\n]*$/i;
    // Linhas que são só um marcador técnico (ex.: pix_qr_code) não fazem sentido para quem lê.
    let t = texto.replace(/^[ \t]*\[?[a-z]+(?:_[a-z0-9]+)+\]?[ \t]*$/gm, '').replace(/\n{3,}/g, '\n\n').trim().replace(fechamento, '').trim();
    if (abertura.test(t)) {
        t = t.replace(abertura, '');
        t = t.charAt(0).toUpperCase() + t.slice(1);
    }
    return t || texto.trim();
}

const MAX_RODADAS = 4;
export const NAO_CONSEGUIU =
    'Ih, não consegui fazer isso agora. Pede de novo de um jeito bem direto, tipo "gera um Pix de R$ 25" ou "faz o link do WhatsApp pro 66 99876-5432", que eu resolvo.';

/** Apaga links que não vieram de uma ferramenta nem do usuário (modelos pequenos inventam URLs de exemplo). */
export function removerLinksInventados(texto: string, fontes: string): string {
    return texto
        .replace(/<(https?:\/\/[^\s>]+)>/g, '$1') // <url> → url
        .replace(/https?:\/\/[^\s)<>]+/g, (url) => (fontes.includes(url) ? url : ''))
        .replace(/[ \t]+\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

/**
 * A resposta parece uma ferramenta que não foi chamada de verdade? Ex.: "gerar_pix({...})",
 * ou "vou gerar o Pix" / "aqui está o código Pix" sem cartão.
 */
export function pareceChamadaEmTexto(texto: string): boolean {
    const chamadaEscrita = /\b\w*(pix|cnpj|cep|preco|documento|feriado|dias_uteis|whatsapp|cotacao|taxa|boleto|parcel)\w*\s*\(/i.test(texto);
    // Prometeu fazer algo que só uma ferramenta faz, mas não chamou nenhuma.
    const prometeu =
        /\b(vou (montar|gerar|fazer|criar|calcular|consultar|configurar)|gerando|montando|calculando|aqui est[áa] o (c[óo]digo|link)|segue o (c[óo]digo|link)|j[áa] est[áa] (gerad|pront)|foi gerad|pronto, o (c[óo]digo|pix|link))/i.test(texto) &&
        /\b(pix|link|whatsapp|zap|qr|pre[çc]o|cnpj|cep|boleto|parcela)/i.test(texto);
    return chamadaEscrita || prometeu;
}

/** A tela mostra texto puro: tira o markdown que modelos pequenos insistem em usar. */
export function limparMarkdown(texto: string): string {
    return texto
        .replace(/```[a-z]*\n?/gi, '') // blocos de código
        .replace(/<a\s[^>]*href=["']([^"']+)["'][^>]*>.*?<\/a>/gis, '$1') // <a href="url">texto</a> → url
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/?(?:a|b|i|u|p|em|strong|ul|ol|li|div|span)(?:\s[^>]*)?\/?>/gi, '')
        .replace(/!\[[^\]]*\]\(([^)\s]+)\)/g, '$1') // ![texto](url) → url
        .replace(/\[([^\]]*)\]\(([^)\s]+)\)/g, (_, rotulo: string, url: string) => (!rotulo.trim() || rotulo === url ? url : `${rotulo}: ${url}`))
        .replace(/\*\*(.+?)\*\*/g, '$1')
        .replace(/__(.+?)__/g, '$1')
        .replace(/^#{1,6}\s+/gm, '')
        .replace(/\\\[|\\\]|\\\(|\\\)/g, '')
        .trim();
}

export async function responder(
    historico: Mensagem[],
    config: Config,
    opcoes: {
        fetchIa?: typeof fetch;
        fetchFerramentas?: typeof fetch;
        /** Dispara quando a pessoa sai da página: para a IA na hora. */
        sinal?: AbortSignal;
    } = {},
): Promise<{ resposta: string; cartoes: Cartao[] }> {
    const f = opcoes.fetchIa ?? fetch;
    const hoje = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });
    const mensagens: MensagemApi[] = [{ role: 'system', content: `${SISTEMA}\nHoje é ${hoje} (AAAA-MM-DD).` }, ...historico];
    const cartoes: Cartao[] = [];
    let insistiu = false;

    for (let rodada = 0; rodada < MAX_RODADAS; rodada++) {
        opcoes.sinal?.throwIfAborted();
        const prazo = AbortSignal.timeout(config.timeoutIaMs);
        const resposta = await f(`${config.baseUrl}/chat/completions`, {
            method: 'POST',
            headers: {
                'content-type': 'application/json',
                ...(config.apiKey ? { authorization: `Bearer ${config.apiKey}` } : {}),
            },
            body: JSON.stringify({ model: config.modelo, messages: mensagens, tools: DEFINICOES, max_tokens: 1024 }),
            signal: opcoes.sinal ? AbortSignal.any([prazo, opcoes.sinal]) : prazo,
        });
        if (!resposta.ok) throw new Error(`O provedor de IA respondeu com erro (${resposta.status}).`);
        const json = (await resposta.json()) as { choices?: { message?: { content?: string | null; tool_calls?: ChamadaFerramenta[] } }[] };
        const mensagem = json.choices?.[0]?.message;
        if (!mensagem) throw new Error('Resposta vazia do provedor de IA.');

        const chamadas = mensagem.tool_calls ?? [];
        // Modelo pequeno às vezes escreve a chamada como texto ("gerar_pix({...})"): pede de novo, uma vez.
        if (chamadas.length === 0 && !insistiu && cartoes.length === 0 && pareceChamadaEmTexto(mensagem.content ?? '') && rodada < MAX_RODADAS - 1) {
            insistiu = true;
            mensagens.push({ role: 'assistant', content: mensagem.content ?? '' });
            mensagens.push({ role: 'user', content: 'Você escreveu a chamada da ferramenta como texto. Chame a ferramenta de verdade agora, sem texto.' });
            continue;
        }
        // Mesmo depois de insistir, diz que fez sem ter feito: melhor admitir do que mentir (ex.: "o Pix já está gerado").
        if (chamadas.length === 0 && insistiu && cartoes.length === 0 && pareceChamadaEmTexto(mensagem.content ?? '')) {
            return { resposta: NAO_CONSEGUIU, cartoes };
        }
        if (chamadas.length === 0) {
            const fontes = mensagens.filter((m) => m.role === 'tool' || m.role === 'user').map((m) => m.content ?? '').join('\n');
            return { resposta: tirarJeitoDeRobo(removerLinksInventados(limparMarkdown(mensagem.content ?? ''), fontes)), cartoes };
        }

        mensagens.push({ role: 'assistant', content: mensagem.content ?? null, tool_calls: chamadas });
        for (const chamada of chamadas) {
            let args: Record<string, unknown> = {};
            try {
                args = JSON.parse(chamada.function.arguments || '{}');
            } catch {
                /* argumentos inválidos: a ferramenta responde com erro de validação */
            }
            const conversa = {
                usuario: historico.filter((m) => m.role === 'user').map((m) => m.content).join('\n'),
                recente: historico.slice(-2).map((m) => m.content).join('\n'),
                tudo: mensagens.filter((m) => m.role !== 'system').map((m) => m.content ?? '').join('\n'),
            };
            const { resultado, cartao } = await executar(chamada.function.name, args, config, opcoes.fetchFerramentas, conversa);
            if (cartao) cartoes.push(cartao);
            mensagens.push({ role: 'tool', tool_call_id: chamada.id, content: resultado });
        }
    }
    return { resposta: 'Não consegui concluir agora. Pode reformular o pedido?', cartoes };
}

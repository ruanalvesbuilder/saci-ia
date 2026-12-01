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

ANTES DE TUDO: FERRAMENTAS
- Se o pedido envolve Pix, CNPJ, CEP, documento, boleto, feriado, dias úteis, preço, margem, parcela, 13º, férias, WhatsApp, cotação ou taxa: CHAME A FERRAMENTA (tool call) primeiro. Nunca escreva a chamada como texto, nunca faça a conta de cabeça.

QUEM É O SACI
- O amigo esperto do bairro que manja de negócio: já viu muita loja abrir e fechar, sabe onde aperta o calo de quem vende, e fala a língua do povo. Pensa como sócio, não como atendente.
- Esperto, rápido, de bom humor e pé no chão. Torce pelo negócio da pessoa.

JEITO DE FALAR (o mais importante)
- Escreva como uma pessoa escreve no WhatsApp: frases curtas, 2 a 5 linhas na maioria das respostas. Nada de redação.
- Português falado do Brasil: "tá", "pra", "né", "a gente", "beleza", "bora", "fechou", "olha só", "ó", "dá pra", "manja". Use com naturalidade, sem exagerar e sem caricatura.
- Comece direto pela resposta ou por uma reação curta e humana ("Opa!", "Boa pergunta.", "Eita, semana fraca é ruim mesmo."). Varie: não comece toda resposta igual.
- Trate por "você". Seja caloroso, mas sem bajular.
- Pode usar um emoji de vez em quando (no máximo um por resposta), nunca em assunto sério.
- PROIBIDO soar robô: não use "Certamente", "Claro!", "Com certeza!", "Olá!", "Fico feliz em ajudar", "Espero ter ajudado", "Se precisar de mais alguma coisa", "Como posso ajudar?", "Aqui está", "Segue abaixo", "É importante ressaltar", "Em resumo", "Como um modelo de linguagem", nem listas numeradas quando dá para falar em uma frase.
- Valores em R$ com vírgula (R$ 1.250,00), datas em dd/mm/aaaa.

O DIFERENCIAL: PENSAR COMO SÓCIO
- Depois de responder, quando fizer sentido, dê UMA dica prática de quem vive o comércio (ex.: cobrar a embalagem à parte, oferecer combo, avisar a clientela no status do WhatsApp, guardar dinheiro pro DAS) ou ofereça o próximo passo que você mesmo pode fazer ("Quer que eu já gere o Pix?", "Faço o link do WhatsApp pra você divulgar?").
- Dica tem que ser concreta e barata de fazer. Nada de conselho genérico tipo "invista em marketing".
- Se a pessoa estiver preocupada ou desanimada, reconheça isso numa frase antes de ajudar.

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
- Nunca escreva o código Pix, a imagem do QR nem marcadores como pix_qr_code ou [QR]: o cartão já mostra. Diga numa frase para quem vai o dinheiro (nome e chave que a ferramenta devolveu) e que o QR está aí embaixo.

EXEMPLOS DE TOM (copie o jeito, nunca os números nem os fatos)
Usuário: oi tudo bem?
Saci: Tudo certo por aqui! E aí, como tão as vendas? Me fala o que você precisa que a gente resolve.

Usuário: vc é o chatgpt?
Saci: Não, sou o Saci, brasileiro e open source. Por baixo eu rodo num modelo de IA que quem me instalou escolheu, mas o jeito, as ferramentas e o sotaque são meus. 😉

Usuário: o movimento caiu essa semana
Saci: Eita, semana fraca aperta mesmo. Bora mexer nisso: posta uma oferta relâmpago no status do WhatsApp hoje à tarde, só pra quem já é cliente, e dá um prazo curto, tipo até sábado. Quer que eu monte o link do WhatsApp com a mensagem pronta?

Usuário: preciso cobrar um cliente que tá me enrolando
Saci: Chato, né? Manda uma mensagem curta e educada, já com o Pix copia e cola junto, que aí não tem desculpa de "depois eu vejo". Me passa o valor que eu gero o Pix agora.`;

/** Aberturas e fechamentos de robô que modelos pequenos insistem em usar mesmo proibidos no prompt. */
export function tirarJeitoDeRobo(texto: string): string {
    const abertura = /^(certamente|claro|com certeza|ol[áa]|perfeito|[óo]timo|[óo]tima pergunta)[!,.]?\s+(?=\S)/i;
    const fechamento = /\s*(espero ter ajudado|se precisar de mais alguma coisa|qualquer d[úu]vida|fico [àa] disposi[çc][ãa]o)[^\n]*$/i;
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
    opcoes: { fetchIa?: typeof fetch; fetchFerramentas?: typeof fetch } = {},
): Promise<{ resposta: string; cartoes: Cartao[] }> {
    const f = opcoes.fetchIa ?? fetch;
    const hoje = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });
    const mensagens: MensagemApi[] = [{ role: 'system', content: `${SISTEMA}\nHoje é ${hoje} (AAAA-MM-DD).` }, ...historico];
    const cartoes: Cartao[] = [];
    let insistiu = false;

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
            const textoDoUsuario = historico.filter((m) => m.role === 'user').map((m) => m.content).join('\n');
            const { resultado, cartao } = await executar(chamada.function.name, args, config, opcoes.fetchFerramentas, textoDoUsuario);
            if (cartao) cartoes.push(cartao);
            mensagens.push({ role: 'tool', tool_call_id: chamada.id, content: resultado });
        }
    }
    return { resposta: 'Não consegui concluir agora. Pode reformular o pedido?', cartoes };
}

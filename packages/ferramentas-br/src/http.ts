export interface Opcoes {
    /** Permite trocar o fetch (testes, proxy, cache). Padrão: fetch global. */
    fetch?: typeof fetch;
    /** Tempo máximo em milissegundos. Padrão: 8000. */
    timeoutMs?: number;
    /** Espera antes de tentar de novo quando o serviço limita consultas (HTTP 429). Padrão: 1500. */
    esperaLimiteMs?: number;
    /** Identificação enviada ao serviço. A BrasilAPI recusa consultas de CNPJ sem User-Agent. */
    userAgent?: string;
}

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function buscarJson<T>(url: string, opcoes: Opcoes, mensagem404: string): Promise<T> {
    const f = opcoes.fetch ?? fetch;
    let resposta: Response | undefined;
    // A BrasilAPI limita consultas seguidas (429): tenta mais uma vez depois de uma pausa curta.
    for (let tentativa = 0; tentativa < 2; tentativa++) {
        if (tentativa > 0) await esperar(opcoes.esperaLimiteMs ?? 1500);
        try {
            resposta = await f(url, {
                headers: { 'user-agent': opcoes.userAgent ?? 'ferramentas-br/0.3', accept: 'application/json' },
                signal: AbortSignal.timeout(opcoes.timeoutMs ?? 8000),
            });
        } catch {
            throw new Error('Serviço indisponível no momento. Tente de novo em instantes.');
        }
        if (resposta.status !== 429) break;
    }
    if (!resposta) throw new Error('Serviço indisponível no momento. Tente de novo em instantes.');
    if (resposta.status === 404) throw new Error(mensagem404);
    if (resposta.status === 429) throw new Error('Muitas consultas seguidas no serviço público. Tente de novo em alguns segundos.');
    if (!resposta.ok) throw new Error(`Serviço respondeu com erro (${resposta.status}).`);
    return (await resposta.json()) as T;
}

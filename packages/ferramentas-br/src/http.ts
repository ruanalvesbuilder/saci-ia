export interface Opcoes {
    /** Permite trocar o fetch (testes, proxy, cache). Padrão: fetch global. */
    fetch?: typeof fetch;
    /** Tempo máximo em milissegundos. Padrão: 8000. */
    timeoutMs?: number;
}

export async function buscarJson<T>(url: string, opcoes: Opcoes, mensagem404: string): Promise<T> {
    const f = opcoes.fetch ?? fetch;
    let resposta: Response;
    try {
        resposta = await f(url, { signal: AbortSignal.timeout(opcoes.timeoutMs ?? 8000) });
    } catch {
        throw new Error('Serviço indisponível no momento. Tente de novo em instantes.');
    }
    if (resposta.status === 404) throw new Error(mensagem404);
    if (!resposta.ok) throw new Error(`Serviço respondeu com erro (${resposta.status}).`);
    return (await resposta.json()) as T;
}

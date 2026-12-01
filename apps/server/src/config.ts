export type Provedor = 'ollama' | 'anthropic' | 'openai';

export interface Config {
    provedor: Provedor;
    baseUrl: string;
    modelo: string;
    apiKey: string | null;
    porta: number;
    /** Tempo máximo de cada resposta da IA, em ms. IA local em CPU é lenta: padrão de 5 minutos. */
    timeoutIaMs: number;
    pix: { chave: string | null; nome: string | null; cidade: string | null };
    /** Endereço do serviço de voz (whisper.cpp). null = microfone desligado. */
    vozUrl: string | null;
}

export const PADROES: Record<Provedor, { baseUrl: string; modelo: string }> = {
    ollama: { baseUrl: 'http://localhost:11434/v1', modelo: 'qwen2.5:7b' },
    anthropic: { baseUrl: 'https://api.anthropic.com/v1', modelo: 'claude-haiku-5-5' },
    openai: { baseUrl: 'https://api.openai.com/v1', modelo: '' },
};

export function lerConfig(env: NodeJS.ProcessEnv = process.env): Config {
    const provedor = (env.SACI_PROVEDOR ?? 'ollama') as Provedor;
    if (!(provedor in PADROES)) throw new Error('SACI_PROVEDOR deve ser ollama, anthropic ou openai.');
    const padrao = PADROES[provedor];
    const modelo = env.SACI_MODELO || padrao.modelo;
    if (!modelo) throw new Error('Defina SACI_MODELO para este provedor.');
    const apiKey = env.SACI_API_KEY || null;
    if (provedor !== 'ollama' && !apiKey) throw new Error('Defina SACI_API_KEY para usar este provedor.');
    return {
        provedor,
        baseUrl: (env.SACI_BASE_URL || padrao.baseUrl).replace(/\/$/, ''),
        modelo,
        apiKey,
        porta: Number(env.PORT) || 3000,
        timeoutIaMs: Number(env.SACI_TIMEOUT_MS) || 300_000,
        pix: { chave: env.SACI_PIX_CHAVE || null, nome: env.SACI_PIX_NOME || null, cidade: env.SACI_PIX_CIDADE || null },
        vozUrl: env.SACI_VOZ_URL ? env.SACI_VOZ_URL.replace(/\/$/, '') : null,
    };
}

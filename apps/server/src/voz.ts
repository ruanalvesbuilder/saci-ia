// Voz para texto: repassa um WAV ao whisper.cpp (servidor local) e devolve o texto em português.
// O áudio não é gravado em disco; só passa pela memória até o serviço de voz.

/** Tamanho máximo aceito: ~60 s de WAV mono 16 kHz 16 bits (1,92 MB) com folga. */
export const LIMITE_AUDIO = 2_500_000;

export const VOCABULARIO = 'Conversa com o Saci, assistente de negócios: Pix, CNPJ, CPF, CEP, MEI, boleto, Simples Nacional, nota fiscal, 13º, dias úteis.';

export function ehWav(audio: Uint8Array): boolean {
    const texto = (i: number) => String.fromCharCode(...audio.subarray(i, i + 4));
    return audio.length > 44 && texto(0) === 'RIFF' && texto(8) === 'WAVE';
}

/** Junta os segmentos e tira marcas que o Whisper põe em trechos sem fala, como [Música] ou (risos). */
export function limparTranscricao(texto: string): string {
    return texto
        .replace(/\[[^\]]*\]|\([^)]*\)/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

export async function transcrever(audio: Uint8Array, urlVoz: string, f: typeof fetch = fetch, timeoutMs = 60_000): Promise<string> {
    if (!ehWav(audio)) throw new Error('Áudio inválido: envie WAV.');
    if (audio.length > LIMITE_AUDIO) throw new Error('Áudio longo demais: até 60 segundos.');
    const form = new FormData();
    form.append('file', new Blob([new Uint8Array(audio)],{ type: 'audio/wav' }), 'fala.wav');
    form.append('language', 'pt');
    form.append('response_format', 'json');
    form.append('temperature', '0');
    // Dica de vocabulário: sem ela o Whisper ouve "piques" no lugar de "Pix".
    form.append('prompt', VOCABULARIO);
    const r = await f(`${urlVoz}/inference`, { method: 'POST', body: form, signal: AbortSignal.timeout(timeoutMs) });
    if (!r.ok) throw new Error(`Serviço de voz respondeu ${r.status}.`);
    const dados = (await r.json()) as { text?: string; error?: string };
    if (dados.error) throw new Error(`Serviço de voz: ${dados.error}`);
    return limparTranscricao(dados.text ?? '');
}

/** O serviço de voz está no ar? (resposta rápida para mostrar ou esconder o microfone). */
export async function vozDisponivel(urlVoz: string | null, f: typeof fetch = fetch): Promise<boolean> {
    if (!urlVoz) return false;
    try {
        const r = await f(`${urlVoz}/`, { signal: AbortSignal.timeout(1500) });
        return r.ok;
    } catch {
        return false;
    }
}

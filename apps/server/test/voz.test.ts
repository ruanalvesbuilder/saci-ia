import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ehWav, limparTranscricao, transcrever, vozDisponivel } from '../src/voz.js';

/** WAV mínimo válido: cabeçalho de 44 bytes + algumas amostras de silêncio. */
function wav(amostras = 16): Uint8Array {
    const b = Buffer.alloc(44 + amostras * 2);
    b.write('RIFF', 0);
    b.writeUInt32LE(36 + amostras * 2, 4);
    b.write('WAVE', 8);
    b.write('fmt ', 12);
    b.writeUInt32LE(16, 16);
    b.writeUInt16LE(1, 20);
    b.writeUInt16LE(1, 22);
    b.writeUInt32LE(16000, 24);
    b.writeUInt32LE(32000, 28);
    b.writeUInt16LE(2, 32);
    b.writeUInt16LE(16, 34);
    b.write('data', 36);
    b.writeUInt32LE(amostras * 2, 40);
    return new Uint8Array(b);
}

test('reconhece WAV e recusa outro formato', () => {
    assert.equal(ehWav(wav()), true);
    assert.equal(ehWav(new TextEncoder().encode('isto não é áudio, é só um texto qualquer comprido')), false);
});

test('limpa marcas de trecho sem fala', () => {
    assert.equal(limparTranscricao(' [Música]  gera um pix de 25 reais (risos) '), 'gera um pix de 25 reais');
});

test('envia o áudio em português ao whisper e devolve o texto', async () => {
    let recebido: FormData | null = null;
    let url = '';
    const f = (async (u: string, init: RequestInit) => {
        url = u;
        recebido = init.body as FormData;
        return new Response(JSON.stringify({ text: ' Gera um Pix de 25 reais.\n' }), { status: 200 });
    }) as unknown as typeof fetch;
    const texto = await transcrever(wav(), 'http://voz:8080', f);
    assert.equal(texto, 'Gera um Pix de 25 reais.');
    assert.equal(url, 'http://voz:8080/inference');
    assert.equal(recebido!.get('language'), 'pt');
    assert.match(String(recebido!.get('prompt')), /Pix/);
    assert.ok(recebido!.get('file') instanceof Blob);
});

test('recusa áudio que não é WAV sem chamar o serviço', async () => {
    let chamou = false;
    const f = (async () => {
        chamou = true;
        return new Response('{}');
    }) as unknown as typeof fetch;
    await assert.rejects(transcrever(new Uint8Array(100), 'http://voz:8080', f), /WAV/);
    assert.equal(chamou, false);
});

test('erro do serviço de voz vira mensagem clara', async () => {
    const f = (async () => new Response('falhou', { status: 500 })) as unknown as typeof fetch;
    await assert.rejects(transcrever(wav(), 'http://voz:8080', f), /500/);
});

test('microfone some sem serviço de voz configurado ou no ar', async () => {
    assert.equal(await vozDisponivel(null), false);
    const fora = (async () => {
        throw new Error('ECONNREFUSED');
    }) as unknown as typeof fetch;
    assert.equal(await vozDisponivel('http://voz:8080', fora), false);
    const noAr = (async () => new Response('ok')) as unknown as typeof fetch;
    assert.equal(await vozDisponivel('http://voz:8080', noAr), true);
});

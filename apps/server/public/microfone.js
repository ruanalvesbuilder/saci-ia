// Microfone: grava a fala, converte para WAV 16 kHz mono no navegador e manda ao servidor transcrever.
// O texto vai para o campo de mensagem; a pessoa confere antes de enviar.

const LIMITE_S = 60;
const TAXA = 16000;

/** Áudio gravado (webm/ogg) → WAV PCM 16 bits, mono, 16 kHz, que é o que o Whisper espera. */
async function paraWav(blob) {
    const dados = await blob.arrayBuffer();
    const ctx = new AudioContext();
    let original;
    try {
        original = await ctx.decodeAudioData(dados);
    } finally {
        ctx.close();
    }
    const quadros = Math.ceil(original.duration * TAXA);
    const offline = new OfflineAudioContext(1, quadros, TAXA);
    const fonte = offline.createBufferSource();
    fonte.buffer = original;
    fonte.connect(offline.destination);
    fonte.start();
    const pcm = (await offline.startRendering()).getChannelData(0);

    const buffer = new ArrayBuffer(44 + pcm.length * 2);
    const v = new DataView(buffer);
    const texto = (pos, s) => [...s].forEach((c, i) => v.setUint8(pos + i, c.charCodeAt(0)));
    texto(0, 'RIFF');
    v.setUint32(4, 36 + pcm.length * 2, true);
    texto(8, 'WAVE');
    texto(12, 'fmt ');
    v.setUint32(16, 16, true);
    v.setUint16(20, 1, true);
    v.setUint16(22, 1, true);
    v.setUint32(24, TAXA, true);
    v.setUint32(28, TAXA * 2, true);
    v.setUint16(32, 2, true);
    v.setUint16(34, 16, true);
    texto(36, 'data');
    v.setUint32(40, pcm.length * 2, true);
    for (let i = 0; i < pcm.length; i++) {
        const s = Math.max(-1, Math.min(1, pcm[i]));
        v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    }
    return new Blob([buffer], { type: 'audio/wav' });
}

/**
 * Liga o botão de microfone.
 * @param {{ botao: HTMLButtonElement, tempo: HTMLElement, campo: HTMLTextAreaElement, aoTexto: (t: string) => void, aoErro: (m: string) => void }} o
 */
export function ligarMicrofone({ botao, tempo, campo, aoTexto, aoErro }) {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') return;
    botao.hidden = false;

    let gravador = null;
    let relogio = null;
    let inicio = 0;

    function estado(nome) {
        botao.classList.toggle('gravando', nome === 'gravando');
        botao.classList.toggle('ouvindo', nome === 'transcrevendo');
        botao.disabled = nome === 'transcrevendo';
        botao.setAttribute('aria-label', nome === 'gravando' ? 'Parar e transcrever' : 'Falar em vez de digitar');
        botao.setAttribute('aria-pressed', String(nome === 'gravando'));
        if (nome !== 'gravando') tempo.textContent = nome === 'transcrevendo' ? '…' : '';
    }

    async function transcrever(blob) {
        estado('transcrevendo');
        const placeholder = campo.placeholder;
        campo.placeholder = 'Entendendo o que você falou…';
        try {
            const wav = await paraWav(blob);
            const r = await fetch('/api/transcrever', { method: 'POST', headers: { 'content-type': 'audio/wav' }, body: wav });
            const dados = await r.json();
            if (!r.ok) throw new Error(dados.erro || 'Não deu para transcrever.');
            if (dados.texto) aoTexto(dados.texto);
            else aoErro('Não ouvi nada. Fale mais perto do microfone.');
        } catch (erro) {
            aoErro(erro.message);
        } finally {
            campo.placeholder = placeholder;
            estado('parado');
        }
    }

    async function comecar() {
        let fluxo;
        try {
            fluxo = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
        } catch {
            aoErro('Sem acesso ao microfone. Libere a permissão no navegador.');
            return;
        }
        const partes = [];
        gravador = new MediaRecorder(fluxo);
        gravador.addEventListener('dataavailable', (e) => e.data.size && partes.push(e.data));
        gravador.addEventListener('stop', () => {
            fluxo.getTracks().forEach((t) => t.stop());
            clearInterval(relogio);
            gravador = null;
            const blob = new Blob(partes, { type: partes[0]?.type || 'audio/webm' });
            if (Date.now() - inicio < 400) return estado('parado');
            transcrever(blob);
        });
        gravador.start();
        inicio = Date.now();
        estado('gravando');
        tempo.textContent = '0:00';
        relogio = setInterval(() => {
            const s = Math.floor((Date.now() - inicio) / 1000);
            tempo.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
            if (s >= LIMITE_S) parar();
        }, 250);
    }

    function parar() {
        if (gravador?.state === 'recording') gravador.stop();
    }

    botao.addEventListener('click', () => (gravador ? parar() : comecar()));
    // Esc cancela a gravação sem transcrever.
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && gravador) {
            inicio = Date.now();
            parar();
        }
    });
}

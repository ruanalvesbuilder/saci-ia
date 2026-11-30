/**
 * Gera o código Pix "copia e cola" (BR Code estático) no padrão EMV do Banco Central.
 * Só gera o texto do QR Code: não movimenta dinheiro nem acessa banco.
 */

export interface DadosPix {
    /** Chave Pix: CPF/CNPJ, e-mail, telefone (+55...) ou chave aleatória. */
    chave: string;
    /** Nome de quem recebe (até 25 caracteres, sem acento). */
    nome: string;
    /** Cidade de quem recebe (até 15 caracteres, sem acento). */
    cidade: string;
    /** Valor em reais. Omitir deixa o valor livre para quem paga. */
    valor?: number;
    /** Mensagem exibida para quem paga. */
    descricao?: string;
    /** Identificador da cobrança (até 25 caracteres alfanuméricos). Padrão: "***". */
    txid?: string;
}

function campo(id: string, valor: string): string {
    return id + String(valor.length).padStart(2, '0') + valor;
}

function semAcento(texto: string, max: number): string {
    return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\x20-\x7E]/g, '').trim().slice(0, max);
}

/** CRC16-CCITT (polinômio 0x1021, valor inicial 0xFFFF), exigido no campo 63. */
export function crc16(payload: string): string {
    let crc = 0xffff;
    for (let i = 0; i < payload.length; i++) {
        crc ^= payload.charCodeAt(i) << 8;
        for (let b = 0; b < 8; b++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
    return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function gerarPix(dados: DadosPix): string {
    const chave = dados.chave.trim();
    if (!chave) throw new Error('Informe a chave Pix.');
    const nome = semAcento(dados.nome, 25);
    const cidade = semAcento(dados.cidade, 15);
    if (!nome || !cidade) throw new Error('Informe nome e cidade de quem recebe.');
    if (dados.valor !== undefined && !(dados.valor > 0 && dados.valor < 1e10)) throw new Error('Valor inválido.');
    const txid = (dados.txid ?? '***').replace(/[^A-Za-z0-9*]/g, '').slice(0, 25) || '***';

    let conta = campo('00', 'br.gov.bcb.pix') + campo('01', chave);
    if (dados.descricao) {
        const livre = 99 - conta.length - 4;
        const descricao = semAcento(dados.descricao, livre);
        if (descricao) conta += campo('02', descricao);
    }
    if (conta.length > 99) throw new Error('Chave Pix longa demais.');

    let payload =
        campo('00', '01') +
        campo('26', conta) +
        campo('52', '0000') +
        campo('53', '986') +
        (dados.valor !== undefined ? campo('54', dados.valor.toFixed(2)) : '') +
        campo('58', 'BR') +
        campo('59', nome) +
        campo('60', cidade) +
        campo('62', campo('05', txid)) +
        '6304';
    return payload + crc16(payload);
}

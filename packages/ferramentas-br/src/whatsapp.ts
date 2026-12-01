import { analisarTelefone } from './telefone.js';

/**
 * Link "clique para conversar" do WhatsApp (wa.me), com mensagem pronta opcional.
 * Sem telefone, gera o link que abre o WhatsApp para escolher o contato.
 */
export function linkWhatsApp(telefone?: string, mensagem?: string): string {
    const texto = mensagem?.trim() ? `?text=${encodeURIComponent(mensagem.trim())}` : '';
    if (!telefone?.trim()) {
        if (!texto) throw new Error('Informe o telefone, a mensagem ou os dois.');
        return `https://wa.me/${texto}`;
    }
    const numero = analisarTelefone(telefone).e164.slice(1);
    return `https://wa.me/${numero}${texto}`;
}

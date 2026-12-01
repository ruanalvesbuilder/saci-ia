import { buscarJson, type Opcoes } from './http.js';
import { somarDiasUteis } from './dias-uteis.js';
import { isoData, lerData } from './util.js';

export interface Cotacao {
    moeda: string;
    data: string;
    /** Cotação de fechamento (PTAX do Banco Central), em reais. */
    compra: number;
    venda: number;
    horario: string | null;
}

interface RespostaCambio {
    moeda: string;
    data: string;
    cotacoes: { cotacao_compra: number; cotacao_venda: number; data_hora_cotacao?: string; tipo_boletim?: string }[];
}

/** Cotação de moeda estrangeira em reais (PTAX do Banco Central, via BrasilAPI). Dia sem pregão não tem cotação. */
export async function cotacaoMoeda(moeda: string, data?: string, opcoes: Opcoes = {}): Promise<Cotacao> {
    const m = String(moeda ?? '').trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(m)) throw new Error('Moeda inválida: use o código de 3 letras (USD, EUR, ARS...).');
    if (data) return cotacaoDoDia(m, isoData(lerData(data)), opcoes);
    // Sem data: a PTAX de hoje só sai à tarde; volta dia útil a dia útil até achar a última cotação.
    let dia = isoData(new Date());
    for (let tentativa = 0; ; tentativa++) {
        try {
            return await cotacaoDoDia(m, dia, opcoes);
        } catch (erro) {
            if (tentativa >= 5 || !(erro as Error).message.startsWith('Sem cotação')) throw erro;
            dia = somarDiasUteis(dia, -1);
        }
    }
}

async function cotacaoDoDia(m: string, dia: string, opcoes: Opcoes): Promise<Cotacao> {
    const r = await buscarJson<RespostaCambio>(
        `https://brasilapi.com.br/api/cambio/v1/cotacao/${m}/${dia}`,
        opcoes,
        `Sem cotação de ${m} em ${dia} (fim de semana, feriado ou moeda não acompanhada pelo Banco Central).`,
    );
    const lista = r.cotacoes ?? [];
    const fechamento = lista.find((c) => c.tipo_boletim === 'FECHAMENTO PTAX') ?? lista.at(-1);
    if (!fechamento) throw new Error(`Sem cotação de ${m} em ${dia}.`);
    return { moeda: m, data: dia, compra: fechamento.cotacao_compra, venda: fechamento.cotacao_venda, horario: fechamento.data_hora_cotacao ?? null };
}

export interface Taxa {
    nome: string;
    /** Percentual ao ano. */
    valor: number;
}

/** Taxa de referência atual em % ao ano: Selic, CDI ou IPCA acumulado em 12 meses (BrasilAPI). */
export async function consultarTaxa(sigla: string, opcoes: Opcoes = {}): Promise<Taxa> {
    const s = String(sigla ?? '').trim().toUpperCase();
    if (!['SELIC', 'CDI', 'IPCA'].includes(s)) throw new Error('Taxa inválida: use Selic, CDI ou IPCA.');
    const r = await buscarJson<{ nome: string; valor: number }>(`https://brasilapi.com.br/api/taxas/v1/${s}`, opcoes, 'Taxa não encontrada.');
    return { nome: r.nome, valor: r.valor };
}

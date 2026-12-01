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
const NOMES_MOEDA: Record<string, string> = {
    DOLAR: 'USD', 'DÓLAR': 'USD', 'DOLAR AMERICANO': 'USD', 'DÓLAR AMERICANO': 'USD', EURO: 'EUR', LIBRA: 'GBP',
    'PESO ARGENTINO': 'ARS', PESO: 'ARS', IENE: 'JPY', 'FRANCO SUICO': 'CHF', 'FRANCO SUÍÇO': 'CHF',
    'DOLAR CANADENSE': 'CAD', 'DÓLAR CANADENSE': 'CAD', 'DOLAR AUSTRALIANO': 'AUD', 'DÓLAR AUSTRALIANO': 'AUD',
};

/** Aceita código (USD) ou nome em português (dólar, euro, libra...). */
export function codigoMoeda(moeda: string): string {
    const m = String(moeda ?? '').trim().toUpperCase();
    const codigo = NOMES_MOEDA[m] ?? m;
    if (!/^[A-Z]{3}$/.test(codigo)) throw new Error('Moeda inválida: use o código de 3 letras (USD, EUR, ARS...) ou o nome (dólar, euro).');
    return codigo;
}

const semCotacao = (erro: unknown) => {
    const msg = (erro as Error).message;
    // A BrasilAPI responde 404 ou 400 quando o dia não tem PTAX (fim de semana, feriado ou ainda não divulgada).
    return msg.startsWith('Sem cotação') || msg.includes('(400)');
};

export async function cotacaoMoeda(moeda: string, data?: string, opcoes: Opcoes = {}): Promise<Cotacao> {
    const m = codigoMoeda(moeda);
    const hoje = isoData(new Date());
    const pedido = data ? isoData(lerData(data)) : hoje;
    if (pedido < hoje) return cotacaoDoDia(m, pedido, opcoes);
    // Hoje (ou sem data): a PTAX só sai à tarde; volta dia útil a dia útil até achar a última cotação.
    let dia = hoje;
    for (let tentativa = 0; ; tentativa++) {
        try {
            return await cotacaoDoDia(m, dia, opcoes);
        } catch (erro) {
            if (tentativa >= 5 || !semCotacao(erro)) throw erro;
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

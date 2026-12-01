// Configurações feitas pela tela: ficam num arquivo do servidor (nunca no navegador) e valem por cima do .env.
// A chave de API nunca volta para a tela: só se informa se existe e os 4 últimos caracteres.
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { lerConfig, PADROES, type Config, type Provedor } from './config.js';

/** Variáveis que a tela pode mudar. Ficam salvas com os mesmos nomes do .env. */
export const CAMPOS = ['SACI_PROVEDOR', 'SACI_MODELO', 'SACI_BASE_URL', 'SACI_API_KEY', 'SACI_PIX_CHAVE', 'SACI_PIX_NOME', 'SACI_PIX_CIDADE'] as const;
export type Ajustes = Partial<Record<(typeof CAMPOS)[number], string>>;

export function lerAjustes(arquivo: string): Ajustes {
    try {
        const dados = JSON.parse(readFileSync(arquivo, 'utf8')) as Record<string, unknown>;
        const limpo: Ajustes = {};
        for (const campo of CAMPOS) if (typeof dados[campo] === 'string') limpo[campo] = dados[campo] as string;
        return limpo;
    } catch {
        return {};
    }
}

export function salvarAjustes(arquivo: string, ajustes: Ajustes): void {
    mkdirSync(join(arquivo, '..'), { recursive: true });
    writeFileSync(arquivo, JSON.stringify(ajustes, null, 2), { encoding: 'utf8', mode: 0o600 });
}

/** Config final: .env com os ajustes da tela por cima. Ajuste inválido no arquivo não derruba o servidor. */
export function configComAjustes(env: NodeJS.ProcessEnv, ajustes: Ajustes): Config {
    try {
        return lerConfig({ ...env, ...ajustes });
    } catch (erro) {
        console.error(`Configurações salvas ignoradas: ${(erro as Error).message}`);
        return lerConfig(env);
    }
}

function textoCurto(valor: unknown, nome: string, maximo: number): string {
    if (valor === undefined || valor === null) return '';
    if (typeof valor !== 'string') throw new Error(`${nome} inválido.`);
    const t = valor.trim();
    if (t.length > maximo) throw new Error(`${nome} longo demais.`);
    return t;
}

/**
 * Valida o que veio da tela e monta os novos ajustes.
 * Chave em branco mantém a atual, desde que o provedor não mude.
 */
export function montarAjustes(entrada: unknown, atual: Config, env: NodeJS.ProcessEnv): Ajustes {
    if (!entrada || typeof entrada !== 'object') throw new Error('Configuração inválida.');
    const e = entrada as Record<string, unknown>;
    const provedor = textoCurto(e.provedor, 'Provedor', 20) as Provedor;
    if (!(provedor in PADROES)) throw new Error('Escolha Ollama, Claude ou OpenAI.');

    let baseUrl = textoCurto(e.baseUrl, 'Endereço', 300);
    if (!baseUrl) baseUrl = provedor === 'ollama' && (env.SACI_PROVEDOR ?? 'ollama') === 'ollama' && env.SACI_BASE_URL ? env.SACI_BASE_URL : PADROES[provedor].baseUrl;
    let url: URL;
    try {
        url = new URL(baseUrl);
    } catch {
        throw new Error('Endereço inválido: use algo como https://api.exemplo.com/v1.');
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error('O endereço precisa começar com http:// ou https://.');

    const modelo = textoCurto(e.modelo, 'Modelo', 120) || PADROES[provedor].modelo;
    if (!modelo) throw new Error('Informe o modelo (ex.: gpt-4o-mini).');

    const chaveNova = textoCurto(e.apiKey, 'Chave', 400);
    const chave = chaveNova || (provedor === atual.provedor ? atual.apiKey ?? '' : '');
    if (provedor !== 'ollama' && !chave) throw new Error('Cole a chave de API deste provedor.');

    const pix = (e.pix && typeof e.pix === 'object' ? e.pix : {}) as Record<string, unknown>;
    const ajustes: Ajustes = {
        SACI_PROVEDOR: provedor,
        SACI_BASE_URL: baseUrl.replace(/\/$/, ''),
        SACI_MODELO: modelo,
        SACI_API_KEY: provedor === 'ollama' ? '' : chave,
        SACI_PIX_CHAVE: textoCurto(pix.chave, 'Chave Pix', 77),
        SACI_PIX_NOME: textoCurto(pix.nome, 'Nome do recebedor', 25),
        SACI_PIX_CIDADE: textoCurto(pix.cidade, 'Cidade', 15),
    };
    lerConfig({ ...env, ...ajustes }); // mesma validação do .env
    return ajustes;
}

/** O que a tela pode ver. Nunca inclui a chave. */
export function configPublica(config: Config) {
    return {
        provedor: config.provedor,
        modelo: config.modelo,
        baseUrl: config.baseUrl,
        local: config.provedor === 'ollama',
        temChave: Boolean(config.apiKey),
        chaveFinal: config.apiKey ? config.apiKey.slice(-4) : null,
        pix: config.pix,
        padroes: PADROES,
    };
}

/** Senha de administração: SACI_ADMIN_SENHA ou uma gerada na primeira vez e guardada em dados/. */
export function senhaAdmin(pasta: string, env: NodeJS.ProcessEnv): { senha: string; gerada: boolean } {
    if (env.SACI_ADMIN_SENHA) return { senha: env.SACI_ADMIN_SENHA, gerada: false };
    const arquivo = join(pasta, 'senha-admin.txt');
    if (existsSync(arquivo)) return { senha: readFileSync(arquivo, 'utf8').trim(), gerada: false };
    const senha = randomBytes(9).toString('base64url');
    mkdirSync(pasta, { recursive: true });
    writeFileSync(arquivo, senha, { encoding: 'utf8', mode: 0o600 });
    return { senha, gerada: true };
}

export function senhaConfere(dada: unknown, certa: string): boolean {
    if (typeof dada !== 'string' || !dada) return false;
    const a = createHash('sha256').update(dada).digest();
    const b = createHash('sha256').update(certa).digest();
    return timingSafeEqual(a, b);
}

/** Testa se o provedor responde com esses dados (lista de modelos, sem gastar tokens). */
export async function testarConexao(config: Config, f: typeof fetch = fetch): Promise<{ ok: boolean; mensagem: string }> {
    try {
        const r = await f(`${config.baseUrl}/models`, {
            headers: config.apiKey ? { authorization: `Bearer ${config.apiKey}`, 'x-api-key': config.apiKey, 'anthropic-version': '2023-06-01' } : {},
            signal: AbortSignal.timeout(8000),
        });
        if (r.status === 401 || r.status === 403) return { ok: false, mensagem: 'O provedor recusou a chave.' };
        if (!r.ok) return { ok: false, mensagem: `O provedor respondeu ${r.status}.` };
        return { ok: true, mensagem: 'Conexão funcionando.' };
    } catch {
        return { ok: false, mensagem: 'Não consegui alcançar esse endereço.' };
    }
}

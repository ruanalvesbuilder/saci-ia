import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { responder, type Mensagem } from './agente.js';
import { join, resolve } from 'node:path';
import { configComAjustes, configPublica, lerAjustes, montarAjustes, salvarAjustes, senhaAdmin, senhaConfere, testarConexao } from './ajustes.js';
import { lerConfig } from './config.js';
import { LIMITE_AUDIO, ehWav, transcrever, vozDisponivel } from './voz.js';

// Configurações da tela (dados/ajustes.json) valem por cima do .env.
const DADOS = resolve(process.env.SACI_DADOS || 'dados');
const ARQUIVO_AJUSTES = join(DADOS, 'ajustes.json');
let config = configComAjustes(process.env, lerAjustes(ARQUIVO_AJUSTES));
const ADMIN = senhaAdmin(DADOS, process.env);
// Repete a cada início: o log some quando o contêiner é recriado, e sem a senha ninguém entra nas Configurações.
if (!process.env.SACI_ADMIN_SENHA) console.log(`Senha de administração (para a tela de Configurações): ${ADMIN.senha} — troque definindo SACI_ADMIN_SENHA no .env.`);
const PUBLICO = fileURLToPath(new URL('../public/', import.meta.url));
const ARQUIVOS: Record<string, [string, string]> = {
    '/': ['index.html', 'text/html; charset=utf-8'],
    '/app.js': ['app.js', 'text/javascript; charset=utf-8'],
    '/microfone.js': ['microfone.js', 'text/javascript; charset=utf-8'],
    '/configuracoes.js': ['configuracoes.js', 'text/javascript; charset=utf-8'],
    '/tema.js': ['tema.js', 'text/javascript; charset=utf-8'],
    '/style.css': ['style.css', 'text/css; charset=utf-8'],
    '/logo/simbolo-claro.svg': ['logo/simbolo-claro.svg', 'image/svg+xml'],
    '/logo/simbolo-escuro.svg': ['logo/simbolo-escuro.svg', 'image/svg+xml'],
    '/logo/horizontal-claro.svg': ['logo/horizontal-claro.svg', 'image/svg+xml'],
    '/logo/horizontal-escuro.svg': ['logo/horizontal-escuro.svg', 'image/svg+xml'],
    '/logo/favicon-32.png': ['logo/favicon-32.png', 'image/png'],
    '/logo/carregando-claro.svg': ['logo/carregando-claro.svg', 'image/svg+xml'],
    '/logo/carregando-escuro.svg': ['logo/carregando-escuro.svg', 'image/svg+xml'],
    '/logo/saci-balcao.webp': ['logo/saci-balcao.webp', 'image/webp'],
};
const SEGURANCA = {
    'content-security-policy': "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'",
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer',
};

const LIMITE_POR_MINUTO = 30;
const acessos = new Map<string, number[]>();
function dentroDoLimite(ip: string): boolean {
    const agora = Date.now();
    const recentes = (acessos.get(ip) ?? []).filter((t) => agora - t < 60_000);
    recentes.push(agora);
    acessos.set(ip, recentes);
    return recentes.length <= LIMITE_POR_MINUTO;
}

function enviar(res: ServerResponse, status: number, corpo: unknown) {
    res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', ...SEGURANCA });
    res.end(JSON.stringify(corpo));
}

async function lerBytes(req: IncomingMessage, limite: number): Promise<Buffer> {
    let tamanho = 0;
    const partes: Buffer[] = [];
    for await (const parte of req) {
        tamanho += (parte as Buffer).length;
        if (tamanho > limite) throw new Error('Mensagem grande demais.');
        partes.push(parte as Buffer);
    }
    return Buffer.concat(partes);
}

async function lerCorpo(req: IncomingMessage, limite = 64 * 1024): Promise<string> {
    return (await lerBytes(req, limite)).toString('utf8');
}

function validarHistorico(valor: unknown): Mensagem[] {
    if (!Array.isArray(valor) || valor.length === 0 || valor.length > 30) throw new Error('Histórico inválido.');
    return valor.map((m) => {
        const role = (m as Mensagem)?.role;
        const content = (m as Mensagem)?.content;
        if ((role !== 'user' && role !== 'assistant') || typeof content !== 'string' || content.length > 4000) throw new Error('Mensagem inválida.');
        return { role, content };
    });
}

const servidor = createServer(async (req, res) => {
    try {
        const url = new URL(req.url ?? '/', 'http://localhost');
        if (req.method === 'GET' && url.pathname === '/health') return enviar(res, 200, { ok: true });
        if ((req.method === 'GET' || req.method === 'HEAD') && ARQUIVOS[url.pathname]) {
            const [arquivo, tipo] = ARQUIVOS[url.pathname];
            res.writeHead(200, { 'content-type': tipo, ...SEGURANCA });
            return res.end(req.method === 'HEAD' ? undefined : await readFile(PUBLICO + arquivo));
        }
        if (req.method === 'GET' && url.pathname === '/api/info') {
            return enviar(res, 200, { provedor: config.provedor, modelo: config.modelo, local: config.provedor === 'ollama', voz: await vozDisponivel(config.vozUrl) });
        }
        if (req.method === 'POST' && url.pathname === '/api/chat') {
            if (!dentroDoLimite(req.socket.remoteAddress ?? '?')) return enviar(res, 429, { erro: 'Muitas mensagens seguidas. Espere um minuto.' });
            let historico: Mensagem[];
            try {
                historico = validarHistorico(JSON.parse(await lerCorpo(req)).mensagens);
            } catch (erro) {
                return enviar(res, 400, { erro: (erro as Error).message });
            }
            // Pessoa fechou ou recarregou a página: cancela na IA, senão ela segue ocupando a máquina por minutos.
            const saiu = new AbortController();
            res.on('close', () => {
                if (!res.writableFinished) saiu.abort();
            });
            try {
                return enviar(res, 200, await responder(historico, config, { sinal: saiu.signal }));
            } catch (erro) {
                if (saiu.signal.aborted) return;
                console.error(erro);
                return enviar(res, 502, { erro: 'Não consegui falar com a IA. Confira se o provedor está rodando.' });
            }
        }
        if (req.method === 'POST' && url.pathname === '/api/transcrever') {
            if (!config.vozUrl) return enviar(res, 404, { erro: 'Microfone desligado neste servidor.' });
            if (!dentroDoLimite(req.socket.remoteAddress ?? '?')) return enviar(res, 429, { erro: 'Muitos pedidos seguidos. Espere um minuto.' });
            let audio: Buffer;
            try {
                audio = await lerBytes(req, LIMITE_AUDIO);
            } catch {
                return enviar(res, 413, { erro: 'Áudio longo demais: até 60 segundos.' });
            }
            if (!ehWav(audio)) return enviar(res, 400, { erro: 'Áudio inválido: envie WAV.' });
            try {
                return enviar(res, 200, { texto: await transcrever(new Uint8Array(audio), config.vozUrl) });
            } catch (erro) {
                console.error(erro);
                return enviar(res, 502, { erro: 'Não consegui entender o áudio agora. Tente de novo ou digite.' });
            }
        }
        if (req.method === 'GET' && url.pathname === '/api/config') return enviar(res, 200, configPublica(config));
        if (req.method === 'POST' && (url.pathname === '/api/config' || url.pathname === '/api/config/testar' || url.pathname === '/api/config/entrar')) {
            if (!dentroDoLimite(req.socket.remoteAddress ?? '?')) return enviar(res, 429, { erro: 'Muitas tentativas. Espere um minuto.' });
            if (!senhaConfere(req.headers['x-saci-senha'], ADMIN.senha)) return enviar(res, 401, { erro: 'Senha de administração incorreta.' });
            if (url.pathname === '/api/config/entrar') return enviar(res, 200, { ok: true });
            let ajustes;
            try {
                ajustes = montarAjustes(JSON.parse(await lerCorpo(req)), config, process.env);
            } catch (erro) {
                return enviar(res, 400, { erro: (erro as Error).message });
            }
            const candidata = lerConfig({ ...process.env, ...ajustes });
            if (url.pathname === '/api/config/testar') return enviar(res, 200, await testarConexao(candidata));
            salvarAjustes(ARQUIVO_AJUSTES, ajustes);
            config = candidata;
            console.log(`Configurações atualizadas pela tela: ${config.provedor} · ${config.modelo}`);
            return enviar(res, 200, configPublica(config));
        }
        enviar(res, 404, { erro: 'Não encontrado.' });
    } catch (erro) {
        console.error(erro);
        enviar(res, 500, { erro: 'Erro interno.' });
    }
});

servidor.listen(config.porta, () => {
    console.log(`Saci IA rodando em http://localhost:${config.porta} (${config.provedor} · ${config.modelo})`);
});

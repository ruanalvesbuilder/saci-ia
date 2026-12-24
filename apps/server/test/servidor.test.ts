// Sobe o servidor de verdade, com uma IA falsa, para testar o que só aparece no processo inteiro.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SERVIDOR = fileURLToPath(new URL('../src/index.js', import.meta.url));

async function portaLivre(): Promise<number> {
    const s = createServer().listen(0, '127.0.0.1');
    await once(s, 'listening');
    const { port } = s.address() as AddressInfo;
    s.close();
    await once(s, 'close');
    return port;
}

async function subir(env: Record<string, string>) {
    const porta = await portaLivre();
    const { SACI_ADMIN_SENHA: _senha, ...ambiente } = process.env;
    const filho = spawn(process.execPath, [SERVIDOR], { env: { ...ambiente, SACI_PROVEDOR: 'ollama', PORT: String(porta), ...env } });
    let log = '';
    await new Promise<void>((ok, falha) => {
        const prazo = setTimeout(() => falha(new Error(`servidor não subiu: ${log}`)), 15_000);
        const ler = (parte: Buffer) => {
            log += parte;
            if (log.includes('rodando em')) {
                clearTimeout(prazo);
                ok();
            }
        };
        filho.stdout.on('data', ler);
        filho.stderr.on('data', ler);
    });
    return {
        url: `http://127.0.0.1:${porta}`,
        log: () => log,
        async parar() {
            filho.kill();
            if (filho.exitCode === null && filho.signalCode === null) await once(filho, 'exit');
        },
    };
}

test('quem sai da página cancela o pedido na IA', { timeout: 30_000 }, async () => {
    let chegou!: () => void;
    let caiu!: () => void;
    const pedidoChegou = new Promise<void>((ok) => (chegou = ok));
    const pedidoCaiu = new Promise<void>((ok) => (caiu = ok));
    // IA que nunca responde: só anota quando o pedido chega e quando a conexão cai.
    const ia = createServer((req, res) => {
        req.resume();
        res.on('close', () => caiu());
        chegou();
    }).listen(0, '127.0.0.1');
    await once(ia, 'listening');
    const saci = await subir({ SACI_BASE_URL: `http://127.0.0.1:${(ia.address() as AddressInfo).port}/v1`, SACI_DADOS: mkdtempSync(join(tmpdir(), 'saci-')) });
    try {
        const pessoa = new AbortController();
        const pedido = fetch(`${saci.url}/api/chat`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ mensagens: [{ role: 'user', content: 'oi' }] }),
            signal: pessoa.signal,
        }).catch(() => null);
        await pedidoChegou;
        pessoa.abort();
        await pedido;
        await Promise.race([pedidoCaiu, new Promise((_, falha) => setTimeout(() => falha(new Error('a IA continuou trabalhando')), 5_000).unref())]);
        assert.equal((await fetch(`${saci.url}/health`)).status, 200);
    } finally {
        await saci.parar();
        ia.closeAllConnections();
        ia.close();
    }
});

test('a senha gerada aparece no log em todo início, e é sempre a mesma', { timeout: 40_000 }, async () => {
    const dados = mkdtempSync(join(tmpdir(), 'saci-'));
    const senhas: (string | undefined)[] = [];
    for (let i = 0; i < 2; i++) {
        const saci = await subir({ SACI_DADOS: dados });
        senhas.push(saci.log().match(/Configurações\): (\S+)/)?.[1]);
        await saci.parar();
    }
    assert.ok(senhas[0]);
    assert.equal(senhas[1], senhas[0]);
});

test('com SACI_ADMIN_SENHA definida, a senha não vai para o log', { timeout: 20_000 }, async () => {
    const saci = await subir({ SACI_DADOS: mkdtempSync(join(tmpdir(), 'saci-')), SACI_ADMIN_SENHA: 'segredo-de-teste' });
    await saci.parar();
    assert.ok(!saci.log().includes('segredo-de-teste'));
});

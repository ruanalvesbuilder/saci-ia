import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { configComAjustes, configPublica, lerAjustes, montarAjustes, salvarAjustes, senhaAdmin, senhaConfere, testarConexao } from '../src/ajustes.js';
import { lerConfig } from '../src/config.js';

const env = { SACI_PROVEDOR: 'ollama', SACI_BASE_URL: 'http://ollama:11434/v1' };
const atual = lerConfig(env);

test('trocar para Claude exige chave e usa o endereço padrão', () => {
    assert.throws(() => montarAjustes({ provedor: 'anthropic' }, atual, env), /chave/);
    const a = montarAjustes({ provedor: 'anthropic', apiKey: 'sk-ant-123456' }, atual, env);
    assert.equal(a.SACI_BASE_URL, 'https://api.anthropic.com/v1');
    assert.equal(a.SACI_MODELO, 'claude-haiku-5-5');
    assert.equal(a.SACI_API_KEY, 'sk-ant-123456');
});

test('chave em branco mantém a atual no mesmo provedor', () => {
    const comChave = lerConfig({ SACI_PROVEDOR: 'openai', SACI_MODELO: 'gpt-4o-mini', SACI_API_KEY: 'sk-antiga-9999' });
    const a = montarAjustes({ provedor: 'openai', modelo: 'gpt-4o-mini', apiKey: '' }, comChave, {});
    assert.equal(a.SACI_API_KEY, 'sk-antiga-9999');
});

test('Ollama no Docker continua no endereço do .env', () => {
    const a = montarAjustes({ provedor: 'ollama', pix: { chave: 'loja@exemplo.com', nome: 'Loja', cidade: 'Cuiaba' } }, atual, env);
    assert.equal(a.SACI_BASE_URL, 'http://ollama:11434/v1');
    assert.equal(a.SACI_API_KEY, '');
    assert.equal(a.SACI_PIX_NOME, 'Loja');
});

test('recusa provedor desconhecido e endereço que não é http', () => {
    assert.throws(() => montarAjustes({ provedor: 'gemini' }, atual, env), /Ollama, Claude ou OpenAI/);
    assert.throws(() => montarAjustes({ provedor: 'ollama', baseUrl: 'file:///etc/passwd' }, atual, env), /http/);
});

test('a tela nunca recebe a chave, só o final', () => {
    const p = configPublica(lerConfig({ SACI_PROVEDOR: 'anthropic', SACI_API_KEY: 'sk-ant-segredo-ABCD' }));
    assert.equal(p.temChave, true);
    assert.equal(p.chaveFinal, 'ABCD');
    assert.ok(!JSON.stringify(p).includes('segredo'));
});

test('ajustes salvos valem por cima do .env e arquivo ruim é ignorado', () => {
    const pasta = mkdtempSync(join(tmpdir(), 'saci-'));
    const arquivo = join(pasta, 'ajustes.json');
    salvarAjustes(arquivo, { SACI_PROVEDOR: 'openai', SACI_MODELO: 'gpt-4o-mini', SACI_API_KEY: 'sk-x', SACI_BASE_URL: 'https://api.openai.com/v1' });
    assert.equal(configComAjustes(env, lerAjustes(arquivo)).provedor, 'openai');
    assert.equal(configComAjustes(env, { SACI_PROVEDOR: 'anthropic' }).provedor, 'ollama');
    assert.deepEqual(lerAjustes(join(pasta, 'nao-existe.json')), {});
});

test('senha de administração: do .env ou gerada uma vez e guardada', () => {
    assert.equal(senhaAdmin('/nao/usa', { SACI_ADMIN_SENHA: 'abc' }).senha, 'abc');
    const pasta = mkdtempSync(join(tmpdir(), 'saci-'));
    const primeira = senhaAdmin(pasta, {});
    assert.equal(primeira.gerada, true);
    assert.equal(readFileSync(join(pasta, 'senha-admin.txt'), 'utf8'), primeira.senha);
    const segunda = senhaAdmin(pasta, {});
    assert.equal(segunda.gerada, false);
    assert.equal(segunda.senha, primeira.senha);
    assert.equal(senhaConfere(primeira.senha, primeira.senha), true);
    assert.equal(senhaConfere('errada', primeira.senha), false);
    assert.equal(senhaConfere(undefined, primeira.senha), false);
});

test('testar conexão avisa chave recusada e endereço fora do ar', async () => {
    const cfg = lerConfig({ SACI_PROVEDOR: 'openai', SACI_MODELO: 'x', SACI_API_KEY: 'k' });
    const recusa = (async () => new Response('', { status: 401 })) as unknown as typeof fetch;
    assert.match((await testarConexao(cfg, recusa)).mensagem, /recusou/);
    const ok = (async () => new Response('{}', { status: 200 })) as unknown as typeof fetch;
    assert.equal((await testarConexao(cfg, ok)).ok, true);
    const fora = (async () => {
        throw new Error('ECONNREFUSED');
    }) as unknown as typeof fetch;
    assert.equal((await testarConexao(cfg, fora)).ok, false);
});

// Tela de Configurações: troca a IA (Ollama, Claude, OpenAI) e os dados do Pix.
// A senha de administração fica só nesta aba (sessionStorage); a chave de API vai para o servidor e nunca volta.

const painel = document.getElementById('config');
const formSenha = document.getElementById('form-senha');
const formConfig = document.getElementById('form-config');
const campoSenha = document.getElementById('senha-admin');
const erroSenha = document.getElementById('senha-erro');
const status = document.getElementById('config-status');
const $ = (id) => document.getElementById(id);
const CHAVE_SENHA = 'saci.senha-admin';

const EMPRESA = { anthropic: 'a Anthropic (Claude)', openai: 'a OpenAI' };
let atual = null;

function mostrarStatus(texto, tipo) {
    status.textContent = texto;
    status.className = `painel-status ${tipo || ''}`;
    status.hidden = !texto;
}

function provedorEscolhido() {
    return formConfig.querySelector('input[name="provedor"]:checked')?.value || 'ollama';
}

// Ao trocar de provedor, sugere o modelo e o endereço padrão (sem apagar o que a pessoa digitou no mesmo provedor).
function aoTrocarProvedor(inicial = false) {
    const p = provedorEscolhido();
    const padrao = atual.padroes[p];
    const mesmo = p === atual.provedor;
    $('cfg-modelo').value = mesmo ? atual.modelo : padrao.modelo;
    $('cfg-modelo').placeholder = padrao.modelo || 'ex.: gpt-4o-mini';
    $('cfg-endereco').value = mesmo ? atual.baseUrl : '';
    $('cfg-endereco').placeholder = padrao.baseUrl;
    $('bloco-chave').hidden = p === 'ollama';
    $('cfg-chave').value = '';
    $('cfg-chave').placeholder = mesmo && atual.temChave ? `•••• ${atual.chaveFinal} (deixe em branco para manter)` : 'Cole a chave aqui';
    $('aviso-provedor').textContent =
        p === 'ollama' ? 'Roda na sua máquina: nada sai daqui. Mais lento em computador sem placa de vídeo.' : `As conversas vão para ${EMPRESA[p]}. Mais rápido e esperto; cobra por uso.`;
    if (!inicial) mostrarStatus('');
}

function preencher(c) {
    atual = c;
    const radio = formConfig.querySelector(`input[name="provedor"][value="${c.provedor}"]`);
    if (radio) radio.checked = true;
    aoTrocarProvedor(true);
    $('cfg-pix-chave').value = c.pix.chave || '';
    $('cfg-pix-nome').value = c.pix.nome || '';
    $('cfg-pix-cidade').value = c.pix.cidade || '';
}

function dados() {
    return {
        provedor: provedorEscolhido(),
        modelo: $('cfg-modelo').value,
        baseUrl: $('cfg-endereco').value,
        apiKey: $('cfg-chave').value,
        pix: { chave: $('cfg-pix-chave').value, nome: $('cfg-pix-nome').value, cidade: $('cfg-pix-cidade').value },
    };
}

async function chamar(caminho, corpo) {
    const r = await fetch(caminho, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-saci-senha': sessionStorage.getItem(CHAVE_SENHA) || '' },
        body: JSON.stringify(corpo ?? {}),
    });
    const resposta = await r.json().catch(() => ({}));
    if (r.status === 401) {
        sessionStorage.removeItem(CHAVE_SENHA);
        mostrarEtapa('senha');
    }
    if (!r.ok) throw new Error(resposta.erro || 'Algo deu errado.');
    return resposta;
}

function mostrarEtapa(etapa) {
    formSenha.hidden = etapa !== 'senha';
    formConfig.hidden = etapa !== 'config';
    (etapa === 'senha' ? campoSenha : formConfig.querySelector('input[name="provedor"]:checked'))?.focus();
}

async function abrir() {
    mostrarStatus('');
    erroSenha.hidden = true;
    try {
        preencher(await (await fetch('/api/config')).json());
    } catch {
        return;
    }
    painel.showModal();
    mostrarEtapa(sessionStorage.getItem(CHAVE_SENHA) ? 'config' : 'senha');
}

formSenha.addEventListener('submit', async (e) => {
    e.preventDefault();
    sessionStorage.setItem(CHAVE_SENHA, campoSenha.value);
    try {
        await chamar('/api/config/entrar');
        campoSenha.value = '';
        erroSenha.hidden = true;
        mostrarEtapa('config');
    } catch (erro) {
        erroSenha.textContent = erro.message;
        erroSenha.hidden = false;
        campoSenha.select();
    }
});

formConfig.addEventListener('change', (e) => {
    if (e.target.name === 'provedor') aoTrocarProvedor();
});

$('testar-config').addEventListener('click', async () => {
    mostrarStatus('Testando…');
    try {
        const r = await chamar('/api/config/testar', dados());
        mostrarStatus(r.mensagem, r.ok ? 'ok' : 'erro');
    } catch (erro) {
        mostrarStatus(erro.message, 'erro');
    }
});

formConfig.addEventListener('submit', async (e) => {
    e.preventDefault();
    mostrarStatus('Salvando…');
    try {
        preencher(await chamar('/api/config', dados()));
        mostrarStatus('Salvo. O Saci já está usando as novas configurações.', 'ok');
        document.dispatchEvent(new CustomEvent('saci:config'));
    } catch (erro) {
        mostrarStatus(erro.message, 'erro');
    }
});

$('abrir-config').addEventListener('click', abrir);
$('fechar-config').addEventListener('click', () => painel.close());
// Clique no fundo escurecido fecha.
painel.addEventListener('click', (e) => {
    if (e.target === painel) painel.close();
});

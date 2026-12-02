// Pagina "Publique seu evento": a pessoa entra com Google e envia o evento para a Vivasso analisar.
// Nada vai ao ar sozinho: o envio cai no painel de administracao e a Vivasso decide.
import { collection, addDoc, doc, getDoc, setDoc, serverTimestamp }
  from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
// Usa o mesmo modulo de conta do menu (mesmo endereco, para carregar uma vez so).
const { db, sessao, abrirEntrar } = await import(document.getElementById('conta-nav').dataset.modulo);

const $ = (s, r) => (r || document).querySelector(s);
const form = $('#pub-form');
const aviso = $('#pub-login');
const ok = $('#pub-ok');
const erro = $('#pub-erro');
const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
$('#pub-data').min = iso(hoje);

const ZAP = 'https://wa.me/558597712114?text=';
let org = null;       // cadastro de organizadora (ou null)
let carregouPara = null;
function mostra(qual) {
  [['pub-login', 'login'], ['pub-cad', 'cad'], ['pub-espera', 'espera'], ['pub-recusado', 'recusado'], ['pub-form', 'form']]
    .forEach(([id, k]) => { $('#' + id).hidden = k !== qual; });
}
async function atualiza() {
  const { usuario, perfil } = sessao();
  $('#pub-login-btn').textContent = !usuario ? 'Entrar com Google' : 'Terminar cadastro';
  if (!(usuario && perfil)) { org = null; carregouPara = null; mostra('login'); return; }
  if (carregouPara !== usuario.uid) {
    try { const s = await getDoc(doc(db, 'organizadores', usuario.uid)); org = s.exists() ? s.data() : null; carregouPara = usuario.uid; }
    catch (e) { org = null; }
  }
  if (!org) { mostra('cad'); return; }
  if (!ok.hidden) return; // acabou de enviar um evento: mantem a mensagem de sucesso
  if (org.status === 'aprovado') {
    mostra('form');
    if (!$('#pub-org').value) $('#pub-org').value = org.organizacao || '';
    if (!$('#pub-cpub').value) $('#pub-cpub').value = org.contatoPublico || '';
    if (!$('#pub-cpriv').value) $('#pub-cpriv').value = org.contatoPrivado || '';
  } else if (org.status === 'recusado') {
    $('#rec-zap').href = ZAP + encodeURIComponent('Oi! Vi que meu cadastro de organizadora no site da Vivasso não foi aprovado. Podemos conversar?');
    mostra('recusado');
  } else {
    $('#cad-zap').href = ZAP + encodeURIComponent('Oi! Acabei de pedir o cadastro de organizadora no site da Vivasso (' + (org.organizacao || '') + '). Pode dar uma olhada?');
    mostra('espera');
  }
}
document.addEventListener('vivasso:conta', atualiza);
$('#pub-login-btn').addEventListener('click', () => abrirEntrar());
atualiza();

$('#pub-cad').addEventListener('submit', async ev => {
  ev.preventDefault();
  const erroC = $('#cad-erro'); erroC.textContent = '';
  const { usuario, perfil } = sessao();
  if (!usuario || !perfil) { atualiza(); return; }
  const d = { organizacao: v('cad-org'), sobre: v('cad-sobre'), contatoPublico: v('cad-cpub'), contatoPrivado: v('cad-cpriv') };
  if (d.organizacao.length < 2 || d.sobre.length < 2 || d.contatoPrivado.length < 2) { erroC.textContent = 'Preencha todos os campos marcados com *.'; return; }
  if (!$('#cad-aceite').checked) { erroC.textContent = 'Marque a caixa de confirmação para continuar.'; return; }
  const btn = $('#cad-enviar'); btn.disabled = true; btn.textContent = 'Enviando...';
  try {
    await setDoc(doc(db, 'organizadores', usuario.uid), { ...d, uid: usuario.uid, email: usuario.email, status: 'pendente', criadoEm: serverTimestamp() });
    org = { ...d, status: 'pendente' }; carregouPara = usuario.uid; atualiza();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } catch (e) {
    erroC.textContent = 'Não foi possível enviar agora. Tente de novo em instantes.';
    btn.disabled = false; btn.textContent = 'Pedir aprovação';
  }
});

const v = id => ($('#' + id).value || '').trim().replace(/[ \t]+/g, ' ');
function linkOk(s) { return /^https?:\/\/\S{4,290}$/.test(s); }

form.addEventListener('submit', async ev => {
  ev.preventDefault();
  erro.textContent = '';
  const { usuario, perfil } = sessao();
  if (!usuario || !perfil || !org || org.status !== 'aprovado') { atualiza(); return; }
  if ($('#pub-hp').value) return; // campo-armadilha para robos
  const d = {
    nome: v('pub-nome'), categoria: $('#pub-cat').value, data: $('#pub-data').value, dataFim: $('#pub-fim').value,
    horario: v('pub-hora'), local: v('pub-local'), endereco: v('pub-end'), bairro: v('pub-bairro'),
    preco: v('pub-preco'), link: v('pub-link'), foto: v('pub-foto'), percurso: v('pub-perc'),
    descricao: v('pub-desc'), organizacao: v('pub-org'), contatoPublico: v('pub-cpub'), contatoPrivado: v('pub-cpriv'),
  };
  if (d.nome.length < 2 || d.horario.length < 2 || d.local.length < 2 || d.endereco.length < 2 || d.descricao.length < 2 || d.organizacao.length < 2 || d.contatoPrivado.length < 2 || !d.data || !d.categoria) {
    erro.textContent = 'Preencha todos os campos marcados com *.'; return;
  }
  if (!linkOk(d.link)) { erro.textContent = 'O link do evento precisa começar com https:// (site de inscrição, Instagram ou página oficial).'; return; }
  if (d.foto && !linkOk(d.foto)) { erro.textContent = 'O link da foto precisa começar com https://.'; return; }
  if (d.dataFim && d.dataFim < d.data) { erro.textContent = 'A data final não pode ser antes da data de início.'; return; }
  if (!$('#pub-aceite').checked) { erro.textContent = 'Marque a caixa confirmando que você é a organizadora ou tem autorização.'; return; }
  const btn = $('#pub-enviar'); btn.disabled = true; btn.textContent = 'Enviando...';
  try {
    await addDoc(collection(db, 'eventos_enviados'), { ...d, uid: usuario.uid, email: usuario.email, status: 'novo', criadoEm: serverTimestamp() });
    mostra('nada'); ok.hidden = false;
    const zap = $('#pub-zap');
    zap.href = 'https://wa.me/558597712114?text=' + encodeURIComponent('Oi! Acabei de enviar o evento "' + d.nome + '" pelo site da Vivasso. Pode dar uma olhada?');
    ok.scrollIntoView({ behavior: 'smooth', block: 'center' });
  } catch (e) {
    const c = (e && e.code) || '';
    erro.textContent = c.includes('permission-denied') ? 'Não foi possível enviar. Confira os campos (data, link com https://) e tente de novo.' : 'Algo deu errado. Tente de novo em instantes.';
    btn.disabled = false; btn.textContent = 'Enviar para análise';
  }
});

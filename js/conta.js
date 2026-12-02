// Pagina "Minha conta": perfil, foto, nome, atalhos e apagar conta, tudo num lugar so.
import { doc, getDoc } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
const M = await import(document.getElementById('conta-nav').dataset.modulo);
const { auth, db, sessao, abrirEntrar, salvaPerfil, sair, apagarConta, preencheMeusEventos, montaVincular } = M;

const $ = s => document.querySelector(s);
const NOMES = { 'google.com': 'Google', 'facebook.com': 'Facebook', password: 'e-mail e senha' };

function msg(t, ok) { const m = $('#conta-msg'); m.textContent = t || ''; m.style.color = ok ? '#1f7a4d' : ''; }

function desenha() {
  const { usuario, perfil } = sessao();
  const logada = !!(usuario && perfil);
  $('#conta-login').hidden = logada || !sessao().pronto;
  $('#conta-corpo').hidden = !logada;
  $('#conta-login-btn').textContent = usuario ? 'Terminar cadastro' : 'Entrar';
  if (!logada) return;
  const u = auth.currentUser || usuario;
  const foto = perfil.foto || u.photoURL || '';
  const caixa = $('#conta-foto');
  caixa.textContent = '';
  if (foto) { const i = document.createElement('img'); i.src = foto; i.alt = 'Sua foto'; i.referrerPolicy = 'no-referrer'; caixa.appendChild(i); }
  else caixa.textContent = (perfil.apelido || '?').trim().charAt(0).toUpperCase();
  $('#conta-nome').textContent = perfil.apelido;
  $('#conta-email').textContent = u.email || '';
  const jeitos = (u.providerData || []).map(p => NOMES[p.providerId]).filter(Boolean);
  $('#conta-jeitos').textContent = jeitos.length ? 'Você entra com: ' + jeitos.join(', ') : '';
  $('#conta-tirafoto').hidden = !perfil.foto;
  if (document.activeElement !== $('#conta-apelido')) $('#conta-apelido').value = perfil.apelido;
  // lateral
  const fp = $('#conta-foto-peq'); fp.textContent = '';
  if (foto) { const i2 = document.createElement('img'); i2.src = foto; i2.alt = ''; i2.referrerPolicy = 'no-referrer'; fp.appendChild(i2); }
  else fp.textContent = (perfil.apelido || '?').trim().charAt(0).toUpperCase();
  $('#conta-lado-nome').textContent = perfil.apelido;
  $('#conta-lado-email').textContent = u.email || '';
  const org = perfil.tipo === 'organizadora';
  $('#menu-organizar').hidden = !org;
  document.querySelectorAll('input[name=conta-tipo]').forEach(r => { r.checked = r.value === (org ? 'organizadora' : 'pessoa'); });
  mostra(painelAtual(), true);
}
const PAINEIS = ['perfil', 'passaporte', 'recomendacoes', 'eventos', 'vincular', 'organizar'];
function painelAtual() { const h = (location.hash || '').slice(1); return PAINEIS.includes(h) ? h : 'perfil'; }
let ultimoPainel = '';
async function mostra(p, soAtualiza) {
  if (p === 'organizar' && sessao().perfil && sessao().perfil.tipo !== 'organizadora') p = 'perfil';
  PAINEIS.forEach(k => { const e = $('#p-' + k); if (e) e.hidden = k !== p; });
  document.querySelectorAll('#conta-menu button').forEach(b => b.classList.toggle('on', b.dataset.p === p));
  if (soAtualiza && ultimoPainel === p) return;
  ultimoPainel = p;
  if (p === 'eventos') preencheMeusEventos($('#conta-meus'));
  if (p === 'vincular') montaVincular($('#conta-vinc'), false);
  if (p === 'organizar') organizar();
}
async function organizar() {
  const c = $('#conta-org'); c.textContent = 'Carregando...';
  const { usuario } = sessao();
  let st = null;
  try { const s = await getDoc(doc(db, 'organizadores', usuario.uid)); st = s.exists() ? s.data().status : null; } catch (e) {}
  c.textContent = '';
  const h = document.createElement('h3'); const p = document.createElement('p'); const a = document.createElement('a');
  a.className = 'com-btn com-btn-peq'; a.href = '/publique/'; a.style.display = 'inline-block'; a.style.textDecoration = 'none';
  if (st === 'aprovado') { h.textContent = 'Cadastro aprovado'; p.textContent = 'Você já pode enviar eventos para o Calendário da Vivasso. Cada evento passa pela nossa análise antes de ir ao ar.'; a.textContent = 'Enviar um evento'; }
  else if (st === 'pendente') { h.textContent = 'Cadastro em análise'; p.textContent = 'A equipe da Vivasso está olhando o seu cadastro de organizadora. Você será avisada pelo contato que informou.'; a.textContent = 'Ver andamento'; }
  else if (st === 'recusado') { h.textContent = 'Cadastro não aprovado'; p.textContent = 'O seu cadastro de organizadora não foi aprovado. Fale com a gente pelo WhatsApp para entender o motivo.'; a.textContent = 'Falar com a Vivasso'; }
  else { h.textContent = 'Cadastre a sua organização'; p.textContent = 'Para divulgar eventos no Calendário, faça o cadastro de organizadora. A Vivasso aprova cada cadastro e cada evento.'; a.textContent = 'Fazer cadastro de organizadora'; }
  c.append(h, p, a);
}
document.querySelectorAll('#conta-menu button').forEach(b => b.addEventListener('click', () => { history.replaceState(null, '', '#' + b.dataset.p); mostra(b.dataset.p); window.scrollTo({ top: 0 }); }));
window.addEventListener('hashchange', () => mostra(painelAtual()));
document.querySelectorAll('input[name=conta-tipo]').forEach(r => r.addEventListener('change', async () => {
  msg('');
  try { await salvaPerfil({ tipo: r.value }); msg('Tipo de conta atualizado.', true); desenha(); } catch (e) { msg('Não deu para salvar agora.'); }
}));
document.addEventListener('vivasso:conta', desenha);
desenha();

$('#conta-login-btn').addEventListener('click', () => abrirEntrar());
$('#conta-sair').addEventListener('click', async () => { await sair(); });
$('#conta-sair-mob').addEventListener('click', async () => { await sair(); });
$('#conta-apagar').addEventListener('click', () => apagarConta());

$('#conta-form').addEventListener('submit', async ev => {
  ev.preventDefault(); msg('');
  const n = $('#conta-apelido').value.trim().replace(/\s+/g, ' ');
  if (n.length < 2 || n.length > 40) { msg('O nome precisa ter de 2 a 40 letras.'); return; }
  try { await salvaPerfil({ apelido: n }); msg('Nome salvo.', true); desenha(); }
  catch (e) { msg('Não deu para salvar agora. Tente de novo.'); }
});

// foto: reduz para 256 px e guarda como texto pequeno no perfil (so voce e a administracao veem)
function reduz(arquivo) {
  return new Promise((ok, erro) => {
    const url = URL.createObjectURL(arquivo);
    const img = new Image();
    img.onload = () => {
      const L = 256, lado = Math.min(img.width, img.height);
      const c = document.createElement('canvas'); c.width = c.height = L;
      c.getContext('2d').drawImage(img, (img.width - lado) / 2, (img.height - lado) / 2, lado, lado, 0, 0, L, L);
      URL.revokeObjectURL(url);
      let q = 0.82, d = c.toDataURL('image/jpeg', q);
      while (d.length > 55000 && q > 0.3) { q -= 0.1; d = c.toDataURL('image/jpeg', q); }
      d.length > 58000 ? erro(new Error('grande')) : ok(d);
    };
    img.onerror = () => erro(new Error('img'));
    img.src = url;
  });
}
$('#conta-arq').addEventListener('change', async ev => {
  const f = ev.target.files[0]; ev.target.value = ''; msg('');
  if (!f) return;
  if (!/^image\//.test(f.type)) { msg('Escolha um arquivo de imagem.'); return; }
  try { await salvaPerfil({ foto: await reduz(f) }); msg('Foto atualizada.', true); desenha(); }
  catch (e) { msg('Não deu para usar essa foto. Tente outra.'); }
});
$('#conta-tirafoto').addEventListener('click', async () => {
  msg('');
  try { await salvaPerfil({ foto: '' }); msg('Foto removida.', true); desenha(); } catch (e) { msg('Não deu para remover agora.'); }
});

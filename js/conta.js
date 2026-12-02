// Pagina "Minha conta": perfil, foto, nome, atalhos e apagar conta, tudo num lugar so.
import { updateDoc, doc } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
const M = await import(document.getElementById('conta-nav').dataset.modulo);
const { auth, sessao, abrirEntrar, salvaPerfil, sair, ehAdministracao, abreMeusEventos, abreVincular, apagarConta } = M;

const $ = s => document.querySelector(s);
const NOMES = { 'google.com': 'Google', 'facebook.com': 'Facebook', password: 'e-mail e senha' };

function msg(t, ok) { const m = $('#conta-msg'); m.textContent = t || ''; m.style.color = ok ? '#1f7a4d' : ''; }

function desenha() {
  const { usuario, perfil } = sessao();
  const logada = !!(usuario && perfil);
  $('#conta-login').hidden = logada;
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
  $('#conta-admin').hidden = !ehAdministracao();
}
document.addEventListener('vivasso:conta', desenha);
desenha();

$('#conta-login-btn').addEventListener('click', () => abrirEntrar());
$('#conta-eventos').addEventListener('click', () => abreMeusEventos());
$('#conta-vincular').addEventListener('click', () => abreVincular());
$('#conta-sair').addEventListener('click', async () => { await sair(); });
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

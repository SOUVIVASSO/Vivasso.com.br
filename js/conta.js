// Pagina "Minha conta": perfil, foto, nome, atalhos e apagar conta, tudo num lugar so.
import { doc, getDoc } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
const M = await import(document.getElementById('conta-nav').dataset.modulo);
const { auth, db, sessao, abrirEntrar, salvaPerfil, sair, apagarConta, preencheMeusEventos, montaVincular, temSenha, trocaSenha, trocaEmail, lerGostos, salvaGostos, erroTexto } = M;

const $ = s => document.querySelector(s);
const NOMES = { 'google.com': 'Google', 'facebook.com': 'Facebook', password: 'e-mail e senha' };

function msg(t, ok) { const m = $('#conta-msg'); m.textContent = t || ''; m.style.color = ok ? '#1f7a4d' : ''; }

// Antes do login terminar de carregar, mostra a copia guardada no aparelho (evita a tela piscar vazia).
function desenhaCache() {
  if (sessao().pronto) return;
  let c = null; try { c = JSON.parse(localStorage.getItem('vivasso_perfil') || 'null'); } catch (e) {}
  if (!c || !c.apelido) return;
  $('#conta-login').hidden = true; $('#conta-corpo').hidden = false;
  [['#conta-foto', 'Sua foto'], ['#conta-foto-peq', '']].forEach(([s, alt]) => {
    const caixa = $(s); caixa.textContent = '';
    if (c.foto) { const i = document.createElement('img'); i.src = c.foto; i.alt = alt; i.referrerPolicy = 'no-referrer'; caixa.appendChild(i); }
    else caixa.textContent = c.apelido.trim().charAt(0).toUpperCase();
  });
  $('#conta-nome').textContent = c.apelido; $('#conta-nome-txt').textContent = c.apelido;
  $('#conta-lado-nome').textContent = c.apelido; $('#conta-email').textContent = c.email || ''; $('#conta-lado-email').textContent = c.email || '';
  const org = c.tipo === 'organizadora';
  $('#menu-organizar').hidden = !org;
  $('#conta-tag').textContent = org ? 'Conta de empresa' : 'Conta de participante';
  if ($('#conta-apelido') && document.activeElement !== $('#conta-apelido')) $('#conta-apelido').value = c.apelido;
  const p = painelAtual(); PAINEIS.forEach(k => { const e = $('#p-' + k); if (e) e.hidden = k !== p; });
  document.querySelectorAll('#conta-menu button').forEach(b => b.classList.toggle('on', b.dataset.p === p));
}
function desenha() {
  const { usuario, perfil } = sessao();
  const logada = !!(usuario && perfil);
  $('#conta-login').hidden = logada || !sessao().pronto;
  $('#conta-corpo').hidden = !logada;
  $('#conta-login-btn').textContent = usuario ? 'Terminar cadastro' : 'Entrar';
  if (!logada) { desenhaCache(); return; }
  const u = auth.currentUser || usuario;
  const foto = perfil.foto || u.photoURL || '';
  const caixa = $('#conta-foto');
  caixa.textContent = '';
  if (foto) { const i = document.createElement('img'); i.src = foto; i.alt = 'Sua foto'; i.referrerPolicy = 'no-referrer'; caixa.appendChild(i); }
  else caixa.textContent = (perfil.apelido || '?').trim().charAt(0).toUpperCase();
  $('#conta-nome').textContent = perfil.apelido;
  $('#conta-nome-txt').textContent = perfil.apelido;
  $('#conta-email').textContent = u.email || '';
  const ts = temSenha();
  $('#bt-email').hidden = !ts;
  $('#nota-email').hidden = ts;
  $('#nota-email').textContent = 'Esse e-mail vem do seu login com Google ou Facebook. Para trocar, mude lá, ou crie uma senha em "Contas vinculadas" para poder alterá-lo aqui.';
  $('#conta-senha-txt').textContent = ts ? '••••••••' : 'Você entra com Google ou Facebook, sem senha.';
  $('#bt-senha').textContent = ts ? 'Alterar' : 'Criar senha';
  $('#bt-senha').dataset.abre = ts ? 'f-senha' : '';
  $('#bt-senha').dataset.vai = ts ? '' : 'vincular';
  $('#bt-quest').hidden = false;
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
  $('#conta-tag').textContent = org ? 'Conta de empresa' : 'Conta de participante';
  mostra(painelAtual(), true);
}
const PAINEIS = ['perfil', 'passaporte', 'recomendacoes', 'eventos', 'mensagens', 'vincular', 'organizar'];
function painelAtual() { const h = (location.hash || '').slice(1); return PAINEIS.includes(h) ? h : 'perfil'; }
let ultimoPainel = '';
async function mostra(p, soAtualiza) {
  if (p === 'organizar' && sessao().perfil && sessao().perfil.tipo !== 'organizadora') p = 'perfil';
  PAINEIS.forEach(k => { const e = $('#p-' + k); if (e) e.hidden = k !== p; });
  document.querySelectorAll('#conta-menu button').forEach(b => b.classList.toggle('on', b.dataset.p === p));
  if (soAtualiza && ultimoPainel === p) return;
  ultimoPainel = p;
  if (p === 'eventos') preencheMeusEventos($('#conta-meus'));
  if (p === 'mensagens' && sessao().perfil) { const { montaMensagens } = await import(new URL('./mensagens.js', import.meta.url).href + new URL(import.meta.url).search); montaMensagens($('#msg-raiz')); }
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
document.querySelectorAll('[data-ir]').forEach(a => a.addEventListener('click', ev => { ev.preventDefault(); history.replaceState(null, '', '#' + a.dataset.ir); mostra(a.dataset.ir); window.scrollTo({ top: 0 }); }));
document.addEventListener('vivasso:conta', desenha);
desenha();

$('#conta-login-btn').addEventListener('click', () => abrirEntrar());
$('#conta-sair').addEventListener('click', async () => { await sair(); });
$('#conta-apagar').addEventListener('click', () => {
  const fundo = document.createElement('div'); fundo.className = 'com-modal';
  const c = document.createElement('div'); c.className = 'com-caixa'; fundo.appendChild(c);
  const mk = (tag, txt, cls) => { const e = document.createElement(tag); if (txt) e.textContent = txt; if (cls) e.className = cls; return e; };
  const fecha = () => { fundo.remove(); document.body.classList.remove('com-aberto'); };
  fundo.addEventListener('click', e => { if (e.target === fundo) fecha(); });
  const x = mk('button', '×', 'com-x'); x.type = 'button'; x.onclick = fecha; c.appendChild(x);
  c.appendChild(mk('h3', 'Apagar sua conta?'));
  c.appendChild(mk('p', 'Isso apaga para sempre, sem como desfazer:'));
  const ul = mk('ul', '', 'conta-lista'); ['Seu perfil e sua foto', 'Seus "eu vou" e carimbos do passaporte', 'Suas preferências e recomendações', 'Seus comentários'].forEach(s => ul.appendChild(mk('li', s))); c.appendChild(ul);
  let senha = null;
  if (temSenha()) { senha = mk('input'); senha.type = 'password'; senha.placeholder = 'Sua senha'; senha.autocomplete = 'current-password'; c.appendChild(senha); }
  const conf = mk('input'); conf.type = 'text'; conf.placeholder = 'Digite APAGAR para confirmar'; conf.autocomplete = 'off'; c.appendChild(conf);
  const er = mk('p', '', 'com-erro'); er.setAttribute('role', 'alert');
  const ac = mk('div', '', 'conta-acoes');
  const ok = mk('button', 'Apagar para sempre', 'com-btn com-btn-perigo com-btn-peq'); ok.type = 'button'; ok.disabled = true;
  const nao = mk('button', 'Cancelar', 'com-link'); nao.type = 'button'; nao.onclick = fecha;
  conf.addEventListener('input', () => { ok.disabled = conf.value.trim().toUpperCase() !== 'APAGAR'; });
  ok.onclick = async () => {
    er.textContent = ''; ok.disabled = true;
    try { await apagarConta({ confirmado: true, senha: senha ? senha.value : '' }); fecha(); location.href = '/?conta=apagada'; }
    catch (e) { er.textContent = erroTexto(e) || 'Não deu para apagar agora. Tente de novo.'; ok.disabled = false; }
  };
  ac.append(ok, nao); c.append(er, ac);
  document.body.appendChild(fundo); document.body.classList.add('com-aberto');
});

// ---- abrir e fechar formularios
document.querySelectorAll('[data-abre]').forEach(b => b.addEventListener('click', () => {
  if (b.dataset.vai) { history.replaceState(null, '', '#' + b.dataset.vai); mostra(b.dataset.vai); return; }
  const id = b.dataset.abre; if (!id) return;
  const f = $('#' + id); f.hidden = !f.hidden; msg('');
  if (!f.hidden && id === 'f-quest') montaQuest();
  if (!f.hidden && id === 'f-nome') $('#conta-apelido').value = (sessao().perfil || {}).apelido || '';
}));
document.querySelectorAll('[data-fecha]').forEach(b => b.addEventListener('click', () => { $('#' + b.dataset.fecha).hidden = true; msg(''); }));

$('#f-nome').addEventListener('submit', async ev => {
  ev.preventDefault(); msg('');
  const n = $('#conta-apelido').value.trim().replace(/\s+/g, ' ');
  if (n.length < 2 || n.length > 40) { msg('O nome precisa ter de 2 a 40 letras.'); return; }
  try { await salvaPerfil({ apelido: n }); $('#f-nome').hidden = true; msg('Nome salvo.', true); desenha(); }
  catch (e) { msg('Não deu para salvar agora. Tente de novo.'); }
});
$('#f-senha').addEventListener('submit', async ev => {
  ev.preventDefault(); msg('');
  const a = $('#se-atual').value, n = $('#se-nova').value;
  if (!a) { msg('Digite a sua senha atual.'); return; }
  if (n.length < 8) { msg('A nova senha precisa ter pelo menos 8 caracteres.'); return; }
  try { await trocaSenha(a, n); ev.target.reset(); ev.target.hidden = true; msg('Senha alterada.', true); }
  catch (e) { msg(erroTexto(e) || 'Não deu para alterar agora.'); }
});
$('#f-email').addEventListener('submit', async ev => {
  ev.preventDefault(); msg('');
  const m = $('#em-novo').value.trim(), s = $('#em-senha').value;
  if (!m || !s) { msg('Preencha o novo e-mail e a sua senha atual.'); return; }
  try { await trocaEmail(s, m); ev.target.reset(); ev.target.hidden = true; msg('Enviamos um link para ' + m + '. Clique nele para confirmar a troca. Olhe também o spam.', true); }
  catch (e) { msg(erroTexto(e) || 'Não deu para enviar agora.'); }
});

// ---- questionario (so participantes)
const CATS = [['movimento', 'Movimento (corrida, treino)'], ['mente', 'Mente e emoção'], ['comer-bem', 'Gastronomia'], ['passeios', 'Palco e música'], ['encontros', 'Feiras e família']];
const FREQ = [['rara', 'Poucas vezes por ano'], ['mensal', '1 ou 2 por mês'], ['semanal', 'Toda semana'], ['varias', 'Várias por semana']];
const PRECO = [['gratis', 'Mais gratuitos'], ['qualquer', 'Tanto faz'], ['pago', 'Mais pagos']];
async function montaQuest() {
  const f = $('#f-quest'); f.textContent = '';
  const { perfil } = sessao();
  if (perfil && perfil.tipo === 'organizadora') {
    const p = document.createElement('p');
    p.textContent = 'Os dados da sua empresa foram enviados no cadastro. Para mudar alguma informação, fale com a equipe da Vivasso.';
    const a = document.createElement('a'); a.className = 'com-btn com-btn-peq'; a.style.display = 'inline-block'; a.style.textDecoration = 'none';
    a.href = 'https://wa.me/558597712114?text=' + encodeURIComponent('Oi! Quero atualizar os dados da minha empresa no site da Vivasso.'); a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Falar no WhatsApp';
    f.append(p, a); return;
  }
  const g = (await lerGostos()) || {};
  const grupo = (titulo, nome, itens, tipo, sel) => {
    const l = document.createElement('label'); l.className = 'com-rot'; l.textContent = titulo; f.appendChild(l);
    const box = document.createElement('div'); box.className = 'com-chips';
    itens.forEach(([v, n]) => {
      const lab = document.createElement('label'); lab.className = 'com-chip';
      const i = document.createElement('input'); i.type = tipo; i.name = nome; i.value = v; i.checked = sel.includes(v);
      const s = document.createElement('span'); s.textContent = n; lab.append(i, s); box.appendChild(lab);
    });
    f.appendChild(box);
  };
  grupo('Que tipo de evento mais chama a sua atenção? (pode marcar vários)', 'q-cats', CATS, 'checkbox', g.cats || []);
  grupo('Com que frequência você vai a eventos?', 'q-freq', FREQ, 'radio', g.freq ? [g.freq] : []);
  grupo('Você prefere eventos gratuitos ou pagos?', 'q-preco', PRECO, 'radio', [g.preco || 'qualquer']);
  const ac = document.createElement('div'); ac.className = 'conta-acoes';
  const s = document.createElement('button'); s.type = 'submit'; s.className = 'com-btn com-btn-peq'; s.textContent = 'Salvar respostas';
  const c = document.createElement('button'); c.type = 'button'; c.className = 'com-link'; c.textContent = 'Cancelar'; c.onclick = () => { f.hidden = true; };
  ac.append(s, c); f.appendChild(ac);
  f.onsubmit = async ev => {
    ev.preventDefault(); msg('');
    const cats = [...f.querySelectorAll('[name=q-cats]:checked')].map(i => i.value);
    if (!cats.length) { msg('Escolha pelo menos um tipo de evento.'); return; }
    const fr = f.querySelector('[name=q-freq]:checked'), pr = f.querySelector('[name=q-preco]:checked');
    const novo = { cats, dias: g.dias || 'tanto', preco: pr ? pr.value : 'qualquer' };
    if (fr) novo.freq = fr.value;
    try { await salvaGostos(novo); f.hidden = true; msg('Respostas atualizadas. As recomendações já usam as novas.', true); }
    catch (e) { msg('Não deu para salvar agora.'); }
  };
}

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

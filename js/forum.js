// Forum da Vivasso: perguntas e respostas publicas.
import { collection, doc, getDoc, getDocs, getCountFromServer, addDoc, deleteDoc, query, orderBy, limit, writeBatch, serverTimestamp }
  from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
const { db, sessao, abrirEntrar, erroTexto } = await import(document.getElementById('conta-nav').dataset.modulo);

const $ = s => document.querySelector(s);
function el(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
function quando(ts) {
  if (!ts || !ts.seconds) return 'agora';
  const d = new Date(ts.seconds * 1000);
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'America/Fortaleza' });
}

const CORES = ['#1079aa', '#8e74c8', '#d281aa', '#e59a10', '#2f9e7e'];
const fotos = {};
function avatar(nome, grande, uid) {
  const n = (nome || '?').trim(); let h = 0; for (const ch of n) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const a = el('span', 'forum-av' + (grande ? ' g' : ''), n.charAt(0).toUpperCase()); a.style.background = CORES[h % CORES.length]; a.setAttribute('aria-hidden', 'true'); if (uid) a.dataset.uid = uid; return a;
}
function ha(ts) {
  if (!ts || !ts.seconds) return 'agora';
  const s = Math.max(0, Date.now() / 1000 - ts.seconds);
  if (s < 3600) return 'há ' + Math.max(1, Math.round(s / 60)) + ' min';
  if (s < 86400) return 'há ' + Math.round(s / 3600) + ' h';
  if (s < 86400 * 30) return 'há ' + Math.round(s / 86400) + (Math.round(s / 86400) === 1 ? ' dia' : ' dias');
  return quando(ts);
}

function pintaFotos() {
  document.querySelectorAll('.forum-av[data-uid]').forEach(a => {
    const f = fotos[a.dataset.uid]; if (!f || a.querySelector('img')) return;
    const i = document.createElement('img'); i.src = f; i.alt = ''; i.referrerPolicy = 'no-referrer'; a.textContent = ''; a.appendChild(i);
  });
}
async function carregaFotos(uids) {
  const novos = [...new Set(uids)].filter(u => u && !(u in fotos));
  await Promise.all(novos.map(async u => {
    try { const s = await getDoc(doc(db, 'perfisPublicos', u)); fotos[u] = s.exists() ? (s.data().foto || '') : ''; } catch (e) { fotos[u] = ''; }
  }));
  pintaFotos();
}

let eventos = {};
try { (await (await fetch('/eventos.json')).json()).forEach(e => { eventos[e.i] = e; }); } catch (e) { /* sem eventos */ }
const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const dataCurta = e => { if (!e || !e.d) return ''; const [, m, d] = e.d.split('-'); return d + ' ' + MES[+m - 1]; };

// seletor de eventos (so os que ainda vao acontecer ou aconteceram ha pouco)
const sel = $('#f-evento');
const lim = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
Object.values(eventos).filter(e => e.d && (e.e || e.d) >= lim).sort((a, b) => a.d.localeCompare(b.d)).forEach(e => {
  const o = el('option', null, dataCurta(e) + ' · ' + e.t); o.value = e.i; sel.appendChild(o);
});

function chipEvento(id, nome) {
  const ev = eventos[id];
  const a = el('a', 'forum-evento');
  a.textContent = (ev ? ev.t : (nome || 'Evento')) + (ev ? ' · ' + dataCurta(ev) : '');
  a.href = '/agenda/?dia=' + (ev ? ev.d : '');
  return a;
}

let lista = [], contagem = {}, filtro = 'todos';
async function carrega() {
  const caixa = $('#f-lista');
  try {
    const s = await getDocs(query(collection(db, 'topicos'), orderBy('criadoEm', 'desc'), limit(40)));
    lista = s.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch (e) { caixa.textContent = ''; caixa.appendChild(el('p', 'com-vazio', 'Não deu para carregar o fórum agora. Tente de novo em instantes.')); return; }
  desenhaLista();
  carregaFotos(lista.map(t => t.uid));
  lista.forEach(async t => {
    if (contagem[t.id] != null) return;
    try { contagem[t.id] = (await getCountFromServer(collection(db, 'topicos', t.id, 'respostas'))).data().count; } catch (e) { return; }
    const b = document.querySelector('[data-cnt="' + t.id + '"]'); if (b) pintaCnt(b, contagem[t.id]);
  });
}
function pintaCnt(b, n) { b.textContent = ''; b.appendChild(el('strong', null, String(n))); b.appendChild(el('small', null, n === 1 ? 'resposta' : 'respostas')); b.classList.toggle('tem', n > 0); }
function desenhaLista() {
  const caixa = $('#f-lista'); caixa.textContent = '';
  const { usuario } = sessao();
  const q = ($('#f-busca').value || '').toLowerCase().trim();
  const itens = lista.filter(t => (filtro === 'evento' ? !!t.eventoId : filtro === 'minhas' ? (usuario && t.uid === usuario.uid) : true)
    && (!q || (t.titulo + ' ' + t.texto + ' ' + (t.eventoNome || '')).toLowerCase().includes(q)));
  if (!itens.length) {
    const v = el('div', 'forum-vazio');
    v.appendChild(el('strong', null, q ? 'Nada encontrado' : filtro === 'minhas' && !usuario ? 'Entre para ver as suas perguntas' : 'Ainda não há conversas por aqui'));
    v.appendChild(el('p', null, q ? 'Tente outra palavra ou faça você mesma(o) a pergunta.' : 'Que tal começar? Pergunte sobre um evento ou tire uma dúvida.'));
    caixa.appendChild(v); return;
  }
  itens.forEach(t => {
    const c = el('a', 'forum-row'); c.href = '#t=' + t.id;
    c.appendChild(avatar(t.apelido, true, t.uid));
    const m = el('div', 'forum-row-main');
    m.appendChild(el('strong', 'forum-row-t', t.titulo));
    if (t.texto) m.appendChild(el('span', 'forum-row-p', t.texto.length > 110 ? t.texto.slice(0, 110) + '…' : t.texto));
    const l = el('div', 'forum-row-l');
    if (t.eventoId) l.appendChild(el('span', 'forum-tag', (eventos[t.eventoId] && eventos[t.eventoId].t) || t.eventoNome || 'Evento'));
    l.appendChild(el('small', null, (t.apelido || 'Alguém') + ' · ' + ha(t.criadoEm)));
    m.appendChild(l); c.appendChild(m);
    const b = el('div', 'forum-cnt'); b.dataset.cnt = t.id;
    if (contagem[t.id] != null) pintaCnt(b, contagem[t.id]); else b.appendChild(el('small', null, '...'));
    c.appendChild(b);
    caixa.appendChild(c);
  });
  pintaFotos();
}

// ---- detalhe
async function abreTopico(id) {
  $('#f-lista-vista').hidden = true;
  const box = $('#f-detalhe'); box.hidden = false; box.textContent = '';
  box.appendChild(el('p', 'com-carregando', 'Carregando...'));
  let t, rs;
  try {
    const s = await getDoc(doc(db, 'topicos', id));
    if (!s.exists()) { box.textContent = ''; box.appendChild(voltar()); box.appendChild(el('p', 'com-vazio', 'Essa conversa não existe mais.')); return; }
    t = { id: s.id, ...s.data() };
    const r = await getDocs(query(collection(db, 'topicos', id, 'respostas'), orderBy('criadoEm', 'asc'), limit(200)));
    rs = r.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch (e) { box.textContent = ''; box.appendChild(voltar()); box.appendChild(el('p', 'com-vazio', 'Não deu para abrir agora. Tente de novo.')); return; }
  document.title = t.titulo + ' | Fórum Vivasso';
  const { usuario, perfil } = sessao();
  box.textContent = '';
  box.appendChild(voltar());
  const art = el('article', 'forum-topico');
  const cab = el('div', 'forum-quem'); cab.appendChild(avatar(t.apelido, true, t.uid));
  const nm = el('div'); nm.appendChild(el('strong', null, t.apelido || 'Alguém')); nm.appendChild(el('small', null, quando(t.criadoEm)));
  cab.appendChild(nm); art.appendChild(cab);
  art.appendChild(el('h2', null, t.titulo));
  if (t.eventoId) art.appendChild(chipEvento(t.eventoId, t.eventoNome));
  art.appendChild(el('p', 'forum-texto', t.texto));
  const meta = el('div', 'forum-meta');
  meta.appendChild(acao(t.uid, usuario, 'f:' + t.id, async () => { await deleteDoc(doc(db, 'topicos', t.id)); location.hash = '#perguntas'; }, t.apelido));
  art.appendChild(meta);
  box.appendChild(art);

  box.appendChild(el('h3', 'forum-sub', rs.length ? rs.length + (rs.length === 1 ? ' resposta' : ' respostas') : 'Ainda sem respostas. Ajude com a primeira.'));
  rs.forEach(r => {
    const it = el('div', 'forum-resp');
    it.appendChild(avatar(r.apelido, false, r.uid));
    const corpo = el('div', 'forum-resp-c');
    const topo = el('div', 'forum-resp-topo'); topo.appendChild(el('strong', null, r.apelido || 'Alguém'));
    if (r.uid === t.uid) topo.appendChild(el('span', 'forum-autor', 'autor'));
    topo.appendChild(el('small', null, ha(r.criadoEm)));
    corpo.appendChild(topo);
    corpo.appendChild(el('p', 'forum-texto', r.texto));
    corpo.appendChild(acao(r.uid, usuario, 'f:' + t.id + '/' + r.id, async () => { await deleteDoc(doc(db, 'topicos', t.id, 'respostas', r.id)); abreTopico(t.id); }, r.apelido));
    it.appendChild(corpo); box.appendChild(it);
  });

  const form = el('div', 'forum-form forum-responder');
  form.appendChild(el('h3', 'forum-sub', 'Sua resposta'));
  const ta = el('textarea'); ta.rows = 4; ta.maxLength = 1000; ta.placeholder = t.eventoId ? 'Você já foi? Conte como foi ou ajude com o que souber.' : 'Escreva a sua resposta.'; ta.setAttribute('aria-label', 'Sua resposta');
  const erro = el('p', 'pub-erro'); erro.setAttribute('role', 'alert');
  const bt = el('button', 'com-btn', usuario && perfil ? 'Responder' : (usuario ? 'Terminar cadastro para responder' : 'Entrar para responder')); bt.type = 'button';
  bt.addEventListener('click', async () => {
    const texto = ta.value.trim();
    const s = sessao();
    if (!s.usuario || !s.perfil) return abrirEntrar();
    if (!texto) { erro.textContent = 'Escreva a sua resposta.'; return; }
    erro.textContent = ''; bt.disabled = true;
    try {
      const b = writeBatch(db);
      b.update(doc(db, 'usuarios', s.usuario.uid), { apelido: s.perfil.apelido, ultimoComentario: serverTimestamp() });
      const rref = doc(collection(db, 'topicos', t.id, 'respostas'));
      b.set(rref, { uid: s.usuario.uid, apelido: s.perfil.apelido, texto, criadoEm: serverTimestamp() });
      if (t.uid !== s.usuario.uid) b.set(doc(db, 'usuarios', t.uid, 'notificacoes', 'r_' + rref.id), { tipo: 'resposta', titulo: s.perfil.apelido + ' respondeu à sua pergunta', texto: texto.slice(0, 150), link: '/forum/#t=' + t.id, de: s.usuario.uid, topicoId: t.id, respId: rref.id, lida: false, criadoEm: serverTimestamp() });
      await b.commit();
      abreTopico(t.id);
    } catch (e) { erro.textContent = erroTexto(e); bt.disabled = false; }
  });
  form.append(ta, erro, bt);
  box.appendChild(form);
  carregaFotos([t.uid, ...rs.map(r => r.uid)]);
  window.scrollTo({ top: 0 });
}
function voltar() {
  const a = el('a', 'forum-voltar', '← Todas as conversas'); a.href = '#perguntas'; return a;
}
function acao(uidAutor, usuario, alvo, apagar, apelido) {
  const meu = usuario && uidAutor === usuario.uid;
  if (meu) {
    const b = el('button', 'com-link', 'Apagar'); b.type = 'button';
    b.addEventListener('click', async () => { if (!confirm('Apagar isto? Não dá para desfazer.')) return; try { await apagar(); } catch (e) { alert(erroTexto(e)); } });
    return b;
  }
  const grupo = el('span', 'forum-acoes');
  const msg = el('button', 'com-link forum-msg', 'Enviar mensagem'); msg.type = 'button';
  msg.addEventListener('click', async () => {
    const s = sessao();
    if (!s.usuario || !s.perfil) return abrirEntrar();
    const { abrirMensagem } = await import(new URL('./mensagens.js', import.meta.url).href + new URL(import.meta.url).search);
    abrirMensagem(uidAutor, apelido);
  });
  const b = el('button', 'com-link', 'Denunciar'); b.type = 'button';
  b.addEventListener('click', async () => {
    const s = sessao();
    if (!s.usuario || !s.perfil) return abrirEntrar();
    try { await addDoc(collection(db, 'denuncias'), { comentarioId: alvo, uid: s.usuario.uid, motivo: '', criadoEm: serverTimestamp() }); alert('Obrigado. A equipe da Vivasso vai olhar.'); } catch (e) { alert(erroTexto(e)); }
  });
  grupo.append(msg, b);
  return grupo;
}

// ---- nova pergunta
function abreForm(eventoId) {
  const s = sessao();
  if (!s.usuario || !s.perfil) { abrirEntrar(); return; }
  $('#f-form').hidden = false;
  if (eventoId && eventos[eventoId]) sel.value = eventoId;
  $('#f-titulo').focus();
}
$('#f-nova-bt').addEventListener('click', () => abreForm());
$('#f-cancela').addEventListener('click', () => { $('#f-form').hidden = true; });
$('#f-busca').addEventListener('input', desenhaLista);
$('#f-abas').addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) return; filtro = b.dataset.f;
  document.querySelectorAll('#f-abas button').forEach(x => x.classList.toggle('on', x === b)); desenhaLista();
});
$('#f-form').addEventListener('submit', async ev => {
  ev.preventDefault();
  const s = sessao(); const erro = $('#f-erro'); erro.textContent = '';
  if (!s.usuario || !s.perfil) return abrirEntrar();
  const titulo = $('#f-titulo').value.trim(), texto = $('#f-texto').value.trim(), eid = sel.value;
  if (titulo.length < 4) { erro.textContent = 'Escreva a pergunta com pelo menos 4 letras.'; return; }
  if (!texto) { erro.textContent = 'Conte um pouco mais nos detalhes.'; return; }
  const bt = $('#f-enviar'); bt.disabled = true;
  try {
    const b = writeBatch(db);
    const ref = doc(collection(db, 'topicos'));
    b.update(doc(db, 'usuarios', s.usuario.uid), { apelido: s.perfil.apelido, ultimoComentario: serverTimestamp() });
    const dados = { uid: s.usuario.uid, apelido: s.perfil.apelido, titulo, texto, criadoEm: serverTimestamp() };
    if (eid && eventos[eid]) { dados.eventoId = eid; dados.eventoNome = eventos[eid].t.slice(0, 140); }
    b.set(ref, dados);
    await b.commit();
    $('#f-form').hidden = true; $('#f-titulo').value = ''; $('#f-texto').value = ''; sel.value = '';
    location.hash = '#t=' + ref.id;
  } catch (e) { erro.textContent = erroTexto(e); }
  bt.disabled = false;
});

function modo(m) {
  $('#feed-raiz').hidden = m !== 'feed';
  $('#modo-feed').classList.toggle('on', m === 'feed'); $('#modo-perguntas').classList.toggle('on', m !== 'feed');
}
function roteia() {
  const m = location.hash.match(/^#t=([\w-]+)/);
  if (m) { modo('perguntas'); abreTopico(m[1]); }
  else if (location.hash === '#perguntas') { modo('perguntas'); $('#f-detalhe').hidden = true; $('#f-lista-vista').hidden = false; document.title = 'Perguntas | Fórum Vivasso'; carrega(); }
  else { modo('feed'); $('#f-detalhe').hidden = true; $('#f-lista-vista').hidden = true; document.title = 'Fórum | Vivasso'; }
}
$('#modo-feed').addEventListener('click', () => { location.hash = '#feed'; roteia(); });
$('#modo-perguntas').addEventListener('click', () => { location.hash = '#perguntas'; roteia(); });
window.addEventListener('hashchange', roteia);
document.addEventListener('vivasso:conta', () => { if (!$('#f-detalhe').hidden) roteia(); else if (!$('#f-lista-vista').hidden) desenhaLista(); });
roteia();
const q = new URLSearchParams(location.search).get('evento');
if (q && eventos[q]) { if (location.hash !== '#perguntas') { location.hash = '#perguntas'; roteia(); } const espera = setInterval(() => { if (sessao().usuario !== undefined) { clearInterval(espera); abreForm(q); } }, 300); setTimeout(() => clearInterval(espera), 4000); }

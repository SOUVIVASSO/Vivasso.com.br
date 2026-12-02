// Forum da Vivasso: perguntas e respostas publicas.
import { collection, doc, getDoc, getDocs, addDoc, deleteDoc, query, orderBy, limit, writeBatch, serverTimestamp }
  from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
const { db, sessao, abrirEntrar, erroTexto } = await import(document.getElementById('conta-nav').dataset.modulo);

const $ = s => document.querySelector(s);
function el(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
function quando(ts) {
  if (!ts || !ts.seconds) return 'agora';
  const d = new Date(ts.seconds * 1000);
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'America/Fortaleza' });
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

let lista = [];
async function carrega() {
  const caixa = $('#f-lista');
  try {
    const s = await getDocs(query(collection(db, 'topicos'), orderBy('criadoEm', 'desc'), limit(60)));
    lista = s.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch (e) { caixa.textContent = ''; caixa.appendChild(el('p', 'com-vazio', 'Não deu para carregar o fórum agora. Tente de novo em instantes.')); return; }
  desenhaLista();
}
function desenhaLista() {
  const caixa = $('#f-lista'); caixa.textContent = '';
  const { usuario } = sessao();
  const f = $('#f-filtro').value;
  const itens = lista.filter(t => f === 'evento' ? !!t.eventoId : f === 'minhas' ? (usuario && t.uid === usuario.uid) : true);
  if (!itens.length) { caixa.appendChild(el('p', 'com-vazio', f === 'minhas' && !usuario ? 'Entre na sua conta para ver as suas perguntas.' : 'Ainda não há conversas por aqui. Faça a primeira pergunta.')); return; }
  itens.forEach(t => {
    const c = el('a', 'forum-card'); c.href = '#t=' + t.id;
    c.appendChild(el('strong', null, t.titulo));
    if (t.eventoId) c.appendChild(el('span', 'forum-tag', 'Evento: ' + ((eventos[t.eventoId] && eventos[t.eventoId].t) || t.eventoNome || '')));
    c.appendChild(el('small', null, (t.apelido || 'Alguém') + ' · ' + quando(t.criadoEm)));
    caixa.appendChild(c);
  });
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
  const souDono = usuario && t.uid === usuario.uid;
  box.textContent = '';
  box.appendChild(voltar());
  const art = el('article', 'forum-topico');
  art.appendChild(el('h2', null, t.titulo));
  if (t.eventoId) art.appendChild(chipEvento(t.eventoId, t.eventoNome));
  art.appendChild(el('p', 'forum-texto', t.texto));
  const meta = el('div', 'forum-meta'); meta.appendChild(el('small', null, (t.apelido || 'Alguém') + ' · ' + quando(t.criadoEm)));
  meta.appendChild(acao(t.uid, usuario, 'f:' + t.id, async () => { await deleteDoc(doc(db, 'topicos', t.id)); location.hash = ''; }));
  art.appendChild(meta);
  box.appendChild(art);

  box.appendChild(el('h3', 'forum-sub', rs.length ? rs.length + (rs.length === 1 ? ' resposta' : ' respostas') : 'Ainda sem respostas'));
  rs.forEach(r => {
    const it = el('div', 'forum-resp');
    it.appendChild(el('p', 'forum-texto', r.texto));
    const m = el('div', 'forum-meta'); m.appendChild(el('small', null, (r.apelido || 'Alguém') + ' · ' + quando(r.criadoEm)));
    m.appendChild(acao(r.uid, usuario, 'f:' + t.id + '/' + r.id, async () => { await deleteDoc(doc(db, 'topicos', t.id, 'respostas', r.id)); abreTopico(t.id); }, souDono));
    it.appendChild(m); box.appendChild(it);
  });

  const form = el('div', 'forum-form');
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
      b.set(doc(collection(db, 'topicos', t.id, 'respostas')), { uid: s.usuario.uid, apelido: s.perfil.apelido, texto, criadoEm: serverTimestamp() });
      await b.commit();
      abreTopico(t.id);
    } catch (e) { erro.textContent = erroTexto(e); bt.disabled = false; }
  });
  form.append(ta, erro, bt);
  box.appendChild(form);
  window.scrollTo({ top: 0 });
}
function voltar() {
  const a = el('a', 'forum-voltar', '← Todas as conversas'); a.href = '#'; return a;
}
function acao(uidAutor, usuario, alvo, apagar, donoTopico) {
  const meu = usuario && uidAutor === usuario.uid;
  if (meu || donoTopico) {
    const b = el('button', 'com-link', 'Apagar'); b.type = 'button';
    b.addEventListener('click', async () => { if (!confirm('Apagar isto? Não dá para desfazer.')) return; try { await apagar(); } catch (e) { alert(erroTexto(e)); } });
    return b;
  }
  const b = el('button', 'com-link', 'Denunciar'); b.type = 'button';
  b.addEventListener('click', async () => {
    const s = sessao();
    if (!s.usuario || !s.perfil) return abrirEntrar();
    try { await addDoc(collection(db, 'denuncias'), { comentarioId: alvo, uid: s.usuario.uid, motivo: '', criadoEm: serverTimestamp() }); alert('Obrigado. A equipe da Vivasso vai olhar.'); } catch (e) { alert(erroTexto(e)); }
  });
  return b;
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
$('#f-filtro').addEventListener('change', desenhaLista);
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

function roteia() {
  const m = location.hash.match(/^#t=([\w-]+)/);
  if (m) abreTopico(m[1]);
  else { $('#f-detalhe').hidden = true; $('#f-lista-vista').hidden = false; document.title = 'Fórum | Vivasso'; carrega(); }
}
window.addEventListener('hashchange', roteia);
document.addEventListener('vivasso:conta', () => { if ($('#f-lista-vista').hidden) roteia(); else desenhaLista(); });
roteia();
const q = new URLSearchParams(location.search).get('evento');
if (q && eventos[q]) { const espera = setInterval(() => { if (sessao().usuario !== undefined) { clearInterval(espera); abreForm(q); } }, 300); setTimeout(() => clearInterval(espera), 4000); }

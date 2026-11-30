// Administracao da comunidade: so a conta da Vivasso entra aqui.
// Ver pessoas, ler comentarios e denuncias, apagar, bloquear e escrever para alguem.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut }
  from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import { getFirestore, doc, setDoc, deleteDoc, collection, query, where, getDocs, limit, serverTimestamp }
  from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

const ADMIN_EMAIL = 'souvivasso@gmail.com';
const app = initializeApp({
  apiKey: 'AIzaSyDsAekfyEnN-Lrh6SM6l-bdhpqZBeZQXuY',
  authDomain: 'vivasso-site.firebaseapp.com',
  projectId: 'vivasso-site',
  storageBucket: 'vivasso-site.firebasestorage.app',
  messagingSenderId: '1032119757430',
  appId: '1:1032119757430:web:fe9fedb428adcac6cb4d57'
});
const auth = getAuth(app);
const db = getFirestore(app);
const raiz = document.getElementById('admin-app');

function el(tag, attrs, ...filhos) {
  const e = document.createElement(tag);
  for (const k in (attrs || {})) {
    if (k === 'class') e.className = attrs[k];
    else if (k === 'texto') e.textContent = attrs[k];
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), attrs[k]);
    else e.setAttribute(k, attrs[k]);
  }
  filhos.forEach(f => f && e.appendChild(typeof f === 'string' ? document.createTextNode(f) : f));
  return e;
}
function quando(ts) {
  try { return ts.toDate().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; }
}

let dados = null;   // { usuarios, comentarios, denuncias, bloqueados, eventos }
let aba = 'denuncias';

async function carrega() {
  raiz.textContent = '';
  raiz.appendChild(el('p', { class: 'ad-msg', texto: 'Carregando...' }));
  const eventos = {};
  try { const r = await fetch('/eventos.json'); (await r.json()).forEach(e => { eventos[e.i] = e; }); } catch (e) {}
  const pega = async (nome, extra) => (await getDocs(extra ? query(collection(db, nome), limit(500)) : collection(db, nome))).docs.map(d => ({ id: d.id, ...d.data() }));
  try {
    const [usuarios, comentarios, denuncias, bloqueados] = await Promise.all([pega('usuarios'), pega('comentarios', true), pega('denuncias'), pega('bloqueados')]);
    comentarios.sort((a, b) => ((b.criadoEm && b.criadoEm.seconds) || 0) - ((a.criadoEm && a.criadoEm.seconds) || 0));
    denuncias.sort((a, b) => ((b.criadoEm && b.criadoEm.seconds) || 0) - ((a.criadoEm && a.criadoEm.seconds) || 0));
    dados = { usuarios, comentarios, denuncias, bloqueados, eventos };
  } catch (e) {
    raiz.textContent = '';
    raiz.appendChild(el('p', { class: 'ad-erro', texto: 'Não deu para carregar. Confira se você entrou com a conta da Vivasso. Detalhe: ' + (e.code || e.message) }));
    return;
  }
  desenha();
}

const porUid = () => Object.fromEntries(dados.usuarios.map(u => [u.id, u]));
const bloqueadoUid = uid => dados.bloqueados.some(b => b.id === uid);
const nomeEvento = id => (dados.eventos[id] && dados.eventos[id].t) || id;

async function apagarComentario(c, tambemDenuncias) {
  await deleteDoc(doc(db, 'comentarios', c.id));
  if (tambemDenuncias) for (const d of dados.denuncias.filter(x => x.comentarioId === c.id)) await deleteDoc(doc(db, 'denuncias', d.id));
}
async function bloquear(uid, u) {
  await setDoc(doc(db, 'bloqueados', uid), { email: (u && u.email) || '', apelido: (u && u.apelido) || '', criadoEm: serverTimestamp() });
}
async function apagarDadosDe(uid) {
  for (const col of ['comentarios', 'vou']) {
    const s = await getDocs(query(collection(db, col), where('uid', '==', uid)));
    for (const d of s.docs) await deleteDoc(d.ref);
  }
  await deleteDoc(doc(db, 'usuarios', uid));
}
function agir(fn, confirmacao) {
  return async () => {
    if (confirmacao && !confirm(confirmacao)) return;
    try { await fn(); await carrega(); } catch (e) { alert('Não deu certo: ' + (e.code || e.message)); }
  };
}

function cartaoComentario(c, usuarios, comDenuncia) {
  const u = usuarios[c.uid] || {};
  const bloqueado = bloqueadoUid(c.uid);
  const acoes = el('div', { class: 'ad-acoes' },
    el('button', { class: 'ad-btn ad-perigo', type: 'button', texto: 'Apagar comentário', onclick: agir(() => apagarComentario(c, true), 'Apagar este comentário?') }),
    bloqueado
      ? el('span', { class: 'ad-tag', texto: 'Pessoa bloqueada' })
      : el('button', { class: 'ad-btn', type: 'button', texto: 'Bloquear pessoa', onclick: agir(() => bloquear(c.uid, u), 'Bloquear ' + (c.apelido || 'esta pessoa') + '? Ela não poderá mais comentar nem marcar "eu vou".') }),
    u.email ? el('a', { class: 'ad-btn', href: 'mailto:' + u.email + '?subject=' + encodeURIComponent('Sobre o seu comentário na Vivasso'), texto: 'Escrever para a pessoa' }) : null);
  return el('div', { class: 'ad-card' },
    el('div', { class: 'ad-topo' }, el('strong', { texto: c.apelido || 'Alguém' }), el('small', { texto: (u.email || 'e-mail não encontrado') + ' · ' + quando(c.criadoEm) })),
    el('p', { class: 'ad-evento', texto: nomeEvento(c.eventoId) }),
    el('p', { class: 'ad-texto', texto: c.texto || '' }),
    comDenuncia ? el('p', { class: 'ad-den', texto: comDenuncia + ' denúncia(s) para este comentário' }) : null,
    acoes);
}

function desenha() {
  const { usuarios, comentarios, denuncias, bloqueados } = dados;
  const mapaUsuarios = porUid();
  raiz.textContent = '';
  const abas = [['denuncias', 'Denúncias (' + denuncias.length + ')'], ['comentarios', 'Comentários (' + comentarios.length + ')'], ['pessoas', 'Pessoas (' + usuarios.length + ')'], ['bloqueados', 'Bloqueadas (' + bloqueados.length + ')']];
  raiz.appendChild(el('div', { class: 'ad-abas' }, ...abas.map(([k, t]) => el('button', { class: 'ad-aba' + (aba === k ? ' on' : ''), type: 'button', texto: t, onclick: () => { aba = k; desenha(); } })),
    el('button', { class: 'ad-aba ad-sair', type: 'button', texto: 'Atualizar', onclick: carrega })));
  const lista = el('div', { class: 'ad-lista' });
  raiz.appendChild(lista);

  if (aba === 'denuncias') {
    if (!denuncias.length) lista.appendChild(el('p', { class: 'ad-msg', texto: 'Nenhuma denúncia. Tudo tranquilo.' }));
    const vistos = new Set();
    denuncias.forEach(d => {
      if (vistos.has(d.comentarioId)) return;
      vistos.add(d.comentarioId);
      const c = comentarios.find(x => x.id === d.comentarioId);
      const n = denuncias.filter(x => x.comentarioId === d.comentarioId).length;
      if (!c) {
        lista.appendChild(el('div', { class: 'ad-card' }, el('p', { class: 'ad-texto', texto: 'Comentário denunciado já foi apagado.' }),
          el('div', { class: 'ad-acoes' }, el('button', { class: 'ad-btn', type: 'button', texto: 'Limpar denúncia', onclick: agir(async () => { for (const x of denuncias.filter(y => y.comentarioId === d.comentarioId)) await deleteDoc(doc(db, 'denuncias', x.id)); }) }))));
        return;
      }
      const card = cartaoComentario(c, mapaUsuarios, n);
      card.querySelector('.ad-acoes').appendChild(el('button', { class: 'ad-btn', type: 'button', texto: 'Ignorar denúncia', onclick: agir(async () => { for (const x of denuncias.filter(y => y.comentarioId === d.comentarioId)) await deleteDoc(doc(db, 'denuncias', x.id)); }) }));
      lista.appendChild(card);
    });
  } else if (aba === 'comentarios') {
    if (!comentarios.length) lista.appendChild(el('p', { class: 'ad-msg', texto: 'Ainda não há comentários.' }));
    comentarios.forEach(c => lista.appendChild(cartaoComentario(c, mapaUsuarios, denuncias.filter(d => d.comentarioId === c.id).length)));
  } else if (aba === 'pessoas') {
    if (!usuarios.length) lista.appendChild(el('p', { class: 'ad-msg', texto: 'Ninguém se cadastrou ainda.' }));
    usuarios.slice().sort((a, b) => ((b.criadoEm && b.criadoEm.seconds) || 0) - ((a.criadoEm && a.criadoEm.seconds) || 0)).forEach(u => {
      const nCom = comentarios.filter(c => c.uid === u.id).length;
      lista.appendChild(el('div', { class: 'ad-card' },
        el('div', { class: 'ad-topo' }, el('strong', { texto: u.apelido || 'Sem apelido' }), el('small', { texto: (u.email || 'e-mail não guardado') + ' · entrou em ' + quando(u.criadoEm) + ' · ' + nCom + ' comentário(s)' })),
        el('div', { class: 'ad-acoes' },
          u.email ? el('a', { class: 'ad-btn', href: 'mailto:' + u.email, texto: 'Escrever' }) : null,
          bloqueadoUid(u.id) ? el('span', { class: 'ad-tag', texto: 'Bloqueada' }) : el('button', { class: 'ad-btn', type: 'button', texto: 'Bloquear', onclick: agir(() => bloquear(u.id, u), 'Bloquear ' + u.apelido + '?') }),
          el('button', { class: 'ad-btn ad-perigo', type: 'button', texto: 'Apagar dados', onclick: agir(() => apagarDadosDe(u.id), 'Apagar o perfil, os comentários e os "eu vou" de ' + u.apelido + '? A pessoa poderá criar a conta de novo, a não ser que esteja bloqueada.') }))));
    });
  } else {
    if (!bloqueados.length) lista.appendChild(el('p', { class: 'ad-msg', texto: 'Ninguém está bloqueada.' }));
    bloqueados.forEach(b => lista.appendChild(el('div', { class: 'ad-card' },
      el('div', { class: 'ad-topo' }, el('strong', { texto: b.apelido || 'Sem apelido' }), el('small', { texto: (b.email || '') + ' · bloqueada em ' + quando(b.criadoEm) })),
      el('div', { class: 'ad-acoes' }, el('button', { class: 'ad-btn', type: 'button', texto: 'Desbloquear', onclick: agir(() => deleteDoc(doc(db, 'bloqueados', b.id)), 'Desbloquear esta pessoa?') })))));
  }
}

function telaEntrar(msg) {
  raiz.textContent = '';
  raiz.appendChild(el('div', { class: 'ad-entrar' },
    el('p', { class: 'ad-msg', texto: msg || 'Esta área é só para a administração da Vivasso. Entre com a conta Google da Vivasso.' }),
    el('button', { class: 'ad-btn ad-grande', type: 'button', texto: 'Entrar com Google', onclick: async () => {
      try { await signInWithPopup(auth, new GoogleAuthProvider()); } catch (e) { if (!String(e.code).includes('popup-closed')) telaEntrar('Não deu para entrar agora. Tente de novo.'); }
    } })));
}

onAuthStateChanged(auth, u => {
  if (!u) return telaEntrar();
  if ((u.email || '').toLowerCase() !== ADMIN_EMAIL) {
    raiz.textContent = '';
    raiz.appendChild(el('div', { class: 'ad-entrar' }, el('p', { class: 'ad-erro', texto: 'Esta conta (' + u.email + ') não tem acesso à administração.' }),
      el('button', { class: 'ad-btn', type: 'button', texto: 'Sair', onclick: () => signOut(auth) })));
    return;
  }
  carrega();
});

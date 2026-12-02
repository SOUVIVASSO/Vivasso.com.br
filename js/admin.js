// Administracao da comunidade: so a conta da Vivasso entra aqui.
// Ver pessoas, ler comentarios e denuncias, apagar, bloquear e escrever para alguem.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut }
  from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import { getFirestore, doc, setDoc, updateDoc, deleteDoc, collection, query, where, getDocs, limit, orderBy, serverTimestamp }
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
let aba = 'orgs';

async function carrega() {
  raiz.textContent = '';
  raiz.appendChild(el('p', { class: 'ad-msg', texto: 'Carregando...' }));
  const eventos = {};
  try { const r = await fetch('/eventos.json'); (await r.json()).forEach(e => { eventos[e.i] = e; }); } catch (e) {}
  const pega = async (nome, extra) => (await getDocs(extra ? query(collection(db, nome), limit(500)) : collection(db, nome))).docs.map(d => ({ id: d.id, ...d.data() }));
  try {
    const convDen = await pega('denunciasConversas').catch(() => []);
    const [usuarios, comentarios, denuncias, bloqueados, enviados, orgs] = await Promise.all([pega('usuarios'), pega('comentarios', true), pega('denuncias'), pega('bloqueados'), pega('eventos_enviados').catch(() => []), pega('organizadores').catch(() => [])]);
    enviados.sort((a, b) => ((b.criadoEm && b.criadoEm.seconds) || 0) - ((a.criadoEm && a.criadoEm.seconds) || 0));
    comentarios.sort((a, b) => ((b.criadoEm && b.criadoEm.seconds) || 0) - ((a.criadoEm && a.criadoEm.seconds) || 0));
    denuncias.sort((a, b) => ((b.criadoEm && b.criadoEm.seconds) || 0) - ((a.criadoEm && a.criadoEm.seconds) || 0));
    dados = { usuarios, comentarios, denuncias, bloqueados, eventos, enviados, orgs, convDen };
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
  for (const col of ['comentarios', 'vou', 'fui']) {
    const s = await getDocs(query(collection(db, col), where('uid', '==', uid)));
    for (const d of s.docs) await deleteDoc(d.ref);
  }
  try { await deleteDoc(doc(db, 'gostos', uid)); } catch (e) {}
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

const ROTULO = { novo: 'Novo', publicado: 'Publicado', recusado: 'Recusado' };
function slug(t) { return String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60); }
const tiraLinha = t => String(t || '').replace(/\s*\n\s*/g, ' ').trim();
function fichaPronta(x) {
  const l = ['---', 'title: ' + tiraLinha(x.nome), 'date: ' + x.data];
  if (x.dataFim) l.push('end: ' + x.dataFim);
  l.push('time: ' + tiraLinha(x.horario), 'category: ' + x.categoria, 'local: ' + tiraLinha(x.local));
  if (x.bairro) l.push('bairro: ' + tiraLinha(x.bairro));
  l.push('endereco: ' + tiraLinha(x.endereco), 'price: ' + (tiraLinha(x.preco) || 'Veja no site'), 'note: ' + tiraLinha(x.descricao), 'link: ' + tiraLinha(x.link), 'link_text: Ver detalhes');
  if (x.foto) l.push('image: ' + tiraLinha(x.foto), 'image_credit: Divulgação');
  if (x.percurso) l.push('percurso: ' + tiraLinha(x.percurso));
  l.push('organizacao: ' + tiraLinha(x.organizacao));
  if (x.contatoPublico) l.push('contato: ' + tiraLinha(x.contatoPublico));
  l.push('---', '');
  return { nome: x.data + '-' + slug(x.nome) + '.md', texto: l.join('\n') };
}
function cartaoEnviado(x) {
  const ficha = fichaPronta(x);
  const zap = String(x.contatoPrivado || '').replace(/\D/g, '');
  const campos = [['Quando', x.data + (x.dataFim ? ' até ' + x.dataFim : '') + ' · ' + x.horario], ['Onde', x.local + ' · ' + x.endereco + (x.bairro ? ' · ' + x.bairro : '')],
    ['Tipo', x.categoria], ['Valor', x.preco || '(não informado)'], ['Organização', x.organizacao], ['Contato público', x.contatoPublico || '(nenhum)'], ['Contato privado', x.contatoPrivado]];
  const muda = (st, msg) => agir(() => updateDoc(doc(db, 'eventos_enviados', x.id), { status: st }), msg);
  return el('div', { class: 'ad-card' },
    el('div', { class: 'ad-topo' }, el('strong', { texto: x.nome }), el('small', { texto: ROTULO[x.status] + ' · enviado por ' + (x.email || '') + ' em ' + quando(x.criadoEm) })),
    el('p', { class: 'ad-texto', texto: x.descricao }),
    ...campos.map(([k, v]) => el('p', { class: 'ad-evento', texto: k + ': ' + v })),
    el('p', { class: 'ad-evento' }, 'Link: ', el('a', { href: x.link, target: '_blank', rel: 'noopener', texto: x.link })),
    x.foto ? el('p', { class: 'ad-evento' }, 'Foto: ', el('a', { href: x.foto, target: '_blank', rel: 'noopener', texto: x.foto })) : null,
    el('div', { class: 'ad-acoes' },
      el('button', { class: 'ad-btn', type: 'button', texto: 'Copiar ficha pronta', onclick: async () => {
        try { await navigator.clipboard.writeText(ficha.texto); alert('Ficha copiada. Salve como content/agenda/' + ficha.nome + ' e rode publicar-site.ps1. Depois clique em "Marcar publicado".'); } catch (e) { prompt('Copie a ficha (Ctrl+C):', ficha.texto); }
      } }),
      zap ? el('a', { class: 'ad-btn', href: 'https://wa.me/' + (zap.length <= 11 ? '55' + zap : zap), target: '_blank', rel: 'noopener', texto: 'WhatsApp da organizadora' }) : null,
      x.email ? el('a', { class: 'ad-btn', href: 'mailto:' + x.email + '?subject=' + encodeURIComponent('Seu evento na Vivasso: ' + x.nome), texto: 'Escrever' }) : null,
      x.status !== 'publicado' ? el('button', { class: 'ad-btn', type: 'button', texto: 'Marcar publicado', onclick: muda('publicado') }) : null,
      x.status !== 'recusado' ? el('button', { class: 'ad-btn', type: 'button', texto: 'Recusar', onclick: muda('recusado', 'Marcar como recusado?') }) : null,
      el('button', { class: 'ad-btn ad-perigo', type: 'button', texto: 'Apagar', onclick: agir(() => deleteDoc(doc(db, 'eventos_enviados', x.id)), 'Apagar este envio de vez?') })));
}

function desenha() {
  const { usuarios, comentarios, denuncias, bloqueados, enviados, orgs, convDen } = dados;
  const mapaUsuarios = porUid();
  raiz.textContent = '';
  const novos = enviados.filter(x => x.status === 'novo').length;
  const pend = orgs.filter(o => o.status === 'pendente').length;
  const abas = [['orgs', 'Organizadoras (' + pend + ' a aprovar)'], ['enviados', 'Eventos enviados (' + novos + ' novo' + (novos === 1 ? '' : 's') + ')'], ['denuncias', 'Denúncias (' + denuncias.length + ')'], ['conversas', 'Conversas denunciadas (' + convDen.length + ')'], ['comentarios', 'Comentários (' + comentarios.length + ')'], ['pessoas', 'Pessoas (' + usuarios.length + ')'], ['bloqueados', 'Bloqueadas (' + bloqueados.length + ')']];
  raiz.appendChild(el('div', { class: 'ad-abas' }, ...abas.map(([k, t]) => el('button', { class: 'ad-aba' + (aba === k ? ' on' : ''), type: 'button', texto: t, onclick: () => { aba = k; desenha(); } })),
    el('button', { class: 'ad-aba ad-sair', type: 'button', texto: 'Atualizar', onclick: carrega })));
  const lista = el('div', { class: 'ad-lista' });
  raiz.appendChild(lista);

  if (aba === 'orgs') {
    if (!orgs.length) lista.appendChild(el('p', { class: 'ad-msg', texto: 'Nenhum pedido de cadastro ainda.' }));
    orgs.slice().sort((a, b) => (a.status === 'pendente' ? 0 : 1) - (b.status === 'pendente' ? 0 : 1)).forEach(o => {
      const zap = String(o.contatoPrivado || '').replace(/\D/g, '');
      const muda = (st, msg) => agir(() => updateDoc(doc(db, 'organizadores', o.id), { status: st }), msg);
      lista.appendChild(el('div', { class: 'ad-card' },
        el('div', { class: 'ad-topo' }, el('strong', { texto: o.organizacao }), el('small', { texto: (o.status === 'pendente' ? 'A aprovar' : o.status === 'aprovado' ? 'Aprovada' : 'Recusada') + ' · ' + (o.email || '') + ' · ' + quando(o.criadoEm) })),
        el('p', { class: 'ad-texto', texto: o.sobre }),
        el('p', { class: 'ad-evento', texto: 'Contato público: ' + (o.contatoPublico || '(nenhum)') + ' · Contato privado: ' + o.contatoPrivado + (o.ramo ? ' · Ramo: ' + o.ramo : '') + (o.cnpj ? ' · CNPJ: ' + o.cnpj : '') }),
        el('div', { class: 'ad-acoes' },
          o.status !== 'aprovado' ? el('button', { class: 'ad-btn', type: 'button', texto: 'Aprovar', onclick: muda('aprovado', 'Aprovar ' + o.organizacao + '? Ela poderá enviar eventos.') }) : null,
          o.status !== 'recusado' ? el('button', { class: 'ad-btn', type: 'button', texto: 'Recusar', onclick: muda('recusado', 'Recusar este cadastro?') }) : null,
          zap ? el('a', { class: 'ad-btn', href: 'https://wa.me/' + (zap.length <= 11 ? '55' + zap : zap) + '?text=' + encodeURIComponent(o.status === 'aprovado' ? 'Oi! Seu cadastro de organizadora na Vivasso foi aprovado. Já pode enviar seus eventos em vivasso.com.br/publique/' : 'Oi! Aqui é da Vivasso, sobre o seu cadastro de organizadora.'), target: '_blank', rel: 'noopener', texto: 'WhatsApp da organizadora' }) : null,
          o.email ? el('a', { class: 'ad-btn', href: 'mailto:' + o.email, texto: 'Escrever' }) : null,
          el('button', { class: 'ad-btn ad-perigo', type: 'button', texto: 'Apagar', onclick: agir(() => deleteDoc(doc(db, 'organizadores', o.id)), 'Apagar este cadastro?') }))));
    });
  } else if (aba === 'enviados') {
    if (!enviados.length) lista.appendChild(el('p', { class: 'ad-msg', texto: 'Nenhum evento enviado ainda.' }));
    enviados.forEach(x => lista.appendChild(cartaoEnviado(x)));
  } else if (aba === 'denuncias') {
    if (!denuncias.length) lista.appendChild(el('p', { class: 'ad-msg', texto: 'Nenhuma denúncia. Tudo tranquilo.' }));
    const vistos = new Set();
    denuncias.forEach(d => {
      if (vistos.has(d.comentarioId)) return;
      vistos.add(d.comentarioId);
      const c = comentarios.find(x => x.id === d.comentarioId);
      const n = denuncias.filter(x => x.comentarioId === d.comentarioId).length;
      if (/^[fp]:/.test(String(d.comentarioId))) {
        const alvo = d.comentarioId.slice(2).split('/')[0];
        const ehPost = d.comentarioId.startsWith('p:');
        lista.appendChild(el('div', { class: 'ad-card' }, el('p', { class: 'ad-texto', texto: 'Denúncia no ' + (ehPost ? 'feed' : 'fórum') + ' (' + n + '). Abra para ler e apagar, se precisar.' }),
          el('div', { class: 'ad-acoes' },
            el('a', { class: 'ad-btn', href: ehPost ? '/forum/#feed' : '/forum/#t=' + alvo, target: '_blank', rel: 'noopener', texto: 'Abrir no fórum' }),
            el('button', { class: 'ad-btn', type: 'button', texto: 'Limpar denúncia', onclick: agir(async () => { for (const x of denuncias.filter(y => y.comentarioId === d.comentarioId)) await deleteDoc(doc(db, 'denuncias', x.id)); }) }))));
        return;
      }
      if (!c) {
        lista.appendChild(el('div', { class: 'ad-card' }, el('p', { class: 'ad-texto', texto: 'Comentário denunciado já foi apagado.' }),
          el('div', { class: 'ad-acoes' }, el('button', { class: 'ad-btn', type: 'button', texto: 'Limpar denúncia', onclick: agir(async () => { for (const x of denuncias.filter(y => y.comentarioId === d.comentarioId)) await deleteDoc(doc(db, 'denuncias', x.id)); }) }))));
        return;
      }
      const card = cartaoComentario(c, mapaUsuarios, n);
      card.querySelector('.ad-acoes').appendChild(el('button', { class: 'ad-btn', type: 'button', texto: 'Ignorar denúncia', onclick: agir(async () => { for (const x of denuncias.filter(y => y.comentarioId === d.comentarioId)) await deleteDoc(doc(db, 'denuncias', x.id)); }) }));
      lista.appendChild(card);
    });
  } else if (aba === 'conversas') {
    if (!convDen.length) lista.appendChild(el('p', { class: 'ad-msg', texto: 'Nenhuma conversa denunciada. As conversas privadas só podem ser lidas depois de uma denúncia.' }));
    convDen.forEach(d => {
      const ids = d.id.split('_');
      const nomes = ids.map(u => (mapaUsuarios[u] && mapaUsuarios[u].apelido) || u.slice(0, 6)).join(' e ');
      const msgs = el('div', { class: 'ad-texto' });
      const card = el('div', { class: 'ad-card' }, el('p', { class: 'ad-texto', texto: 'Conversa entre ' + nomes + '. Denunciada por ' + ((mapaUsuarios[d.uid] && mapaUsuarios[d.uid].apelido) || d.uid) + ' em ' + quando(d.criadoEm) + '.' }), msgs,
        el('div', { class: 'ad-acoes' },
          el('button', { class: 'ad-btn', type: 'button', texto: 'Ler mensagens', onclick: async ev => {
            ev.target.disabled = true; msgs.textContent = '';
            try {
              const s = await getDocs(query(collection(db, 'conversas', d.id, 'mensagens'), orderBy('criadoEm', 'asc'), limit(300)));
              s.docs.forEach(m => { const x = m.data(); msgs.appendChild(el('p', { texto: ((mapaUsuarios[x.uid] && mapaUsuarios[x.uid].apelido) || x.uid) + ': ' + x.texto })); });
              if (!s.docs.length) msgs.textContent = 'Sem mensagens.';
            } catch (e) { msgs.textContent = 'Não deu para ler: ' + (e.code || e.message); }
          } }),
          el('button', { class: 'ad-btn', type: 'button', texto: 'Limpar denúncia', onclick: agir(async () => { await deleteDoc(doc(db, 'denunciasConversas', d.id)); }) })));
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

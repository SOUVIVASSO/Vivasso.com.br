// Mensagens privadas: a primeira mensagem vai como pedido; so depois que a outra pessoa aceita a conversa continua.
import { collection, doc, getDoc, query, where, orderBy, limit, onSnapshot, writeBatch, serverTimestamp, addDoc }
  from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
const { db, sessao, abrirEntrar, erroTexto } = await import(document.getElementById('conta-nav').dataset.modulo);

function el(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
export const cidDe = (a, b) => [a, b].sort().join('_');
const CORES = ['#1079aa', '#8e74c8', '#d281aa', '#e59a10', '#2f9e7e'];
function ha(ts) {
  if (!ts || !ts.seconds) return 'agora';
  const d = new Date(ts.seconds * 1000), h = new Date();
  const hora = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Fortaleza' });
  return d.toDateString() === h.toDateString() ? hora : d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', timeZone: 'America/Fortaleza' }) + ' ' + hora;
}

// nomes e fotos publicos
const perfis = {};
async function perfilDe(uid) {
  if (perfis[uid]) return perfis[uid];
  try { const s = await getDoc(doc(db, 'perfisPublicos', uid)); perfis[uid] = s.exists() ? s.data() : { apelido: 'Pessoa', foto: '' }; }
  catch (e) { perfis[uid] = { apelido: 'Pessoa', foto: '' }; }
  return perfis[uid];
}
function avatar(p, uid, grande) {
  const n = ((p && p.apelido) || '?').trim(); let h = 0; for (const ch of uid || n) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const a = el('span', 'forum-av' + (grande ? ' g' : ''), n.charAt(0).toUpperCase()); a.style.background = CORES[h % CORES.length];
  if (p && p.foto) { const i = document.createElement('img'); i.src = p.foto; i.alt = ''; i.referrerPolicy = 'no-referrer'; a.textContent = ''; a.appendChild(i); }
  return a;
}

// grava uma mensagem (e o aviso no sininho de quem recebe)
function gravaMensagem(b, cid, outro, texto, primeira) {
  const s = sessao(); const eu = s.usuario.uid;
  b.update(doc(db, 'usuarios', eu), { apelido: s.perfil.apelido, ultimoComentario: serverTimestamp() });
  const mref = primeira ? doc(db, 'conversas', cid, 'mensagens', 'primeira') : doc(collection(db, 'conversas', cid, 'mensagens'));
  b.set(mref, { uid: eu, texto, criadoEm: serverTimestamp() });
  b.set(doc(db, 'usuarios', outro, 'notificacoes', 'm_' + mref.id), {
    tipo: 'mensagem', titulo: primeira ? s.perfil.apelido + ' quer conversar com você' : s.perfil.apelido + ' enviou uma mensagem',
    texto: texto.slice(0, 150), link: '/conta/?c=' + cid + '#mensagens', de: eu, conversaId: cid, respId: mref.id, lida: false, criadoEm: serverTimestamp(),
  });
}

// ---------------------------------------------------------------- janela "Enviar mensagem"
export async function abrirMensagem(outroUid, outroNome) {
  const s = sessao();
  if (!s.usuario || !s.perfil) return abrirEntrar();
  const eu = s.usuario.uid;
  if (outroUid === eu) return;
  const cid = cidDe(eu, outroUid);
  document.querySelectorAll('.com-modal').forEach(m => m.remove());
  const caixa = el('div', 'com-caixa'); caixa.setAttribute('role', 'dialog'); caixa.setAttribute('aria-modal', 'true');
  const fundo = el('div', 'com-modal'); fundo.appendChild(caixa);
  const fecha = () => { fundo.remove(); document.body.classList.remove('com-aberto'); };
  fundo.addEventListener('click', e => { if (e.target === fundo) fecha(); });
  const x = el('button', 'com-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Fechar'); x.addEventListener('click', fecha);
  caixa.appendChild(x);
  document.body.appendChild(fundo); document.body.classList.add('com-aberto');
  const nome = outroNome || 'essa pessoa';
  caixa.appendChild(el('h3', null, 'Mensagem para ' + nome));
  const corpo = el('div'); caixa.appendChild(corpo); corpo.appendChild(el('p', 'com-carregando', 'Um instante...'));
  let conv = null;
  try { const c = await getDoc(doc(db, 'conversas', cid)); conv = c.exists() ? c.data() : null; }
  catch (e) { corpo.textContent = ''; corpo.appendChild(el('p', null, 'Não deu para abrir agora. Tente de novo.')); return; }
  corpo.textContent = '';
  const aviso = (t, link, rotulo) => { corpo.appendChild(el('p', null, t)); if (link) { const a = el('a', 'com-btn', rotulo); a.href = link; a.style.display = 'inline-block'; a.style.textDecoration = 'none'; corpo.appendChild(a); } };
  if (conv) {
    if (conv.status === 'aceita') return aviso('Vocês já estão conversando.', '/conta/?c=' + cid + '#mensagens', 'Abrir a conversa');
    if (conv.status === 'pendente' && conv.iniciadaPor === eu) return aviso('Você já enviou uma mensagem para ' + nome + '. Quando a pessoa aceitar, vocês podem continuar conversando.');
    if (conv.status === 'pendente') return aviso(nome + ' já te mandou uma mensagem e espera a sua resposta.', '/conta/?c=' + cid + '#mensagens', 'Ver o pedido');
    return aviso('Não é possível enviar mensagem para essa pessoa.');
  }
  corpo.appendChild(el('p', null, 'Você pode mandar uma primeira mensagem. Se ' + nome + ' aceitar, vocês continuam conversando. Até lá, só dá para enviar essa.'));
  const ta = el('textarea'); ta.rows = 5; ta.maxLength = 1000; ta.placeholder = 'Oi! Vi sua resposta no fórum e queria perguntar...'; ta.setAttribute('aria-label', 'Sua mensagem');
  ta.className = 'msg-ta'; corpo.appendChild(ta);
  corpo.appendChild(el('p', 'pub-nota', 'Por segurança, não passe telefone, endereço ou dinheiro logo de cara. Combine encontros em lugares públicos.'));
  const erro = el('p', 'com-erro'); erro.setAttribute('role', 'alert'); corpo.appendChild(erro);
  const bt = el('button', 'com-btn', 'Enviar mensagem'); bt.type = 'button'; corpo.appendChild(bt);
  bt.addEventListener('click', async () => {
    const texto = ta.value.trim();
    if (!texto) { erro.textContent = 'Escreva a mensagem.'; return; }
    bt.disabled = true; erro.textContent = '';
    try {
      const b = writeBatch(db);
      b.set(doc(db, 'conversas', cid), { membros: [eu, outroUid].sort(), iniciadaPor: eu, status: 'pendente', ultimaEm: serverTimestamp(), ultimoTexto: texto.slice(0, 80), ultimoDe: eu });
      gravaMensagem(b, cid, outroUid, texto, true);
      await b.commit();
      corpo.textContent = ''; corpo.appendChild(el('p', null, 'Mensagem enviada. Se ' + nome + ' aceitar, vocês podem continuar conversando. Você será avisada no sininho.'));
    } catch (e) { erro.textContent = erroTexto(e); bt.disabled = false; }
  });
}

// ---------------------------------------------------------------- caixa de mensagens (Minha conta)
let montado = false;
export function montaMensagens(raiz) {
  if (montado) return; montado = true;
  const s = sessao(); const eu = s.usuario.uid;
  raiz.textContent = '';
  const wrap = el('div', 'msg-wrap');
  const lado = el('div', 'msg-lado'), fio = el('div', 'msg-fio');
  wrap.append(lado, fio); raiz.appendChild(wrap);
  let statusDesenhado = null, convs = [], atual = new URLSearchParams(location.search).get('c') || null, desligaFio = null;
  const visto = () => { try { return JSON.parse(localStorage.getItem('vivasso_msgvisto') || '{}'); } catch (e) { return {}; } };
  const marcaVisto = cid => { try { const v = visto(); v[cid] = Date.now(); localStorage.setItem('vivasso_msgvisto', JSON.stringify(v)); } catch (e) {} };
  const outroDe = c => c.membros.find(m => m !== eu);

  onSnapshot(query(collection(db, 'conversas'), where('membros', 'array-contains', eu)), async snap => {
    convs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    await Promise.all(convs.map(c => perfilDe(outroDe(c))));
    convs.sort((a, b) => ((b.ultimaEm && b.ultimaEm.seconds) || 9e9) - ((a.ultimaEm && a.ultimaEm.seconds) || 9e9));
    if (!atual && convs.length && !window.matchMedia('(max-width:860px)').matches) abre(convs[0].id); else { desenhaLado(); const cc = convs.find(x => x.id === atual); const chave = cc ? cc.status : ''; if (atual && chave !== statusDesenhado) { statusDesenhado = chave; desenhaFioCab(); if (desligaFio === null) abre(atual); } }
  }, () => { lado.textContent = ''; lado.appendChild(el('p', 'msg-vazio', 'Não deu para carregar as mensagens agora.')); });

  function secao(titulo, lista) {
    if (!lista.length) return;
    lado.appendChild(el('h4', 'msg-sec', titulo));
    lista.forEach(c => {
      const p = perfis[outroDe(c)] || {};
      const it = el('button', 'msg-item' + (c.id === atual ? ' on' : '')); it.type = 'button';
      it.appendChild(avatar(p, outroDe(c), true));
      const m = el('span', 'msg-item-c'); m.appendChild(el('strong', null, p.apelido || 'Pessoa'));
      m.appendChild(el('small', null, (c.ultimoDe === eu ? 'Você: ' : '') + (c.ultimoTexto || '')));
      it.appendChild(m);
      const novo = c.ultimoDe !== eu && c.ultimaEm && c.ultimaEm.seconds * 1000 > (visto()[c.id] || 0) && c.id !== atual;
      if (novo) it.appendChild(el('i', 'notif-dot'));
      it.addEventListener('click', () => abre(c.id));
      lado.appendChild(it);
    });
  }
  function desenhaLado() {
    lado.textContent = '';
    wrap.classList.toggle('com-fio', !!atual);
    if (!convs.length) { lado.appendChild(el('p', 'msg-vazio', 'Você ainda não tem mensagens. Para começar, abra uma conversa no Fórum e use "Enviar mensagem" em quem respondeu.')); return; }
    secao('Pedidos para você', convs.filter(c => c.status === 'pendente' && c.iniciadaPor !== eu));
    secao('Conversas', convs.filter(c => c.status === 'aceita'));
    secao('Enviados, aguardando', convs.filter(c => c.status === 'pendente' && c.iniciadaPor === eu));
  }

  function abre(cid) {
    atual = cid; marcaVisto(cid); { const cc = convs.find(x => x.id === cid); statusDesenhado = cc ? cc.status : null; }
    if (desligaFio) { desligaFio(); desligaFio = null; }
    desenhaLado(); desenhaFioCab();
    desligaFio = onSnapshot(query(collection(db, 'conversas', cid, 'mensagens'), orderBy('criadoEm', 'asc'), limit(300)), s => {
      const lista = fio.querySelector('.msg-lista'); if (!lista) return;
      const baixo = lista.scrollHeight - lista.scrollTop - lista.clientHeight < 80;
      lista.textContent = '';
      s.docs.forEach(d => {
        const m = d.data(); const meu = m.uid === eu;
        const b = el('div', 'msg-bolha' + (meu ? ' meu' : '')); b.appendChild(el('p', null, m.texto)); b.appendChild(el('small', null, ha(m.criadoEm)));
        lista.appendChild(b);
      });
      if (baixo || s.docs.length) lista.scrollTop = lista.scrollHeight;
      marcaVisto(cid);
    }, () => {});
  }

  function desenhaFioCab() {
    fio.textContent = '';
    const c = convs.find(x => x.id === atual);
    if (!c) { fio.appendChild(el('p', 'msg-vazio', 'Escolha uma conversa.')); return; }
    const outro = outroDe(c), p = perfis[outro] || { apelido: 'Pessoa' };
    const cab = el('div', 'msg-cab');
    const volta = el('button', 'msg-volta', '← Voltar'); volta.type = 'button'; volta.addEventListener('click', () => { atual = null; if (desligaFio) { desligaFio(); desligaFio = null; } desenhaLado(); desenhaFioCab(); });
    cab.appendChild(volta); cab.appendChild(avatar(p, outro, true)); cab.appendChild(el('strong', null, p.apelido));
    const mais = el('span', 'msg-mais');
    const den = el('button', 'com-link', 'Denunciar'); den.type = 'button';
    den.addEventListener('click', async () => {
      if (!confirm('Denunciar esta conversa? A equipe da Vivasso poderá ler as mensagens para avaliar.')) return;
      try { await addDoc2(c.id); } catch (e) { /* ja denunciada */ }
      alert('Obrigado. A equipe da Vivasso vai olhar.');
    });
    mais.appendChild(den);
    if (c.status !== 'bloqueada') {
      const blq = el('button', 'com-link', 'Bloquear'); blq.type = 'button';
      blq.addEventListener('click', () => muda(c, 'bloqueada', 'Bloquear ' + p.apelido + '? Vocês não poderão mais trocar mensagens.'));
      if (c.status === 'aceita' || (c.status === 'pendente' && c.iniciadaPor !== eu)) mais.appendChild(blq);
    }
    cab.appendChild(mais); fio.appendChild(cab);
    const lista = el('div', 'msg-lista'); fio.appendChild(lista);
    const rodape = el('div', 'msg-rodape'); fio.appendChild(rodape);
    if (c.status === 'pendente' && c.iniciadaPor !== eu) {
      rodape.appendChild(el('p', null, p.apelido + ' quer conversar com você. Se aceitar, vocês poderão trocar mensagens.'));
      const bs = el('div', 'msg-botoes');
      const ok = el('button', 'com-btn', 'Aceitar'); ok.type = 'button'; ok.addEventListener('click', () => muda(c, 'aceita'));
      const no = el('button', 'com-btn com-btn-claro', 'Recusar'); no.type = 'button'; no.addEventListener('click', () => muda(c, 'recusada', 'Recusar? A pessoa não poderá mandar outra mensagem.'));
      bs.append(ok, no); rodape.appendChild(bs);
    } else if (c.status === 'pendente') {
      rodape.appendChild(el('p', 'pub-nota', 'Aguardando ' + p.apelido + ' aceitar. Você só pode enviar uma mensagem até lá.'));
    } else if (c.status === 'aceita') {
      const ta = el('textarea', 'msg-ta'); ta.rows = 2; ta.maxLength = 1000; ta.placeholder = 'Escreva uma mensagem'; ta.setAttribute('aria-label', 'Mensagem');
      const erro = el('p', 'com-erro'); erro.setAttribute('role', 'alert');
      const bt = el('button', 'com-btn', 'Enviar'); bt.type = 'button';
      const envia = async () => {
        const texto = ta.value.trim(); if (!texto) return; bt.disabled = true; erro.textContent = '';
        try {
          const b = writeBatch(db);
          b.update(doc(db, 'conversas', c.id), { ultimaEm: serverTimestamp(), ultimoTexto: texto.slice(0, 80), ultimoDe: eu });
          gravaMensagem(b, c.id, outro, texto, false);
          await b.commit(); ta.value = '';
        } catch (e) { erro.textContent = erroTexto(e); }
        bt.disabled = false;
      };
      bt.addEventListener('click', envia);
      ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); envia(); } });
      rodape.append(ta, bt, erro);
    } else {
      rodape.appendChild(el('p', 'pub-nota', 'Esta conversa foi encerrada.'));
    }
  }
  async function addDoc2(cid) {
    const { setDoc } = await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js');
    await setDoc(doc(db, 'denunciasConversas', cid), { uid: eu, motivo: '', criadoEm: serverTimestamp() });
  }
  async function muda(c, status, pergunta) {
    if (pergunta && !confirm(pergunta)) return;
    try {
      const { updateDoc } = await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js');
      await updateDoc(doc(db, 'conversas', c.id), status === 'bloqueada' ? { status, bloqueadoPor: eu } : { status });
    } catch (e) { alert(erroTexto(e)); }
  }
  if (atual) abre(atual);
}

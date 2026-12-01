// Resumo da comunidade na pagina inicial: eventos com mais "eu vou" e comentarios recentes.
// So le dados publicos (as regras do Firestore ja deixam qualquer pessoa ler). Carrega quando a secao aparece na tela.
const alvo = document.getElementById('cal-comunidade');
if (alvo) {
  const dados = document.getElementById('eventos-json');
  let EV = [];
  try { EV = JSON.parse(dados.textContent); } catch (e) {}
  const nome = id => { const e = EV.find(x => x.i === id); return e ? e.t : null; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  async function carrega() {
    try {
      const { initializeApp } = await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js');
      const { getFirestore, collection, query, orderBy, limit, getDocs } = await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js');
      const app = initializeApp({
        apiKey: 'AIzaSyDsAekfyEnN-Lrh6SM6l-bdhpqZBeZQXuY', authDomain: 'vivasso-site.firebaseapp.com', projectId: 'vivasso-site',
        storageBucket: 'vivasso-site.firebasestorage.app', messagingSenderId: '1032119757430', appId: '1:1032119757430:web:fe9fedb428adcac6cb4d57'
      }, 'home');
      const db = getFirestore(app);
      const [vou, com] = await Promise.all([
        getDocs(query(collection(db, 'vou'), limit(1000))),
        getDocs(query(collection(db, 'comentarios'), orderBy('criadoEm', 'desc'), limit(3)))
      ]);
      const cont = {};
      vou.forEach(d => { const id = d.data().eventoId; if (id && nome(id)) cont[id] = (cont[id] || 0) + 1; });
      const top = Object.keys(cont).sort((a, b) => cont[b] - cont[a]).slice(0, 3);
      const coments = [];
      com.forEach(d => { const c = d.data(); if (c.texto && nome(c.eventoId)) coments.push(c); });
      if (!top.length && !coments.length) return;
      let h = '';
      if (top.length) {
        h += '<div class="ch-col"><p class="ch-sub">Mais animados</p>' + top.map(id =>
          '<a class="ch-linha" href="/agenda/"><strong>' + esc(nome(id)) + '</strong><span>' + cont[id] + (cont[id] === 1 ? ' pessoa vai' : ' pessoas vão') + '</span></a>').join('') + '</div>';
      }
      if (coments.length) {
        h += '<div class="ch-col"><p class="ch-sub">Comentários recentes</p>' + coments.map(c =>
          '<div class="ch-coment"><p>“' + esc(c.texto.length > 140 ? c.texto.slice(0, 137) + '...' : c.texto) + '”</p><span>' + esc(c.apelido || 'Alguém') + ' em ' + esc(nome(c.eventoId)) + '</span></div>').join('') + '</div>';
      }
      alvo.innerHTML = '<div class="ch-comu-dados">' + h + '</div>';
    } catch (e) { /* sem conexao ou sem permissao: fica o convite */ }
  }
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { io.disconnect(); carrega(); } }, { rootMargin: '300px' });
    io.observe(alvo);
  } else carrega();
}

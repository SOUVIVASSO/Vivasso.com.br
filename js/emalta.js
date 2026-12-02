// "Em alta": eventos futuros com mais "eu vou". Fica escondido ate haver gente suficiente.
// Para mudar o minimo de pessoas, troque o numero abaixo.
const MINIMO_POR_EVENTO = 3;      // so entra quem tem pelo menos esse tanto de "eu vou"
const MINIMO_NA_LISTA = 2;        // e so aparece a faixa se pelo menos 2 eventos passarem do minimo
import { collection, query, getDocs, limit }
  from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
const tag = document.querySelector('script[src*="emalta.js"]');
const { db } = await import(tag.dataset.modulo);

const alvo = document.getElementById('cal');
if (alvo) {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const d = new Date(), HJ = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  // guarda a contagem por 1 hora no aparelho, para nao ler o banco a cada visita
  async function contagens() {
    try { const c = JSON.parse(localStorage.getItem('vivasso_emalta') || 'null'); if (c && Date.now() - c.t < 3600000) return c.n; } catch (e) {}
    const n = {};
    const s = await getDocs(query(collection(db, 'vou'), limit(3000)));
    s.docs.forEach(x => { const id = x.data().eventoId; if (id) n[id] = (n[id] || 0) + 1; });
    try { localStorage.setItem('vivasso_emalta', JSON.stringify({ t: Date.now(), n })); } catch (e) {}
    return n;
  }
  try {
    const [n, evs] = await Promise.all([contagens(), fetch('/eventos.json').then(r => r.json())]);
    const lista = evs.filter(e => e.d && (e.e || e.d) >= HJ && (n[e.i] || 0) >= MINIMO_POR_EVENTO)
      .sort((a, b) => n[b.i] - n[a.i] || a.d.localeCompare(b.d)).slice(0, 6);
    if (lista.length >= MINIMO_NA_LISTA) {
      const sec = document.createElement('div');
      sec.className = 'ch-bloco ra em-alta';
      sec.innerHTML = '<h3 class="ch-titulo">Em alta</h3><div class="ra-trilho">' + lista.map(e => {
        const p = e.d.split('-');
        return '<a class="ra-card c-' + esc(e.c) + '" href="/agenda/?dia=' + esc(e.d < HJ ? HJ : e.d) + '">' +
          (e.f ? '<span class="ra-foto"><img src="' + esc(e.f) + '" alt="" loading="lazy"></span>' : '<span class="ra-foto ra-sem"></span>') +
          '<span class="ra-corpo"><small>' + p[2] + ' ' + MES[+p[1] - 1] + '</small><strong>' + esc(e.t) + '</strong>' +
          '<span class="ev-price">' + n[e.i] + ' pessoas vão</span></span></a>';
      }).join('') + '</div>';
      alvo.parentNode.insertBefore(sec, alvo);
    }
  } catch (e) { /* sem faixa */ }
}

/* Compartilhado entre Catálogo e Livraria: consulta e apresentação dos drops do Free Duel. */
let rhDropOpponentsPromise = null;

function rhEscapeDropText(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
}

function rhLoadDropOpponents() {
    if (!rhDropOpponentsPromise) {
        rhDropOpponentsPromise = fetch('../basededados/decksoponentes.json', { cache: 'no-cache' })
            .then(response => {
                if (!response.ok) throw new Error('Falha ao carregar drops');
                return response.json();
            })
            .then(data => Array.isArray(data.oponentes) ? data.oponentes : [])
            .catch(error => {
                rhDropOpponentsPromise = null;
                throw error;
            });
    }
    return rhDropOpponentsPromise;
}

async function rhRenderCardDropSources(cardId, targetId) {
    const target = document.getElementById(targetId);
    if (!target) return;

    target.innerHTML = '<p class="rh-drop-muted">Consultando drops cadastrados...</p>';
    try {
        const opponents = await rhLoadDropOpponents();
        const matches = opponents.filter(opponent =>
            ['spow', 'stec', 'bcd'].some(key =>
                (opponent.drops?.[key] || []).some(id => Number(id) === Number(cardId))
            )
        );

        if (!matches.length) {
            target.innerHTML = '<p class="rh-drop-muted">Esta carta não aparece nos drops cadastrados dos duelistas.</p>';
            return;
        }

        target.innerHTML = '<div class="rh-drop-list">' + matches.map(opponent => {
            const name = opponent.nome || opponent.id;
            const safeName = rhEscapeDropText(name);
            const initials = rhEscapeDropText(
                String(name).trim().split(/\s+/).slice(0, 2).map(part => part[0] || '').join('').toUpperCase()
            );
            const image = '../imagens/oponentes/' + encodeURIComponent(opponent.id) + '.png';
            return '<div class="rh-drop-character">' +
                '<div class="rh-drop-avatar">' +
                '<img src="' + image + '" alt="' + safeName + '" loading="lazy" ' +
                'onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'flex\';">' +
                '<span style="display:none">' + initials + '</span></div>' +
                '<strong>' + safeName + '</strong></div>';
        }).join('') + '</div><p class="rh-drop-foot">' +
            matches.length + ' duelista(s) podem entregar esta carta em recompensas aleatórias.</p>';
    } catch (error) {
        target.innerHTML = '<p class="rh-drop-muted">Não foi possível consultar os drops agora. Tente abrir os detalhes novamente.</p>';
    }
}

(() => {
    if (document.getElementById('rh-drop-style')) return;
    const style = document.createElement('style');
    style.id = 'rh-drop-style';
    style.textContent = '.rh-drop-section{margin-top:14px;padding:12px;border:1px solid rgba(212,175,55,.22);border-radius:9px;background:rgba(5,10,18,.58)}' +
        '.rh-drop-heading{display:flex;align-items:center;gap:8px;margin-bottom:9px;color:#f5d061;font-size:11px;font-weight:800;letter-spacing:.1em}' +
        '.rh-drop-list{display:flex;flex-wrap:wrap;gap:12px 10px}' +
        '.rh-drop-character{width:68px;display:flex;flex-direction:column;align-items:center;gap:5px;text-align:center}' +
        '.rh-drop-avatar{width:58px;height:58px;overflow:hidden;border-radius:8px;border:1px solid rgba(212,175,55,.42);background:#0b1220;box-shadow:0 3px 10px #0008}' +
        '.rh-drop-avatar img{width:100%;height:100%;display:block;object-fit:cover;object-position:center 24%}' +
        '.rh-drop-avatar span{width:100%;height:100%;align-items:center;justify-content:center;color:#f5d061;font-size:17px;font-weight:800}' +
        '.rh-drop-character strong{display:block;width:100%;color:#e2e8f0;font-size:10px;line-height:1.2;overflow-wrap:anywhere}' +
        '.rh-drop-muted,.rh-drop-foot{color:#94a3b8;font-size:11px}' +
        '.rh-drop-foot{margin-top:8px}';
    document.head.appendChild(style);
})();

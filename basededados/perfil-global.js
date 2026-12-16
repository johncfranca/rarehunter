(function () {
  'use strict';
  const SESSION_KEY = 'ygo_rh_active_session';
  const PROFILE_KEY_PREFIX = 'ygo_rh_duelist_profile_v1_';
  const ACCOUNT_PREFIX = 'ygo_rh_account_data_';
  const DEFAULT_AVATAR = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="22" fill="#131929"/><circle cx="60" cy="45" r="21" fill="#d4af37" fill-opacity=".35" stroke="#f5d061" stroke-width="2"/><path d="M22 108 C28 82 44 74 60 74 C76 74 92 82 98 108Z" fill="#d4af37" fill-opacity=".25" stroke="#f5d061" stroke-width="2"/></svg>');
  function read(key) { try { return JSON.parse(localStorage.getItem(key) || sessionStorage.getItem(key) || 'null'); } catch (_) { return null; } }
  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.onload = resolve;
      script.onerror = () => reject(new Error('Falha ao carregar ' + src));
      document.head.appendChild(script);
    });
  }
  async function requireSupabaseSession() {
    if (!window.supabase) await loadScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2');
    if (!window.RH_SUPABASE) await loadScript('../basededados/supabase-client.js');
    const { data, error } = await window.RH_SUPABASE.auth.getSession();
    if (error || !data.session?.user) {
      sessionStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(SESSION_KEY);
      location.replace('../index.html');
      return null;
    }
    const currentFile = (location.pathname.split('/').pop() || '').toLowerCase();
    const authUser = data.session.user;
    const isPrimaryAdmin = authUser.id === '0391f922-8bfb-4998-8816-4f66bc99f2a4';
    if (currentFile !== 'escolher-deck.html' && !isPrimaryAdmin && !authUser.user_metadata?.starter_deck) {
      if (currentFile === 'freeduel.html' || currentFile === 'duelo.html') {
        sessionStorage.setItem('rh_after_starter_deck', currentFile);
      }
      location.replace('../navegacao/escolher-deck.html');
      return null;
    }
    return await window.RHAuth.syncLegacySession(authUser);
  }
  function initBottomNavigation() {
    const currentFile = (location.pathname.split('/').pop() || 'home.html').toLowerCase();
    if (currentFile === 'duelo.html' || document.getElementById('rh-bottom-nav')) return;
    const style = document.createElement('style');
    style.id = 'rh-bottom-nav-critical-style';
    style.textContent = '#rh-bottom-nav{position:fixed!important;left:50%!important;bottom:0!important;transform:translateX(-50%)!important;z-index:9999!important;width:min(100%,760px)!important;height:76px!important;padding:7px 12px calc(7px + env(safe-area-inset-bottom))!important;display:grid!important;grid-template-columns:repeat(5,minmax(0,1fr))!important;align-items:center!important;gap:5px!important;background:rgba(5,12,23,.97)!important;border:1px solid rgba(71,85,105,.55)!important;border-bottom:0!important;border-radius:22px 22px 0 0!important;box-shadow:0 -12px 35px rgba(0,0,0,.42)!important;backdrop-filter:blur(18px)!important;box-sizing:border-box!important}#rh-bottom-nav a{height:55px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;color:#94a3b8;text-decoration:none;font:600 10px Inter,Arial,sans-serif}#rh-bottom-nav a .rh-nav-icon{font-size:21px;line-height:1}#rh-bottom-nav a.active{color:#25d9ed;background:rgba(6,182,212,.08);border-radius:14px}#rh-bottom-nav a.rh-nav-play{height:66px;margin-top:-25px;color:#07111b}#rh-bottom-nav a.rh-nav-play .rh-nav-icon{width:58px;height:58px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(145deg,#26e3ef,#00a9cf);border:5px solid rgba(5,12,23,.95);box-shadow:0 0 22px rgba(0,210,235,.35);font-size:26px}@media(min-width:1024px){#rh-bottom-nav{top:0!important;bottom:auto!important;left:0!important;transform:none!important;width:100%!important;max-width:none!important;height:76px!important;padding:8px clamp(24px,4vw,64px)!important;grid-template-columns:repeat(5,minmax(110px,150px))!important;justify-content:end!important;border:0!important;border-bottom:1px solid rgba(212,175,55,.28)!important;border-radius:0!important;background:rgba(5,10,19,.97)!important;box-shadow:0 10px 35px rgba(0,0,0,.38)!important}#rh-bottom-nav:before{content:\"RARE HUNTER TCG\";position:absolute;left:clamp(24px,4vw,64px);top:50%;transform:translateY(-50%);font:800 19px Georgia,serif;letter-spacing:.09em;color:#f2cf68}#rh-bottom-nav a{height:52px;flex-direction:row;gap:9px;font-size:12px;padding:0 14px;border-radius:12px}#rh-bottom-nav a .rh-nav-icon{font-size:19px}#rh-bottom-nav a.rh-nav-play{height:48px;margin:0;color:#07111b;background:linear-gradient(120deg,#f4d36d,#c79a27);border-radius:12px}#rh-bottom-nav a.rh-nav-play .rh-nav-icon{width:auto;height:auto;background:none;border:0;box-shadow:none;font-size:19px}body.rh-has-bottom-nav{padding-top:88px!important;padding-bottom:0!important}#rh-quick-menu{top:84px!important;bottom:auto!important;right:28px!important}}@media(min-width:700px) and (max-width:1023px){#rh-bottom-nav{bottom:14px!important;border:1px solid rgba(71,85,105,.5)!important;border-radius:22px!important}body.rh-has-bottom-nav{padding-bottom:110px!important}}@media(max-width:699px){body.rh-has-bottom-nav{padding-bottom:calc(116px + env(safe-area-inset-bottom))!important}#rh-bottom-nav{width:calc(100% - 20px)!important;height:67px!important;padding-left:8px!important;padding-right:8px!important;border-radius:20px 20px 0 0!important}#rh-bottom-nav a{height:50px;font-size:9px}#rh-bottom-nav a .rh-nav-icon{font-size:19px}#rh-bottom-nav a.rh-nav-play{height:62px;margin-top:-23px}#rh-bottom-nav a.rh-nav-play .rh-nav-icon{width:54px;height:54px;font-size:24px}}';
    style.textContent += 'body.rh-player-access .rh-coming-soon-link:after{content:"EM BREVE";display:inline-block;margin-left:auto;margin-inline-start:auto;font-size:9px;font-weight:800;letter-spacing:.04em;color:#f5d061;border:1px solid rgba(245,208,97,.32);border-radius:999px;padding:3px 6px;white-space:nowrap}#rh-coming-soon-screen{position:relative;inset:auto;z-index:1;display:flex;justify-content:center;align-items:center;width:100%;min-height:min(62vh,560px);padding:24px 16px;margin:0 auto;background:transparent;pointer-events:auto;box-sizing:border-box}#rh-coming-soon-screen .rh-coming-soon-card{width:min(560px,100%);padding:28px 24px;text-align:center;border:1px solid rgba(212,175,55,.32);border-radius:22px;background:linear-gradient(155deg,#101827,#080d17);box-shadow:0 18px 50px #0007}#rh-coming-soon-screen .rh-coming-soon-icon{display:grid;place-items:center;width:76px;height:76px;margin:0 auto 20px;border:1px solid rgba(34,211,238,.35);border-radius:50%;background:rgba(34,211,238,.09);font-size:28px;color:#f5d061}#rh-coming-soon-screen .rh-coming-soon-kicker{margin-top:0;color:#67e8f9;font-size:11px;font-weight:900;letter-spacing:.24em}#rh-coming-soon-screen h1{margin:14px 0;color:#f5d061;font:800 clamp(24px,5vw,34px) Georgia,serif;letter-spacing:.06em}#rh-coming-soon-screen p{max-width:440px;margin:0 auto;color:#b7c1d1;font-size:clamp(14px,2.5vw,17px);line-height:1.65}#rh-coming-soon-screen a{display:inline-block;margin-top:24px;padding:12px 20px;border:1px solid rgba(148,163,184,.4);border-radius:13px;background:#111a2b;color:#e2e8f0;font-size:14px;font-weight:800;text-decoration:none}body.rh-coming-soon-page .rh-coming-soon-host> :not(#rh-global-player-bar):not(#rh-coming-soon-screen){display:none!important}body.rh-coming-soon-page #rh-global-player-bar{display:flex!important}body.rh-coming-soon-page #rh-bottom-nav{display:flex!important}#rh-coming-soon-screen .rh-coming-soon-icon{font-size:36px;color:#f5d061}#rh-coming-soon-screen .rh-coming-soon-kicker{margin-top:10px;color:#d4af37;font-size:10px;font-weight:800;letter-spacing:.2em}#rh-coming-soon-screen h1{margin:12px 0;color:#f5d061;font:800 30px Georgia,serif;letter-spacing:.1em}#rh-coming-soon-screen p{color:#aab5c7;font-size:14px;line-height:1.6}#rh-coming-soon-screen a{display:inline-block;margin-top:18px;padding:11px 18px;border-radius:12px;background:linear-gradient(135deg,#d4af37,#aa8822);color:#080d17;font-size:12px;font-weight:900;text-decoration:none}#rh-coming-soon-toast{position:fixed;left:50%;bottom:100px;transform:translateX(-50%);z-index:100002;width:max-content;max-width:calc(100vw - 32px);padding:12px 16px;border:1px solid rgba(245,208,97,.4);border-radius:12px;background:#111827;color:#f5d061;text-align:center;font-size:12px;font-weight:800;box-shadow:0 12px 30px #0009}';
    style.textContent += '@media(max-width:699px){#rh-bottom-nav{display:grid!important;grid-template-columns:repeat(5,minmax(0,1fr))!important;column-gap:2px!important;row-gap:0!important;width:calc(100% - 24px)!important;max-width:680px!important;height:76px!important;padding:8px 6px calc(8px + env(safe-area-inset-bottom))!important;box-sizing:border-box!important;align-items:center!important;justify-items:stretch!important}#rh-bottom-nav>a{display:flex!important;flex:initial!important;min-width:0!important;width:100%!important;height:56px!important;margin:0!important;padding:4px 1px!important;box-sizing:border-box!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:5px!important;white-space:nowrap!important;overflow:hidden!important;text-align:center!important;font-size:clamp(8px,2.35vw,10px)!important;line-height:1!important;letter-spacing:0!important}#rh-bottom-nav>a>span:last-child{display:block!important;max-width:100%!important;overflow:hidden!important;text-overflow:clip!important;white-space:nowrap!important;font-size:inherit!important;line-height:1!important}#rh-bottom-nav>a .rh-nav-icon{display:block!important;flex:0 0 auto!important;font-size:20px!important;line-height:1!important}#rh-bottom-nav>a.rh-nav-play{height:56px!important;margin:0!important}#rh-bottom-nav>a.rh-nav-play .rh-nav-icon{width:42px!important;height:42px!important;border-width:3px!important;font-size:20px!important}}';
    document.head.appendChild(style);
    const nav = document.createElement('nav');
    nav.id = 'rh-bottom-nav';
    nav.setAttribute('aria-label','Navegação principal');
    const items=[{file:'home.html',label:'Home',icon:'⌂'},{file:'decks.html',label:'Deck',icon:'▤'},{file:'ranqueada.html',label:'Jogar',icon:'⚔',play:true},{file:'loja.html',label:'Loja',icon:'♜'},{file:'#menu',label:'Menu',icon:'☰',menu:true}];
    nav.innerHTML=items.map(item=>'<a href="'+item.file+'" class="'+(item.file===currentFile?'active ':'')+(item.play?'rh-nav-play ':'')+(item.menu?'rh-nav-menu':'')+'" '+(item.file===currentFile?'aria-current="page"':'')+'><span class="rh-nav-icon" aria-hidden="true">'+item.icon+'</span><span>'+item.label+'</span></a>').join('');
    const menuLink=nav.querySelector('.rh-nav-menu');
    menuLink.addEventListener('click',event=>{
      event.preventDefault();
      const existing=document.getElementById('rh-quick-menu');
      if(existing){existing.remove();return;}
      const panel=document.createElement('div');
      panel.id='rh-quick-menu';
      panel.innerHTML='<div class="rh-qm-head"><strong>RARE HUNTER TCG</strong><button type="button" aria-label="Fechar">×</button></div><div class="rh-qm-section">JOGAR</div><a href="ranqueada.html">✦ <span>Ranqueada</span></a><a href="freeduel.html">◇ <span>Free Duel</span></a><a href="historia.html">❖ <span>Modo História</span></a><a href="torneios.html">✧ <span>Torneios</span></a><div class="rh-qm-section">CARTAS & COLEÇÃO</div><a href="decks.html">▣ <span>Meus Decks</span></a><a href="catalogo.html">◈ <span>Catálogo de Cartas</span></a><a href="livraria.html">▤ <span>Livraria</span></a><a href="banlist.html">⊖ <span>Banlist</span></a><a href="loja.html">◉ <span>Loja</span></a><div class="rh-qm-section">COMUNIDADE</div><a href="clan.html">♧ <span>Clãs</span></a><a href="rankings.html">≋ <span>Rankings</span></a><a href="recrutamento.html">◇ <span>Recrutamento</span></a><a href="news.html">≡ <span>Notícias</span></a><div class="rh-qm-section">MINHA CONTA</div><a href="perfil.html">◉ <span>Meu Perfil</span></a><a href="configuracoes.html">⚒ <span>Configurações</span></a>';
      const st=document.createElement('style');st.textContent='#rh-quick-menu{position:fixed;right:12px;bottom:88px;z-index:10001;width:min(320px,calc(100vw - 24px));max-height:min(72vh,620px);overflow-y:auto;padding:12px;border:1px solid rgba(212,175,55,.35);border-radius:18px;background:rgba(8,12,22,.98);box-shadow:0 18px 50px rgba(0,0,0,.65);backdrop-filter:blur(18px);color:#e5e7eb}#rh-quick-menu .rh-qm-section{padding:10px 8px 4px;color:#d4af37;font-size:10px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;border-top:1px solid rgba(212,175,55,.14);margin-top:5px}#rh-quick-menu .rh-qm-head{display:flex;justify-content:space-between;align-items:center;padding:4px 6px 10px;color:#f5d061;letter-spacing:.12em;font-size:11px}#rh-quick-menu .rh-qm-head button{font-size:24px;color:#94a3b8;padding:0 8px}#rh-quick-menu>a{display:flex;align-items:center;gap:12px;padding:11px 10px;border-radius:10px;color:#e2e8f0;text-decoration:none;font-size:14px}#rh-quick-menu>a:hover{background:rgba(212,175,55,.1);color:#f5d061}';
      document.head.appendChild(st);document.body.appendChild(panel);
      panel.querySelector('button').addEventListener('click',()=>{panel.remove();st.remove();});
      panel.addEventListener('click',e=>{if(e.target.closest('a')){panel.remove();st.remove();}});
    });
    document.body.appendChild(nav);
    document.body.classList.add('rh-has-bottom-nav');
  }
  const PLAYER_ALLOWED_FILES = new Set(['freeduel.html','duelo.html','decks.html','catalogo.html','banlist.html','perfil.html']);
  function showComingSoonNotice() {
    let notice = document.getElementById('rh-coming-soon-toast');
    if (!notice) {
      notice = document.createElement('div');
      notice.id = 'rh-coming-soon-toast';
      notice.textContent = 'EM BREVE — Esta função será liberada em uma próxima atualização.';
      document.body.appendChild(notice);
      setTimeout(() => notice && notice.remove(), 2600);
    }
  }
  function applyPlayerAccessPolicy(enabled) {
    document.body.classList.toggle('rh-player-access', enabled);
    document.querySelectorAll('a[href]').forEach(link => {
      const raw = link.getAttribute('href') || '';
      if (!raw || raw.startsWith('#') || /^(https?:|mailto:|tel:|javascript:)/i.test(raw)) return;
      const file = raw.split('?')[0].split('/').pop().toLowerCase();
      const permitted = PLAYER_ALLOWED_FILES.has(file);
      link.classList.toggle('rh-coming-soon-link', enabled && !permitted && file !== 'home.html');
      if (enabled && !permitted && file !== 'home.html') link.dataset.rhComingSoon = '1';
      else delete link.dataset.rhComingSoon;
    });
    const nav = document.getElementById('rh-bottom-nav');
    if (nav && enabled) {
      const entries = [{file:'freeduel.html',label:'Free Duel',icon:'⚔'},{file:'decks.html',label:'Decks',icon:'▤'},{file:'catalogo.html',label:'Catálogo',icon:'◈'},{file:'banlist.html',label:'Banlist',icon:'⊖'},{file:'#menu',label:'Menu',icon:'☰',menu:true}];
      const current = (location.pathname.split('/').pop() || '').toLowerCase();
      nav.innerHTML = entries.map(item => '<a href="'+item.file+'" class="'+(item.file===current?'active ':'')+(item.menu?'rh-nav-menu':'')+'" '+(item.file===current?'aria-current="page"':'')+'><span class="rh-nav-icon" aria-hidden="true">'+item.icon+'</span><span>'+item.label+'</span></a>').join('');
      nav.querySelector('.rh-nav-menu').addEventListener('click', event => {
        event.preventDefault();
        const existing = document.getElementById('rh-quick-menu');
        if (existing) { existing.remove(); return; }
        const panel = document.createElement('div');
        panel.id = 'rh-quick-menu';
        panel.innerHTML = '<div class="rh-qm-head"><strong>RARE HUNTER TCG</strong><button type="button" aria-label="Fechar">×</button></div><div class="rh-qm-section">LIBERADO</div><a href="freeduel.html">⚔ <span>Free Duel</span></a><a href="decks.html">▣ <span>Meus Decks</span></a><a href="catalogo.html">◈ <span>Catálogo</span></a><a href="banlist.html">⊖ <span>Banlist</span></a><a href="perfil.html">◉ <span>Meu Perfil</span></a><div class="rh-qm-section">EM BREVE</div><a href="ranqueada.html">✦ <span>Ranqueada</span></a><a href="historia.html">❖ <span>Modo História</span></a><a href="torneios.html">✧ <span>Torneios</span></a><a href="livraria.html">▤ <span>Livraria</span></a><a href="loja.html">◉ <span>Loja</span></a><a href="clan.html">♧ <span>Clãs</span></a><a href="rankings.html">≋ <span>Rankings</span></a><a href="recrutamento.html">◇ <span>Recrutamento</span></a><a href="news.html">≡ <span>Notícias</span></a><a href="doacoes.html">◆ <span>Doações</span></a><a href="configuracoes.html">⚒ <span>Configurações</span></a>';
        const st = document.createElement('style');
        st.textContent = '#rh-quick-menu{position:fixed;right:12px;bottom:88px;z-index:10001;width:min(320px,calc(100vw - 24px));max-height:min(72vh,620px);overflow-y:auto;padding:12px;border:1px solid rgba(212,175,55,.35);border-radius:18px;background:rgba(8,12,22,.98);box-shadow:0 18px 50px rgba(0,0,0,.65);backdrop-filter:blur(18px);color:#e5e7eb}#rh-quick-menu .rh-qm-section{padding:10px 8px 4px;color:#d4af37;font-size:10px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;border-top:1px solid rgba(212,175,55,.14);margin-top:5px}#rh-quick-menu .rh-qm-head{display:flex;justify-content:space-between;align-items:center;padding:4px 6px 10px;color:#f5d061;letter-spacing:.12em;font-size:11px}#rh-quick-menu .rh-qm-head button{font-size:24px;color:#94a3b8;padding:0 8px}#rh-quick-menu>a{display:flex;align-items:center;gap:12px;padding:11px 10px;border-radius:10px;color:#e2e8f0;text-decoration:none;font-size:14px}#rh-quick-menu>a:hover{background:rgba(212,175,55,.1);color:#f5d061}#rh-quick-menu .rh-coming-soon-link:after{content:"EM BREVE";margin-left:auto;font-size:9px;color:#f5d061;border:1px solid rgba(245,208,97,.3);border-radius:999px;padding:3px 6px}';
        document.head.appendChild(st);
        panel.querySelectorAll('a[href]').forEach(a => { const file=(a.getAttribute('href')||'').split('/').pop().toLowerCase(); if(!PLAYER_ALLOWED_FILES.has(file)) a.classList.add('rh-coming-soon-link'); });
        document.body.appendChild(panel);
        panel.querySelector('button').addEventListener('click',()=>{panel.remove();st.remove();});
        panel.addEventListener('click',e=>{const a=e.target.closest('a');if(a){const file=(a.getAttribute('href')||'').split('/').pop().toLowerCase();if(!PLAYER_ALLOWED_FILES.has(file)){e.preventDefault();showComingSoonNotice();}else{panel.remove();st.remove();}}});
      });
    }
    if (enabled) {
      if (!window.__rhComingSoonHandler) {
        window.__rhComingSoonHandler = true;
        document.addEventListener('click', event => {
          const link = event.target.closest && event.target.closest('a[href]');
          if (!link) return;
          const raw = link.getAttribute('href') || '';
          if (!raw || raw.startsWith('#') || /^(https?:|mailto:|tel:|javascript:)/i.test(raw)) return;
          const file = raw.split('?')[0].split('/').pop().toLowerCase();
          if (!PLAYER_ALLOWED_FILES.has(file) && file !== 'home.html') {
            event.preventDefault(); event.stopImmediatePropagation(); showComingSoonNotice();
          }
        }, true);
      }
      const current = (location.pathname.split('/').pop() || '').toLowerCase();
      if (current === 'home.html') { location.replace('freeduel.html'); return; }
      if (!PLAYER_ALLOWED_FILES.has(current)) {
        document.body.classList.add('rh-coming-soon-page');
        const host = document.querySelector('body > div.flex-1.flex.flex-col.min-w-0, body > div.flex-1.flex.flex-col.lg\\:flex-row.min-w-0, body > div.flex-1.flex.flex-col');
        const notice = document.createElement('section');
        notice.id = 'rh-coming-soon-screen';
        notice.setAttribute('aria-label', 'Função em breve');
        notice.innerHTML = '<div class="rh-coming-soon-card"><div class="rh-coming-soon-icon">⚒</div><div class="rh-coming-soon-kicker">RARE HUNTER TCG</div><h1>EM BREVE</h1><p>Esta função está em desenvolvimento e será liberada em uma próxima atualização.</p><a href="freeduel.html">← Voltar ao Free Duel</a></div>';
        if (host) {
          host.classList.add('rh-coming-soon-host');
          host.insertBefore(notice, host.children[1] || null);
        } else {
          document.body.insertBefore(notice, document.getElementById('rh-bottom-nav') || null);
        }
      }
    }
  }
  async function init() {
    if (document.getElementById('rh-global-player-bar')) return;
    // Mostra a estrutura da barra imediatamente enquanto a sessão é validada.
    const cachedSession = read(SESSION_KEY) || {};
    const cachedUser = cachedSession.user || cachedSession;
    const cachedName = cachedUser.displayName || cachedUser.username || 'Carregando...';
    const instantBar = document.createElement('header');
    instantBar.id = 'rh-global-player-bar-loading';
    instantBar.innerHTML = '<div class="rh-gpb-account"><span class="rh-gpb-profile"><img class="rh-gpb-avatar" src="' + (cachedUser.avatarUrl || DEFAULT_AVATAR) + '" alt="Avatar"><span class="rh-gpb-identity"><strong>' + cachedName + '</strong><small>Conectando...</small></span></span></div><div class="rh-gpb-stats"><span>◈</span><span>★</span></div>';
    instantBar.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:9998;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 12px;background:#05080f;border-bottom:1px solid rgba(212,175,55,.22);color:#e5e7eb;min-height:62px;box-sizing:border-box';
    const instantHost = document.querySelector('body > div.flex-1.flex.flex-col.min-w-0, body > div.flex-1.flex.flex-col.lg\\:flex-row.min-w-0, body > div.flex-1.flex.flex-col');
    if (instantHost) instantHost.insertBefore(instantBar, instantHost.firstChild); else document.body.insertBefore(instantBar, document.body.firstChild);
    let user;
    try { user = await requireSupabaseSession(); }
    catch (error) {
      console.error('[Rare Hunter] Não foi possível validar a sessão:', error);
      location.replace('../index.html');
      return;
    }
    if (!user) return;
    window.RH_CURRENT_USER = user;
    if (typeof window.RHProfileReady === 'function') window.RHProfileReady(user);
    const profile = read(PROFILE_KEY_PREFIX + user.id) || {};
    const username = user.id === '0391f922-8bfb-4998-8816-4f66bc99f2a4' ? 'John' : String(user.username || '');
    if (!username) { location.replace('../index.html'); return; }
    const displayName = user.id === '0391f922-8bfb-4998-8816-4f66bc99f2a4' ? 'John' : (user.displayName || profile.displayName || username);
    const score = Number(profile.totalScore ?? user.score ?? 0);
    const stars = Number(user.starChips ?? 0);
    const level = Number(profile.level ?? user.level ?? 1);
    const bar = document.createElement('header');
    bar.id = 'rh-global-player-bar';
    bar.innerHTML = '<div class="rh-gpb-account"><a class="rh-gpb-profile" href="perfil.html" title="Abrir perfil"><img class="rh-gpb-avatar" src="' + (profile.avatarUrl || user.avatarUrl || DEFAULT_AVATAR) + '" alt="Avatar"><span class="rh-gpb-identity"><strong>' + displayName + '</strong><small><span class="rh-gpb-role">' + (user.role || 'Duelista') + '</span></small></span></a>' + (user.id === '0391f922-8bfb-4998-8816-4f66bc99f2a4' ? '<div class="rh-mode-switch" role="group" aria-label="Modo de visualização"><button type="button" id="rh-mode-player">Player</button><button type="button" id="rh-mode-admin">Admin</button></div>' : '') + '</div><div class="rh-gpb-stats"><span title="Nível"><i class="fa-solid fa-shield-halved"></i> ' + level + '</span><span title="Score"><i class="fa-solid fa-crown"></i> ' + score.toLocaleString('pt-BR') + '</span><span title="Star Chips"><i class="fa-solid fa-star"></i> ' + stars.toLocaleString('pt-BR') + '</span></div>';
    const style = document.createElement('style');
    style.id = 'rh-global-player-style';
    style.textContent = 'h1{font-size:clamp(1.15rem,2vw,1.55rem)!important;line-height:1.2!important;letter-spacing:.015em}h2{font-size:clamp(1.02rem,1.7vw,1.3rem)!important;line-height:1.25!important}h3{font-size:clamp(.92rem,1.4vw,1.12rem)!important;line-height:1.3!important}#rh-global-player-bar{position:sticky;top:0;z-index:35;display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;padding:10px clamp(12px,2vw,24px);background:rgba(5,8,15,.96);border-bottom:1px solid rgba(212,175,55,.22);backdrop-filter:blur(14px);color:#e5e7eb;box-sizing:border-box}#rh-global-player-bar .rh-gpb-profile{display:flex;align-items:center;gap:11px;min-width:0;text-decoration:none;color:inherit}#rh-global-player-bar .rh-gpb-avatar{width:54px;height:54px;flex:0 0 54px;border-radius:15px;object-fit:cover;border:1px solid rgba(212,175,55,.45);background:#111827}#rh-global-player-bar .rh-gpb-identity{display:flex;flex-direction:column;min-width:0;gap:3px}#rh-global-player-bar .rh-gpb-identity strong{font-size:clamp(14px,1.5vw,21px);font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#rh-global-player-bar .rh-gpb-identity small{display:flex;flex-direction:column;gap:2px;color:#94a3b8;font-size:12px}#rh-global-player-bar .rh-gpb-role{color:#e8c75b}#rh-global-player-bar .rh-gpb-stats{display:flex;align-items:center;gap:8px;flex:0 0 auto}#rh-global-player-bar .rh-gpb-stats span{display:flex;align-items:center;gap:7px;padding:9px 13px;border:1px solid #263244;border-radius:999px;background:#0c1320;font-size:clamp(12px,1.4vw,18px);font-weight:800;white-space:nowrap}#rh-global-player-bar .rh-gpb-stats span:nth-child(1) i,#rh-global-player-bar .rh-gpb-stats span:nth-child(2) i{color:#f5d061}#rh-global-player-bar .rh-gpb-stats span:nth-child(3) i{color:#fbbf24}@media(max-width:640px){#rh-global-player-bar{gap:6px;padding:8px 10px}#rh-global-player-bar .rh-gpb-avatar{width:42px;height:42px;flex-basis:42px;border-radius:12px}#rh-global-player-bar .rh-gpb-identity strong{font-size:13px}#rh-global-player-bar .rh-gpb-identity small{font-size:9px}#rh-global-player-bar .rh-gpb-stats{gap:4px}#rh-global-player-bar .rh-gpb-stats span{padding:7px 8px;font-size:11px;gap:4px}}';

    style.textContent += '#rh-global-player-bar{position:fixed!important;top:0!important;left:0!important;right:0!important;width:100%!important;z-index:9998!important;box-shadow:0 8px 24px rgba(0,0,0,.32)}body{padding-top:76px!important}@media(min-width:1024px){#rh-global-player-bar{top:76px!important}body{padding-top:152px!important}}@media(max-width:640px){#rh-global-player-bar{min-height:62px!important}body{padding-top:62px!important}}';
    style.textContent += '#sidebar{z-index:100!important}#sidebar-overlay{z-index:95!important}header button[onclick="toggleSidebar()"]{display:none!important}';
    style.textContent += '#rh-bottom-nav{position:fixed;left:50%;bottom:0;transform:translateX(-50%);z-index:90;width:min(100%,760px);height:76px;padding:7px 12px calc(7px + env(safe-area-inset-bottom));display:grid;grid-template-columns:repeat(5,minmax(0,1fr));align-items:center;gap:5px;background:rgba(5,12,23,.94);border:1px solid rgba(71,85,105,.45);border-bottom:0;border-radius:22px 22px 0 0;box-shadow:0 -12px 35px rgba(0,0,0,.42);backdrop-filter:blur(18px);box-sizing:content-box}#rh-bottom-nav a{height:55px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;color:#94a3b8;text-decoration:none;font:600 10px Inter,Arial,sans-serif;letter-spacing:.02em;border-radius:14px;transition:color .18s,background .18s}#rh-bottom-nav a .rh-nav-icon{font-size:21px;line-height:1}#rh-bottom-nav a.active{color:#25d9ed;background:rgba(6,182,212,.08)}#rh-bottom-nav a.rh-nav-play{height:66px;margin-top:-25px;color:#07111b}#rh-bottom-nav a.rh-nav-play .rh-nav-icon{width:58px;height:58px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(145deg,#26e3ef,#00a9cf);border:5px solid rgba(5,12,23,.95);box-shadow:0 0 22px rgba(0,210,235,.35);font-size:26px}#rh-bottom-nav a.rh-nav-play span:last-child{color:#25d9ed;margin-top:-1px}@media(min-width:700px){#rh-bottom-nav{bottom:14px;border:1px solid rgba(71,85,105,.5);border-radius:22px;padding-bottom:7px}body{padding-bottom:110px!important}}@media(max-width:699px){body{padding-bottom:calc(116px + env(safe-area-inset-bottom))!important} .sidebar-scroll{padding-bottom:calc(116px + env(safe-area-inset-bottom))!important}#rh-bottom-nav{width:calc(100% - 20px);height:67px;padding-left:8px;padding-right:8px;border-radius:20px 20px 0 0}#rh-bottom-nav a{height:50px;font-size:9px}#rh-bottom-nav a .rh-nav-icon{font-size:19px}#rh-bottom-nav a.rh-nav-play{height:62px;margin-top:-23px}#rh-bottom-nav a.rh-nav-play .rh-nav-icon{width:54px;height:54px;font-size:24px}}';
    style.textContent += '#rh-global-player-bar{flex-wrap:nowrap}#rh-global-player-bar .rh-gpb-account{display:flex;align-items:center;gap:9px;min-width:0;flex:0 1 auto}#rh-global-player-bar .rh-mode-switch{display:flex;flex:0 0 auto;align-items:center;padding:3px;border:1px solid rgba(148,163,184,.28);border-radius:999px;background:#0c1320;gap:2px}#rh-global-player-bar .rh-mode-switch button{padding:7px 9px;border-radius:999px;color:#94a3b8;font-size:10px;font-weight:800;line-height:1;white-space:nowrap}#rh-global-player-bar .rh-mode-switch button.active{background:rgba(34,211,238,.16);color:#67e8f9;box-shadow:inset 0 0 0 1px rgba(34,211,238,.3)}#rh-global-player-bar .rh-mode-switch button:last-child.active{background:rgba(212,175,55,.16);color:#f5d061;box-shadow:inset 0 0 0 1px rgba(212,175,55,.35)}body.rh-player-preview .admin-only,body.rh-player-preview [data-admin-only="true"],body.rh-player-preview #sidebar-admin-link{display:none!important}@media(max-width:420px){#rh-global-player-bar{gap:5px}#rh-global-player-bar .rh-gpb-account{gap:5px}#rh-global-player-bar .rh-mode-switch button{padding:7px 7px;font-size:9px}#rh-global-player-bar .rh-gpb-stats{gap:3px}#rh-global-player-bar .rh-gpb-stats span{padding:6px 6px;font-size:10px}}';
    style.textContent += '@media(min-width:1024px){#rh-bottom-nav{display:none!important}body.rh-has-bottom-nav{padding-top:76px!important;padding-bottom:0!important}#rh-global-player-bar{top:0!important}body{padding-top:76px!important;padding-bottom:0!important}}';
    document.head.appendChild(style);
    const host = document.querySelector('body > div.flex-1.flex.flex-col.min-w-0, body > div.flex-1.flex.flex-col.lg\\:flex-row.min-w-0, body > div.flex-1.flex.flex-col');
    if (instantBar.isConnected) instantBar.replaceWith(bar);
    else if (host) host.insertBefore(bar, host.firstChild);
    else document.body.insertBefore(bar, document.body.firstChild);
    const isPrimaryAdmin = user.id === '0391f922-8bfb-4998-8816-4f66bc99f2a4';
    if (isPrimaryAdmin) {
      const previewKey = 'rh_admin_player_preview_v1';
      const playerButton = bar.querySelector('#rh-mode-player');
      const adminButton = bar.querySelector('#rh-mode-admin');
      const applyView = () => {
        const playerPreview = sessionStorage.getItem(previewKey) === '1';
        document.body.classList.toggle('rh-player-preview', playerPreview);
        applyPlayerAccessPolicy(playerPreview);
        playerButton.classList.toggle('active', playerPreview);
        adminButton.classList.toggle('active', !playerPreview);
        playerButton.setAttribute('aria-pressed', playerPreview ? 'true' : 'false');
        adminButton.setAttribute('aria-pressed', playerPreview ? 'false' : 'true');
      };
      applyView();
      playerButton.addEventListener('click', () => {
        if (sessionStorage.getItem(previewKey) !== '1') { sessionStorage.setItem(previewKey, '1'); location.reload(); }
      });
      adminButton.addEventListener('click', () => {
        if (sessionStorage.getItem(previewKey) === '1') { sessionStorage.setItem(previewKey, '0'); location.reload(); }
      });
    }
        if (user.id !== '0391f922-8bfb-4998-8816-4f66bc99f2a4') applyPlayerAccessPolicy(true);
    const avatar = bar.querySelector('img');
    avatar.addEventListener('error', () => { avatar.src = DEFAULT_AVATAR; }, { once: true });
    window.addEventListener('storage', () => location.reload());
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { initBottomNavigation(); init(); }); else { initBottomNavigation(); init(); }
})();
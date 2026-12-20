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
    if (!window.RH_SUPABASE) await loadScript('../basededados/supabase-client.js?v=player-mode-20261220');
    const { data, error } = await window.RH_SUPABASE.auth.getSession();
    if (error || !data.session?.user) {
      sessionStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(SESSION_KEY);
      location.replace('../index.html');
      return null;
    }
    const currentFile = (location.pathname.split('/').pop() || '').toLowerCase();
    const authUser = data.session.user;
    const isPrimaryAdmin = false; // A conta usa o fluxo comum de jogador dentro do jogo.
    if (currentFile !== 'escolher-deck.html' && !isPrimaryAdmin && !authUser.user_metadata?.starter_deck) {
      if (currentFile === 'freeduel.html' || currentFile === 'duelo.html') {
        sessionStorage.setItem('rh_after_starter_deck', currentFile);
      }
      location.replace('../navegacao/escolher-deck.html');
      return null;
    }
    return await window.RHAuth.syncLegacySession(authUser, { forceRefresh: true });
  }
  function ensureGameFavicon() {
    const href = '/imagens/logo/rhtfmlogo.png?v=rare-hunter-favicon-20261220';
    let icon = document.querySelector('link[rel~="icon"]');
    if (!icon) { icon = document.createElement('link'); icon.rel = 'icon'; document.head.appendChild(icon); }
    icon.type = 'image/png';
    icon.href = href;
    let touch = document.querySelector('link[rel="apple-touch-icon"]');
    if (!touch) { touch = document.createElement('link'); touch.rel = 'apple-touch-icon'; document.head.appendChild(touch); }
    touch.href = href;
  }
  function initNavigationPrefetch() {
    if (window.__rhNavigationPrefetchReady) return;
    window.__rhNavigationPrefetchReady = true;
    const prefetched = new Set();
    const warmPage = (event) => {
      const link = event.target && event.target.closest ? event.target.closest('a[href]') : null;
      if (!link || link.target === '_blank' || link.hasAttribute('download')) return;
      const raw = link.getAttribute('href') || '';
      if (!raw || raw.startsWith('#') || /^(https?:|mailto:|tel:|javascript:)/i.test(raw)) return;
      const url = new URL(raw, location.href);
      if (url.origin !== location.origin || !/\\.html?(?:$|[?#])/i.test(url.pathname)) return;
      if (url.pathname.endsWith('/duelo.html')) return;
      const key = url.href;
      if (prefetched.has(key)) return;
      prefetched.add(key);
      const hint = document.createElement('link');
      hint.rel = 'prefetch';
      hint.href = key;
      hint.as = 'document';
      document.head.appendChild(hint);
    };
    document.addEventListener('pointerover', warmPage, { passive: true });
    document.addEventListener('focusin', warmPage);
  }
  function initBottomNavigation() {
    ensureGameFavicon();
    initNavigationPrefetch();
    const currentFile = (location.pathname.split('/').pop() || 'home.html').toLowerCase();
    const skipBottomNavigation = false; // A barra inferior permanece em todas as páginas, inclusive no duelo.
    const style = document.createElement('style');
    style.id = 'rh-bottom-nav-critical-style';

    // Barras globais permanecem acima de menus/popovers, inclusive quando o menu rápido está aberto.
    style.textContent += '#rh-global-player-bar{position:fixed!important;top:0!important;left:0!important;right:0!important;z-index:10030!important;visibility:visible!important;opacity:1!important}#rh-bottom-nav{position:fixed!important;bottom:0!important;left:50%!important;transform:translateX(-50%)!important;z-index:10020!important;visibility:visible!important;opacity:1!important;display:grid!important}#rh-quick-menu{z-index:10010!important;bottom:calc(78px + env(safe-area-inset-bottom))!important;max-height:calc(100dvh - 160px - env(safe-area-inset-bottom))!important}#rh-quick-menu~#rh-bottom-nav{z-index:10020!important}@media(min-width:1024px){#rh-global-player-bar{top:0!important;z-index:10030!important}#rh-bottom-nav{top:0!important;bottom:auto!important;z-index:10020!important}}';

    style.textContent = '#rh-bottom-nav{position:fixed!important;left:50%!important;bottom:0!important;transform:translateX(-50%)!important;z-index:9999!important;width:min(100%,760px)!important;height:76px!important;padding:7px 12px calc(7px + env(safe-area-inset-bottom))!important;display:grid!important;grid-template-columns:repeat(5,minmax(0,1fr))!important;align-items:center!important;gap:0!important;background:rgba(5,12,23,.97)!important;border:1px solid rgba(71,85,105,.55)!important;border-bottom:0!important;border-radius:22px 22px 0 0!important;box-shadow:0 -12px 35px rgba(0,0,0,.42)!important;backdrop-filter:blur(18px)!important;box-sizing:border-box!important}#rh-bottom-nav a{height:55px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;color:#94a3b8;text-decoration:none;font:600 10px Inter,Arial,sans-serif}#rh-bottom-nav a .rh-nav-icon{width:24px;height:24px;display:grid;place-items:center;font-size:20px;line-height:1}#rh-bottom-nav a .rh-nav-icon i{font-size:20px;line-height:1}#rh-bottom-nav a.active{color:#25d9ed;background:rgba(6,182,212,.08);border-radius:14px}#rh-bottom-nav a.rh-nav-play{height:55px;margin-top:0;color:#94a3b8;background:transparent;border-radius:0}#rh-bottom-nav a.rh-nav-play .rh-nav-icon{width:24px;height:24px;border-radius:0;display:grid;place-items:center;background:none;border:0;box-shadow:none;font-size:20px;color:#e2e8f0!important}@media(min-width:1024px){#rh-bottom-nav{top:0!important;bottom:auto!important;left:0!important;transform:none!important;width:100%!important;max-width:none!important;height:76px!important;padding:8px clamp(24px,4vw,64px)!important;grid-template-columns:repeat(5,minmax(110px,150px))!important;justify-content:end!important;border:0!important;border-bottom:1px solid rgba(212,175,55,.28)!important;border-radius:0!important;background:rgba(5,10,19,.97)!important;box-shadow:0 10px 35px rgba(0,0,0,.38)!important}#rh-bottom-nav:before{content:\"RARE HUNTER TCG\";position:absolute;left:clamp(24px,4vw,64px);top:50%;transform:translateY(-50%);font:800 19px Georgia,serif;letter-spacing:.09em;color:#f2cf68}#rh-bottom-nav a{height:52px;flex-direction:row;gap:9px;font-size:12px;padding:0 14px;border-radius:12px}#rh-bottom-nav a .rh-nav-icon{width:24px;height:24px;display:grid;place-items:center;font-size:20px;line-height:1}#rh-bottom-nav a .rh-nav-icon i{font-size:20px;line-height:1}#rh-bottom-nav a.rh-nav-play{height:48px;margin:0;color:#94a3b8;background:transparent;border-radius:12px}#rh-bottom-nav a.rh-nav-play .rh-nav-icon{width:auto;height:auto;background:none;border:0;box-shadow:none;font-size:19px}body.rh-has-bottom-nav{padding-top:88px!important;padding-bottom:0!important}#rh-quick-menu{top:84px!important;bottom:auto!important;right:28px!important}}@media(min-width:700px) and (max-width:1023px){#rh-bottom-nav{bottom:14px!important;border:1px solid rgba(71,85,105,.5)!important;border-radius:22px!important}body.rh-has-bottom-nav{padding-bottom:110px!important}}@media(max-width:699px){body.rh-has-bottom-nav{padding-bottom:calc(116px + env(safe-area-inset-bottom))!important}#rh-bottom-nav{width:calc(100% - 20px)!important;height:67px!important;padding-left:8px!important;padding-right:8px!important;border-radius:20px 20px 0 0!important}#rh-bottom-nav a{height:50px;font-size:9px}#rh-bottom-nav a .rh-nav-icon{width:24px;height:24px;display:grid;place-items:center;font-size:20px;line-height:1}#rh-bottom-nav a .rh-nav-icon i{font-size:20px;line-height:1}#rh-bottom-nav a.rh-nav-play{height:50px;margin-top:0}}';
    /* Navegação responsiva: mobile usa apenas a barra inferior; desktop usa sidebar. */
    style.textContent += '@media(max-width:1023px){#rh-bottom-nav{display:grid!important;position:fixed!important;left:50%!important;right:auto!important;top:auto!important;bottom:0!important;transform:translateX(-50%)!important;z-index:99999!important}#sidebar,#rank-sidebar,#sidebar-overlay,#rank-mobile-menu,#rank-sidebar-toggle,button[onclick="toggleSidebar()"]{display:none!important}body.rank-sidebar-open #rank-sidebar,body.rank-sidebar-open #sidebar{display:none!important}}@media(min-width:1024px){#rh-bottom-nav{display:none!important}#sidebar,#rank-sidebar{display:flex!important;transform:translateX(0)!important}#sidebar-overlay,#rank-mobile-menu,#rank-sidebar-toggle{display:none!important}body{padding-bottom:0!important}}';

    /* Navegação global: cabeçalho de jogador fixo no topo e navegação fixa embaixo em todas as telas. */
    style.textContent += '#rh-global-player-bar{position:fixed!important;top:0!important;left:0!important;right:0!important;z-index:10030!important;visibility:visible!important;opacity:1!important}#rh-bottom-nav{display:grid!important;position:fixed!important;left:50%!important;right:auto!important;top:auto!important;bottom:0!important;transform:translateX(-50%)!important;z-index:10020!important;visibility:visible!important;opacity:1!important;width:min(100%,760px)!important}#rh-sidebar-reopen{display:none!important}body{padding-top:76px!important;padding-bottom:calc(90px + env(safe-area-inset-bottom))!important}@media(max-width:1023px){#rh-global-player-bar{top:0!important;min-height:62px!important}body{padding-top:62px!important;padding-bottom:calc(90px + env(safe-area-inset-bottom))!important}#rh-bottom-nav{top:auto!important;bottom:0!important;display:grid!important}#sidebar,#rank-sidebar,#sidebar-overlay,#rank-mobile-menu,#rank-sidebar-toggle,button[onclick="toggleSidebar()"]{display:none!important}}@media(min-width:1024px){#rh-global-player-bar{top:0!important}#rh-bottom-nav{top:auto!important;bottom:0!important;display:grid!important;left:50%!important;right:auto!important;width:min(100%,760px)!important;max-width:760px!important;justify-content:initial!important;border:1px solid rgba(71,85,105,.55)!important;border-bottom:0!important;border-radius:22px 22px 0 0!important}#sidebar,#rank-sidebar{display:none!important}body{padding-top:76px!important;padding-bottom:90px!important}}';
    style.textContent += 'body.rh-player-access a.rh-coming-soon-link:not(#rh-bottom-nav a):after{content:"EM BREVE";display:inline-block;margin-left:auto;margin-inline-start:auto;font-size:9px;font-weight:800;letter-spacing:.04em;color:#f5d061;border:1px solid rgba(245,208,97,.32);border-radius:999px;padding:3px 6px;white-space:nowrap}#rh-coming-soon-screen{position:relative;inset:auto;z-index:1;display:flex;justify-content:center;align-items:center;width:100%;min-height:min(62vh,560px);padding:24px 16px;margin:0 auto;background:transparent;pointer-events:auto;box-sizing:border-box}#rh-coming-soon-screen .rh-coming-soon-card{width:min(560px,100%);padding:28px 24px;text-align:center;border:1px solid rgba(212,175,55,.32);border-radius:22px;background:linear-gradient(155deg,#101827,#080d17);box-shadow:0 18px 50px #0007}#rh-coming-soon-screen .rh-coming-soon-icon{display:grid;place-items:center;width:76px;height:76px;margin:0 auto 20px;border:1px solid rgba(34,211,238,.35);border-radius:50%;background:rgba(34,211,238,.09);font-size:28px;color:#f5d061}#rh-coming-soon-screen .rh-coming-soon-kicker{margin-top:0;color:#67e8f9;font-size:11px;font-weight:900;letter-spacing:.24em}#rh-coming-soon-screen h1{margin:14px 0;color:#f5d061;font:800 clamp(24px,5vw,34px) Georgia,serif;letter-spacing:.06em}#rh-coming-soon-screen p{max-width:440px;margin:0 auto;color:#b7c1d1;font-size:clamp(14px,2.5vw,17px);line-height:1.65}#rh-coming-soon-screen a{display:inline-block;margin-top:24px;padding:12px 20px;border:1px solid rgba(148,163,184,.4);border-radius:13px;background:#111a2b;color:#e2e8f0;font-size:14px;font-weight:800;text-decoration:none}body.rh-coming-soon-page .rh-coming-soon-host> :not(#rh-global-player-bar):not(#rh-coming-soon-screen){display:none!important}body.rh-coming-soon-page #rh-global-player-bar{display:flex!important}body.rh-coming-soon-page #rh-bottom-nav{display:flex!important}#rh-coming-soon-screen .rh-coming-soon-icon{font-size:36px;color:#f5d061}#rh-coming-soon-screen .rh-coming-soon-kicker{margin-top:10px;color:#d4af37;font-size:10px;font-weight:800;letter-spacing:.2em}#rh-coming-soon-screen h1{margin:12px 0;color:#f5d061;font:800 30px Georgia,serif;letter-spacing:.1em}#rh-coming-soon-screen p{color:#aab5c7;font-size:14px;line-height:1.6}#rh-coming-soon-screen a{display:inline-block;margin-top:18px;padding:11px 18px;border-radius:12px;background:linear-gradient(135deg,#d4af37,#aa8822);color:#080d17;font-size:12px;font-weight:900;text-decoration:none}#rh-coming-soon-toast{position:fixed;left:50%;bottom:100px;transform:translateX(-50%);z-index:100002;width:max-content;max-width:calc(100vw - 32px);padding:12px 16px;border:1px solid rgba(245,208,97,.4);border-radius:12px;background:#111827;color:#f5d061;text-align:center;font-size:12px;font-weight:800;box-shadow:0 12px 30px #0009}';
    style.textContent += '#rh-global-player-bar .rh-gpb-brand{display:none!important;width:0!important;flex:0 0 0!important;padding:0!important;border:0!important}';
    /* Regra final responsiva: desktop usa sidebar; mobile/tablet usam barra inferior. */
    style.textContent += '@media(min-width:1024px){#rh-bottom-nav{display:none!important}#sidebar,#rank-sidebar{display:flex!important;transform:translateX(0)!important}#sidebar-overlay,#rank-mobile-menu,#rank-sidebar-toggle,button[onclick="toggleSidebar()"]{display:none!important}body.rh-has-bottom-nav{padding-top:0!important;padding-bottom:0!important}body{padding-bottom:0!important}#rh-quick-menu{top:84px!important;bottom:auto!important;right:28px!important}}@media(max-width:1023px){#rh-bottom-nav{display:grid!important;position:fixed!important;left:50%!important;right:auto!important;top:auto!important;bottom:0!important;transform:translateX(-50%)!important;z-index:99999!important}#sidebar,#rank-sidebar,#sidebar-overlay,#rank-mobile-menu,#rank-sidebar-toggle,button[onclick="toggleSidebar()"]{display:none!important}body.rh-has-bottom-nav{padding-bottom:calc(100px + env(safe-area-inset-bottom))!important}}';
    /* Layout definitivo das barras: topo global em todas as telas; sidebar no desktop; barra inferior no mobile. */
    style.textContent += '#rh-global-player-bar{position:fixed!important;inset:0 0 auto 0!important;z-index:100300!important;display:flex!important;visibility:visible!important;opacity:1!important}#rh-bottom-nav{z-index:100200!important;visibility:visible!important;opacity:1!important;box-sizing:border-box!important}@media(min-width:1024px){#rh-bottom-nav{display:none!important}#sidebar,#rank-sidebar{display:flex!important;position:fixed!important;top:76px!important;left:0!important;bottom:0!important;width:256px!important;height:calc(100dvh - 76px)!important;max-height:none!important;transform:translateX(0)!important;z-index:100!important;overflow:hidden!important}#sidebar-overlay,#rank-mobile-menu,#rank-sidebar-toggle,button[onclick="toggleSidebar()"]{display:none!important}body:has(#sidebar)>.flex-1{margin-left:256px!important;width:calc(100% - 256px)!important;min-width:0!important}body{padding-top:76px!important;padding-bottom:0!important}#rh-quick-menu{top:84px!important;bottom:auto!important;right:28px!important}}@media(max-width:1023px){#sidebar,#rank-sidebar,#sidebar-overlay,#rank-mobile-menu,#rank-sidebar-toggle,button[onclick="toggleSidebar()"]{display:none!important}#rh-bottom-nav{display:grid!important;position:fixed!important;left:50%!important;right:auto!important;top:auto!important;bottom:0!important;transform:translateX(-50%)!important;width:min(calc(100% - 16px),760px)!important;max-width:760px!important}body{padding-bottom:calc(100px + env(safe-area-inset-bottom))!important}#rh-quick-menu{top:auto!important;bottom:calc(84px + env(safe-area-inset-bottom))!important;right:10px!important;max-height:calc(100dvh - 170px)!important}}';
    document.head.appendChild(style);
    if (!skipBottomNavigation && !document.getElementById('rh-bottom-nav')) {
    const nav = document.createElement('nav');
    nav.id = 'rh-bottom-nav';
    nav.setAttribute('aria-label','Navegação principal');
    const items=[{file:'home.html',label:'Home',icon:'<i class="fa-solid fa-house" aria-hidden="true"></i>'},{file:'decks.html',label:'Deck',icon:'<i class="fa-solid fa-layer-group" aria-hidden="true"></i>'},{file:'freeduel.html',label:'Jogar',icon:'<i class="fa-solid fa-gamepad" aria-hidden="true"></i>',play:true},{file:'catalogo.html',label:'Catálogo',icon:'<i class="fa-solid fa-book-open" aria-hidden="true"></i>'},{file:'#menu',label:'Menu',icon:'<i class="fa-solid fa-bars" aria-hidden="true"></i>',menu:true}];
    nav.innerHTML=items.map(item=>{const active=item.file===currentFile||(currentFile==='jogar.html'&&item.file==='freeduel.html');return '<a href="'+item.file+'" class="'+(active?'active ':'')+(item.play?'rh-nav-play ':'')+(item.menu?'rh-nav-menu':'')+'" '+(active?'aria-current="page"':'')+'><span class="rh-nav-icon" aria-hidden="true">'+item.icon+'</span><span>'+item.label+'</span></a>';}).join('');
    const menuLink=nav.querySelector('.rh-nav-menu');
    menuLink.addEventListener('click',event=>{
      event.preventDefault();
      const existing=document.getElementById('rh-quick-menu');
      if(existing){existing.remove();return;}
      const panel=document.createElement('div');
      panel.id='rh-quick-menu';
      panel.innerHTML='<div class="rh-qm-head"><a href="home.html" aria-label="Início"><img src="../imagens/logo/rhtfmlogo.png" alt="Rare Hunter"></a><button type="button" aria-label="Fechar">×</button></div><div class="rh-qm-section">JOGAR</div><a href="ranqueada.html" class="rh-quick-locked"><span>Ranqueada</span></a><a href="freeduel.html"><span>Free Duel</span></a><a href="historia.html" class="rh-quick-locked"><span>Modo História</span></a><a href="torneios.html" class="rh-quick-locked"><span>Torneios</span></a><div class="rh-qm-section">CARTAS & COLEÇÃO</div><a href="decks.html"><span>Meus Decks</span></a><a href="catalogo.html"><span>Catálogo</span></a><a href="banlist.html"><span>Banlist</span></a><a href="loja.html" class="rh-quick-locked"><span>Loja</span></a><div class="rh-qm-section">COMUNIDADE</div><a href="clan.html" class="rh-quick-locked"><span>Clãs</span></a><a href="rankings.html" class="rh-quick-locked"><span>Rankings</span></a><a href="recrutamento.html" class="rh-quick-locked"><span>Recrutamento</span></a><a href="news.html" class="rh-quick-locked"><span>Notícias</span></a><div class="rh-qm-section">MINHA CONTA</div><a href="perfil.html"><span>Meu Perfil</span></a><a href="configuracoes-jogador.html"><span>Configurações</span></a><div class="rh-qm-section">SESSÃO</div><a href="#logout" id="rh-menu-logout"><span>Sair da conta</span></a>';
      const st=document.createElement('style');st.textContent='#rh-quick-menu{position:fixed;right:12px;bottom:88px;z-index:10001;width:min(320px,calc(100vw - 24px));max-height:min(72vh,620px);overflow-y:auto;padding:12px;border:1px solid rgba(212,175,55,.35);border-radius:18px;background:rgba(8,12,22,.98);box-shadow:0 18px 50px rgba(0,0,0,.65);backdrop-filter:blur(18px);color:#e5e7eb}#rh-quick-menu .rh-qm-section{padding:10px 8px 4px;color:#d4af37;font-size:10px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;border-top:1px solid rgba(212,175,55,.14);margin-top:5px}#rh-quick-menu .rh-qm-head{display:flex;justify-content:space-between;align-items:center;padding:4px 6px 10px;color:#f5d061;letter-spacing:.12em;font-size:11px}#rh-quick-menu .rh-qm-head img{display:block;width:190px;max-width:70%;height:auto;max-height:70px;object-fit:contain}#rh-quick-menu .rh-qm-head button{font-size:24px;color:#94a3b8;padding:0 8px}#rh-quick-menu>a{display:flex;align-items:center;gap:12px;padding:11px 10px;border-radius:10px;color:#e2e8f0;text-decoration:none;font-size:14px}#rh-quick-menu>a:hover{background:rgba(212,175,55,.1);color:#f5d061}#rh-quick-menu>a.rh-quick-locked:after{content:'\f023';font-family:'Font Awesome 6 Free';font-weight:900;color:#d4af37;margin-left:auto;font-size:13px}#rh-quick-menu>a#rh-menu-logout{color:#f87171;border:1px solid rgba(248,113,113,.22);background:rgba(127,29,29,.12);font-weight:700}#rh-quick-menu>a#rh-menu-logout:hover{background:rgba(127,29,29,.28);color:#fecaca}';
      document.head.appendChild(st);document.body.appendChild(panel);
      panel.querySelector('button').addEventListener('click',()=>{panel.remove();st.remove();});panel.querySelector('#rh-menu-logout')?.addEventListener('click',async event=>{event.preventDefault();event.stopPropagation();if(!window.confirm('Tem certeza de que deseja sair da sua conta?'))return;const link=event.currentTarget;link.textContent='Saindo...';try{const result=await window.RH_SUPABASE?.auth.signOut({scope:'local'});if(result?.error)throw result.error;}catch(e){console.error(e);alert('Não foi possível encerrar a sessão. Tente novamente.');link.textContent='Sair da conta';return;}try{localStorage.removeItem('ygo_rh_active_session');sessionStorage.removeItem('ygo_rh_active_session');}catch(e){}location.replace('../index.html');});
      panel.addEventListener('click',e=>{if(e.target.closest('a') && !e.target.closest('#rh-menu-logout')){panel.remove();st.remove();}});
    });
    document.body.appendChild(nav);
    document.body.classList.add('rh-has-bottom-nav');
    }
  }
  // Aceita tanto o arquivo .html quanto a rota limpa usada pelo Cloudflare Pages.
  const PLAYER_ALLOWED_FILES = new Set(['ranqueada.html','ranqueada','freeduel.html','freeduel','duelo.html','duelo','decks.html','decks','jogar.html','jogar','catalogo.html','catalogo','banlist.html','banlist','perfil.html','perfil']);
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
    // O modo Player deve reproduzir a experiência real sem bloquear páginas com avisos falsos.
    document.body.classList.remove('rh-player-access','rh-coming-soon-page');
    document.querySelectorAll('a.rh-coming-soon-link').forEach(link=>link.classList.remove('rh-coming-soon-link'));
    document.querySelectorAll('[data-rh-coming-soon]').forEach(link=>delete link.dataset.rhComingSoon);
    const notice=document.getElementById('rh-coming-soon-screen'); if(notice) notice.remove();
  }
  async function init() {
    if (document.getElementById('rh-global-player-bar')) return;
    // Não exibe barra provisória: evita o flash de 'Conectando...' durante cada navegação.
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
    const username = user.id === '9ff25bba-6e8d-44f4-9207-6ca80cdb7317' ? 'John' : String(user.username || '');
    if (!username) { location.replace('../index.html'); return; }
    const displayName = user.id === '9ff25bba-6e8d-44f4-9207-6ca80cdb7317' ? 'John' : (user.displayName || username || 'Duelista');
    const score = Number(user.score ?? profile.totalScore ?? 0);
    const stars = Number(user.starChips ?? 0);
    const level = Number(user.level ?? profile.level ?? 1);
    const bar = document.createElement('header');
    bar.id = 'rh-global-player-bar';
    bar.innerHTML = '<div class="rh-gpb-account"><a class="rh-gpb-profile" href="perfil.html" title="Abrir perfil"><img class="rh-gpb-avatar" src="' + (user.avatarUrl || profile.avatarUrl || DEFAULT_AVATAR) + '" alt="Avatar"><span class="rh-gpb-identity"><strong>' + displayName + '</strong><small><span class="rh-gpb-role">' + (user.role || 'Duelista') + '</span></small></span></a>' + '</div><div class="rh-gpb-stats"><span title="Nível"><i class="fa-solid fa-shield-halved"></i> ' + level + '</span><span title="Score"><i class="fa-solid fa-trophy"></i> ' + score.toLocaleString('pt-BR') + '</span><span title="Star Chips"><i class="fa-solid fa-star"></i> ' + stars.toLocaleString('pt-BR') + '</span></div>';
    const style = document.createElement('style');
    style.id = 'rh-global-player-style';
    style.textContent = 'h1{font-size:clamp(1.15rem,2vw,1.55rem)!important;line-height:1.2!important;letter-spacing:.015em}h2{font-size:clamp(1.02rem,1.7vw,1.3rem)!important;line-height:1.25!important}h3{font-size:clamp(.92rem,1.4vw,1.12rem)!important;line-height:1.3!important}#rh-global-player-bar{position:sticky;top:0;z-index:35;display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;padding:10px clamp(12px,2vw,24px);background:rgba(5,8,15,.96);border-bottom:1px solid rgba(212,175,55,.22);backdrop-filter:blur(14px);color:#e5e7eb;box-sizing:border-box}#rh-global-player-bar .rh-gpb-profile{display:flex;align-items:center;gap:11px;min-width:0;text-decoration:none;color:inherit}#rh-global-player-bar .rh-gpb-avatar{width:54px;height:54px;flex:0 0 54px;border-radius:15px;object-fit:cover;border:1px solid rgba(212,175,55,.45);background:#111827}#rh-global-player-bar .rh-gpb-identity{display:flex;flex-direction:column;min-width:0;gap:3px}#rh-global-player-bar .rh-gpb-identity strong{font-size:clamp(14px,1.5vw,21px);font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#rh-global-player-bar .rh-gpb-identity small{display:flex;flex-direction:column;gap:2px;color:#94a3b8;font-size:12px}#rh-global-player-bar .rh-gpb-role{color:#e8c75b}#rh-global-player-bar .rh-gpb-stats{display:flex;align-items:center;gap:8px;flex:0 0 auto}#rh-global-player-bar .rh-gpb-stats span{display:flex;align-items:center;gap:7px;padding:9px 13px;border:1px solid #263244;border-radius:999px;background:#0c1320;font-size:clamp(12px,1.4vw,18px);font-weight:800;white-space:nowrap}#rh-global-player-bar .rh-gpb-stats span:nth-child(1) i,#rh-global-player-bar .rh-gpb-stats span:nth-child(2) i{color:#f5d061}#rh-global-player-bar .rh-gpb-stats span:nth-child(3) i{color:#fbbf24}@media(max-width:640px){#rh-global-player-bar{gap:6px;padding:8px 10px}#rh-global-player-bar .rh-gpb-avatar{width:42px;height:42px;flex-basis:42px;border-radius:12px}#rh-global-player-bar .rh-gpb-identity strong{font-size:13px}#rh-global-player-bar .rh-gpb-identity small{font-size:9px}#rh-global-player-bar .rh-gpb-stats{gap:4px}#rh-global-player-bar .rh-gpb-stats span{padding:7px 8px;font-size:11px;gap:4px}}';

    style.textContent += '#rh-global-player-bar{position:fixed!important;top:0!important;left:0!important;right:0!important;width:100%!important;z-index:10030!important;box-shadow:0 8px 24px rgba(0,0,0,.32)}body{padding-top:76px!important}@media(min-width:1024px){#rh-global-player-bar{top:0!important}body{padding-top:76px!important}}@media(max-width:640px){#rh-global-player-bar{min-height:62px!important}body{padding-top:62px!important}}';
    style.textContent += '#sidebar{z-index:100!important}#sidebar-overlay{z-index:95!important}header button[onclick="toggleSidebar()"]{display:none!important}';
    style.textContent += '#rh-bottom-nav{position:fixed;left:50%;bottom:0;transform:translateX(-50%);z-index:90;width:min(100%,760px);height:76px;padding:7px 12px calc(7px + env(safe-area-inset-bottom));display:grid;grid-template-columns:repeat(5,minmax(0,1fr));align-items:center;gap:5px;background:rgba(5,12,23,.94);border:1px solid rgba(71,85,105,.45);border-bottom:0;border-radius:22px 22px 0 0;box-shadow:0 -12px 35px rgba(0,0,0,.42);backdrop-filter:blur(18px);box-sizing:content-box}#rh-bottom-nav a{height:55px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;color:#94a3b8;text-decoration:none;font:600 10px Inter,Arial,sans-serif;letter-spacing:.02em;border-radius:14px;transition:color .18s,background .18s}#rh-bottom-nav a .rh-nav-icon{width:24px;height:24px;display:grid;place-items:center;font-size:20px;line-height:1}#rh-bottom-nav a .rh-nav-icon i{font-size:20px;line-height:1}#rh-bottom-nav a.active{color:#25d9ed;background:rgba(6,182,212,.08)}#rh-bottom-nav a.rh-nav-play{height:55px;margin-top:0;color:#e2e8f0}#rh-bottom-nav a.rh-nav-play .rh-nav-icon{width:24px;height:24px;border-radius:0;display:grid;place-items:center;background:none;border:0;box-shadow:none;font-size:20px;color:inherit}#rh-bottom-nav a.rh-nav-play span:last-child{color:#25d9ed;margin-top:-1px}@media(min-width:700px){#rh-bottom-nav{bottom:14px;border:1px solid rgba(71,85,105,.5);border-radius:22px;padding-bottom:7px}body{padding-bottom:110px!important}}@media(max-width:699px){body{padding-bottom:calc(116px + env(safe-area-inset-bottom))!important} .sidebar-scroll{padding-bottom:calc(116px + env(safe-area-inset-bottom))!important}#rh-bottom-nav{width:calc(100% - 20px);height:67px;padding-left:8px;padding-right:8px;border-radius:20px 20px 0 0}#rh-bottom-nav a{height:50px;font-size:9px}#rh-bottom-nav a .rh-nav-icon{width:24px;height:24px;display:grid;place-items:center;font-size:20px;line-height:1}#rh-bottom-nav a .rh-nav-icon i{font-size:20px;line-height:1}#rh-bottom-nav a.rh-nav-play{height:50px;margin-top:0}#rh-bottom-nav a.rh-nav-play .rh-nav-icon{width:24px;height:24px;font-size:20px;background:none;border:0;box-shadow:none}}';
    style.textContent += '#rh-global-player-bar{flex-wrap:nowrap}#rh-global-player-bar .rh-gpb-account{display:flex;align-items:center;gap:9px;min-width:0;flex:0 1 auto}#rh-global-player-bar .rh-mode-switch{display:flex;flex:0 0 auto;align-items:center;padding:3px;border:1px solid rgba(148,163,184,.28);border-radius:999px;background:#0c1320;gap:2px}#rh-global-player-bar .rh-mode-switch button{padding:7px 9px;border-radius:999px;color:#94a3b8;font-size:10px;font-weight:800;line-height:1;white-space:nowrap}#rh-global-player-bar .rh-mode-switch button.active{background:rgba(34,211,238,.16);color:#67e8f9;box-shadow:inset 0 0 0 1px rgba(34,211,238,.3)}#rh-global-player-bar .rh-mode-switch button:last-child.active{background:rgba(212,175,55,.16);color:#f5d061;box-shadow:inset 0 0 0 1px rgba(212,175,55,.35)}body.rh-player-preview .admin-only,body.rh-player-preview [data-admin-only="true"],body.rh-player-preview #sidebar-admin-link{display:none!important}@media(max-width:420px){#rh-global-player-bar{gap:5px}#rh-global-player-bar .rh-gpb-account{gap:5px}#rh-global-player-bar .rh-mode-switch button{padding:7px 7px;font-size:9px}#rh-global-player-bar .rh-gpb-stats{gap:3px}#rh-global-player-bar .rh-gpb-stats span{padding:6px 6px;font-size:10px}}';
    style.textContent += '#rh-global-player-bar .rh-gpb-brand{display:none!important}#rh-global-player-bar{min-height:76px!important;padding:8px clamp(16px,2.2vw,32px)!important;display:flex!important;align-items:center!important;gap:clamp(12px,2vw,28px)!important;background:linear-gradient(90deg,rgba(5,8,15,.99),rgba(10,15,25,.98) 55%,rgba(7,10,18,.99))!important;border-bottom:1px solid rgba(212,175,55,.32)!important}#rh-global-player-bar .rh-gpb-brand{display:flex;align-items:center;justify-content:center;flex:0 0 auto;width:154px;height:58px;padding:2px 8px;border-right:1px solid rgba(212,175,55,.2)}#rh-global-player-bar .rh-gpb-brand img{display:block;width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 0 9px rgba(212,175,55,.2))}#rh-global-player-bar .rh-gpb-account{display:flex;align-items:center;gap:10px;min-width:0;flex:1}#rh-global-player-bar .rh-gpb-stats{margin-left:auto}#sidebar{top:76px!important;height:calc(100dvh - 76px)!important;max-height:calc(100dvh - 76px)!important}#sidebar-overlay{top:76px!important}#sidebar>div:first-child:has(.rh-sidebar-brand){display:none!important}@media(max-width:1023px){#rh-global-player-bar .rh-gpb-brand{width:116px;height:48px;padding:1px 5px}#rh-global-player-bar{min-height:62px!important;padding:6px 9px!important;gap:7px!important}#sidebar{top:62px!important;height:calc(100dvh - 62px)!important;max-height:calc(100dvh - 62px)!important}#sidebar-overlay{top:62px!important}}@media(max-width:420px){#rh-global-player-bar .rh-gpb-brand{width:84px;height:42px;padding:0 3px;border-right:0}#rh-global-player-bar .rh-gpb-profile{gap:6px}#rh-global-player-bar .rh-gpb-avatar{width:36px;height:36px;flex-basis:36px}#rh-global-player-bar .rh-gpb-stats span{padding:5px 6px;font-size:9px}#rh-global-player-bar .rh-gpb-stats{gap:3px}}@media(max-width:1023px){#rh-global-player-bar{width:100%!important;max-width:100vw!important;min-width:0!important;box-sizing:border-box!important;overflow:hidden!important;gap:8px!important;padding:7px 9px!important}#rh-global-player-bar .rh-gpb-brand{width:76px!important;height:52px!important;flex:0 0 76px!important;padding:0 4px!important}#rh-global-player-bar .rh-gpb-account{flex:1 1 0!important;min-width:0!important;gap:6px!important}#rh-global-player-bar .rh-gpb-profile{min-width:0!important;gap:6px!important}#rh-global-player-bar .rh-gpb-avatar{width:44px!important;height:44px!important;flex:0 0 44px!important;object-fit:cover!important}#rh-global-player-bar .rh-gpb-identity{min-width:0!important}#rh-global-player-bar .rh-gpb-identity strong{font-size:12px!important;max-width:78px!important;overflow:hidden!important;text-overflow:ellipsis!important}#rh-global-player-bar .rh-gpb-stats{flex:0 1 auto!important;min-width:0!important;gap:3px!important;margin-left:auto!important}#rh-global-player-bar .rh-gpb-stats span{padding:5px 6px!important;font-size:9px!important;gap:3px!important}}@media(max-width:520px){#rh-global-player-bar .rh-gpb-brand{width:62px!important;flex-basis:62px!important;height:46px!important}#rh-global-player-bar .rh-gpb-avatar{width:40px!important;height:40px!important;flex-basis:40px!important}#rh-global-player-bar .rh-gpb-identity strong{max-width:58px!important;font-size:11px!important}#rh-global-player-bar .rh-gpb-stats span{padding:4px 5px!important;font-size:8px!important}}body.pvp-duel-active #rh-global-player-bar{display:none!important}';
    style.textContent += '@media(min-width:1024px){#rh-bottom-nav{display:none!important}body.rh-has-bottom-nav{padding-top:76px!important;padding-bottom:0!important}#rh-global-player-bar{top:0!important}body{padding-top:76px!important;padding-bottom:0!important}}';
    style.textContent += '@media(max-width:640px){#rh-global-player-bar{min-height:74px!important;height:auto!important;padding:7px 9px!important;gap:7px!important;align-items:center!important}#rh-global-player-bar .rh-gpb-brand{width:78px!important;height:58px!important;flex:0 0 78px!important;padding:0 6px!important;border-right:1px solid rgba(212,175,55,.2)!important}#rh-global-player-bar .rh-gpb-account{flex:1 1 auto!important;min-width:0!important;gap:7px!important}#rh-global-player-bar .rh-gpb-profile{gap:7px!important;min-width:0!important}#rh-global-player-bar .rh-gpb-avatar{width:48px!important;height:48px!important;flex:0 0 48px!important;aspect-ratio:1/1!important;object-fit:cover!important;border-radius:8px!important;border:1px solid rgba(212,175,55,.58)!important}#rh-global-player-bar .rh-gpb-identity{gap:3px!important}#rh-global-player-bar .rh-gpb-identity strong{font-size:12px!important;line-height:1.15!important;max-width:74px!important}#rh-global-player-bar .rh-gpb-identity small{font-size:9px!important;line-height:1.1!important}#rh-global-player-bar .rh-gpb-stats{flex:0 0 auto!important;gap:3px!important;margin-left:0!important}#rh-global-player-bar .rh-gpb-stats span{min-width:29px!important;justify-content:center!important;gap:3px!important;padding:6px 5px!important;font-size:9px!important;line-height:1!important;border-radius:999px!important}#rh-notifications-button{width:32px!important;height:32px!important;flex:0 0 32px!important;margin-left:1px!important}}@media(max-width:390px){#rh-global-player-bar{gap:5px!important;padding-left:7px!important;padding-right:7px!important}#rh-global-player-bar .rh-gpb-brand{width:65px!important;flex-basis:65px!important;height:52px!important;padding:0 3px!important}#rh-global-player-bar .rh-gpb-avatar{width:43px!important;height:43px!important;flex-basis:43px!important}#rh-global-player-bar .rh-gpb-profile{gap:5px!important}#rh-global-player-bar .rh-gpb-identity strong{font-size:11px!important;max-width:62px!important}#rh-global-player-bar .rh-gpb-stats{gap:2px!important}#rh-global-player-bar .rh-gpb-stats span{min-width:26px!important;padding:5px 4px!important;font-size:8px!important}#rh-notifications-button{width:29px!important;height:29px!important;flex-basis:29px!important}}@media(max-width:340px){#rh-global-player-bar .rh-gpb-brand{width:54px!important;flex-basis:54px!important}#rh-global-player-bar .rh-gpb-avatar{width:39px!important;height:39px!important;flex-basis:39px!important}#rh-global-player-bar .rh-gpb-stats span{min-width:23px!important;padding:5px 3px!important;font-size:7px!important}#rh-notifications-button{width:26px!important;height:26px!important;flex-basis:26px!important}}';
    // Navegação responsiva correta: sidebar fixa no PC; barra inferior fixa no celular; cabeçalho fixo em ambos.
    style.textContent += '#rh-global-player-bar{position:fixed!important;top:0!important;left:0!important;right:0!important;z-index:10030!important}#sidebar-overlay,#rank-mobile-menu,#rank-sidebar-toggle,#rh-sidebar-reopen,.rh-sidebar-toggle,button[onclick="toggleSidebar()"]{display:none!important;visibility:hidden!important;pointer-events:none!important}#rh-bottom-nav{display:none!important}body:has(#sidebar){min-height:100dvh!important;overflow-x:hidden!important}body:has(#sidebar)>.flex-1{margin-left:256px!important;width:calc(100% - 256px)!important;max-width:none!important}body:has(#sidebar) #sidebar{display:flex!important;position:fixed!important;top:76px!important;left:0!important;bottom:0!important;width:256px!important;height:calc(100dvh - 76px)!important;max-height:none!important;z-index:100!important;transform:none!important;visibility:visible!important;overflow:hidden!important}body:has(#sidebar) #sidebar>nav{min-height:0!important;flex:1!important;overflow-y:auto!important}#rh-quick-menu{top:84px!important;bottom:auto!important;right:28px!important;max-height:calc(100dvh - 170px)!important}@media(max-width:1023px){body:has(#sidebar)>.flex-1{margin-left:0!important;width:100%!important;max-width:100%!important}body:has(#sidebar) #sidebar{display:none!important;visibility:hidden!important;pointer-events:none!important}#rh-bottom-nav{display:grid!important;position:fixed!important;left:50%!important;right:auto!important;top:auto!important;bottom:0!important;transform:translateX(-50%)!important;z-index:10020!important;width:min(calc(100% - 20px),760px)!important;max-width:760px!important;height:76px!important;grid-template-columns:repeat(5,minmax(0,1fr))!important;justify-content:stretch!important;border:1px solid rgba(71,85,105,.55)!important;border-bottom:0!important;border-radius:22px 22px 0 0!important;background:rgba(5,12,23,.97)!important;box-shadow:0 -12px 35px rgba(0,0,0,.42)!important;padding:7px 12px calc(7px + env(safe-area-inset-bottom))!important;box-sizing:border-box!important}#rh-bottom-nav:before{content:"RARE HUNTER"!important;position:absolute!important;left:18px!important;top:-27px!important;font:800 11px Georgia,serif!important;letter-spacing:.14em!important;color:#f2cf68!important;pointer-events:none!important}#rh-bottom-nav a{min-width:0!important;justify-content:center!important;flex-direction:column!important;gap:4px!important;font-size:10px!important;padding:0 4px!important}body.rh-has-bottom-nav{padding-bottom:calc(100px + env(safe-area-inset-bottom))!important}#rh-quick-menu{top:auto!important;bottom:calc(84px + env(safe-area-inset-bottom))!important;right:max(10px,calc((100vw - 760px)/2))!important;max-height:calc(100dvh - 170px - env(safe-area-inset-bottom))!important}}@media(max-width:640px){#rh-bottom-nav{width:calc(100% - 16px)!important;height:68px!important;padding:6px 6px calc(6px + env(safe-area-inset-bottom))!important;border-radius:18px 18px 0 0!important}#rh-bottom-nav:before{display:none!important}#rh-bottom-nav a{height:52px!important;font-size:9px!important}}@media(min-width:641px) and (max-width:1023px){#rh-bottom-nav{bottom:12px!important;border:1px solid rgba(71,85,105,.55)!important;border-radius:20px!important;padding-bottom:7px!important}}@media(min-width:1024px){#rh-bottom-nav{display:none!important}body.rh-has-bottom-nav{padding-bottom:0!important}}';
    document.head.appendChild(style);
    const host = document.querySelector('body > div.flex-1.flex.flex-col.min-w-0, body > div.flex-1.flex.flex-col.lg\\:flex-row.min-w-0, body > div.flex-1.flex.flex-col');
    if (host) host.insertBefore(bar, host.firstChild);
    else document.body.insertBefore(bar, document.body.firstChild);
    document.getElementById('rh-global-player-fallback')?.remove();
    // Mantém o conteúdo abaixo da barra global, usando sua altura real em cada tela.
    // Isso evita sobreposição em páginas com cabeçalhos e estruturas diferentes.
    const syncGlobalLayout = () => {
      const duelActive = document.body.classList.contains('pvp-duel-active');
      if (duelActive) {
        document.body.style.setProperty('padding-top', '0px', 'important');
        document.body.style.setProperty('padding-bottom', '0px', 'important');
        return;
      }
      const barHeight = Math.ceil(bar.getBoundingClientRect().height || 0);
      const barTop = 0;
      document.body.style.setProperty('padding-top', (barTop + barHeight) + 'px', 'important');
      document.body.style.setProperty('padding-bottom', window.matchMedia('(max-width: 1023px)').matches ? 'calc(100px + env(safe-area-inset-bottom))' : '0px', 'important');
    };
    syncGlobalLayout();
    if (window.ResizeObserver) new ResizeObserver(syncGlobalLayout).observe(bar);
    window.addEventListener('resize', syncGlobalLayout, { passive: true });
    new MutationObserver(syncGlobalLayout).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    const statsBox = bar.querySelector('.rh-gpb-stats');
    const noticeButton = document.createElement('button');
    noticeButton.type = 'button';
    noticeButton.id = 'rh-notifications-button';
    noticeButton.title = 'Notificações';
    noticeButton.innerHTML = '<i class="fa-solid fa-bell"></i><span id="rh-notifications-count" hidden></span>';
    statsBox.appendChild(noticeButton);
    const noticePanel = document.createElement('section');
    noticePanel.id = 'rh-notifications-panel';
    noticePanel.hidden = true;
    noticePanel.innerHTML = '<div class="rh-notice-head"><strong>Notificações</strong><button type="button" id="rh-notifications-close" aria-label="Fechar">×</button></div><div id="rh-notifications-list"><p>Carregando...</p></div>';
    document.body.appendChild(noticePanel);
    const noticeStyle = document.createElement('style');
    noticeStyle.textContent = '#rh-notifications-button{position:relative;width:38px;height:38px;flex:0 0 38px;border:1px solid #334155;border-radius:50%;background:#0c1320;color:#f5d061}#rh-notifications-button span{position:absolute;right:-3px;top:-3px;min-width:15px;height:15px;padding:0 3px;border-radius:9px;background:#ef4444;color:white;font:700 9px/15px Arial}#rh-notifications-panel{position:fixed;z-index:10001;right:12px;top:74px;width:min(360px,calc(100vw - 24px));max-height:min(65vh,520px);overflow:auto;padding:12px;border:1px solid rgba(212,175,55,.35);border-radius:16px;background:#080d19;color:#e5e7eb;box-shadow:0 18px 50px #000b}#rh-notifications-panel .rh-notice-head{display:flex;justify-content:space-between;align-items:center;padding-bottom:9px;border-bottom:1px solid #263244;color:#f5d061}#rh-notifications-panel .rh-notice-head button{font-size:24px;color:#94a3b8}#rh-notifications-list article{padding:10px 4px;border-bottom:1px solid #1e293b;font-size:12px}#rh-notifications-list article small{display:block;color:#94a3b8;margin-top:4px}#rh-notifications-list .rh-empty{padding:18px 4px;color:#94a3b8;text-align:center;font-size:12px}@media(max-width:420px){#rh-notifications-button{width:32px;height:32px;flex-basis:32px}}';
    document.head.appendChild(noticeStyle);
    const loadNotifications = async () => {
      const list = noticePanel.querySelector('#rh-notifications-list');
      list.innerHTML = '<p class="rh-empty">Carregando...</p>';
      const {data,error}=await window.RH_SUPABASE.from('player_notifications').select('id,title,message,created_at,is_read').eq('user_id',user.id).order('created_at',{ascending:false}).limit(30);
      if(error){list.innerHTML='<p class="rh-empty">Não foi possível carregar as notificações.</p>';return;}
      const unread=(data||[]).filter(n=>!n.is_read);
      const count=noticeButton.querySelector('#rh-notifications-count');
      count.hidden=!unread.length;count.textContent=unread.length>9?'9+':String(unread.length);
      list.innerHTML=data?.length?data.map(n=>'<article><strong style="color:'+(n.is_read?'#cbd5e1':'#f5d061')+'">'+String(n.title).replace(/</g,'&lt;')+'</strong><p>'+String(n.message).replace(/</g,'&lt;')+'</p><small>'+new Date(n.created_at).toLocaleString('pt-BR')+'</small></article>').join(''):'<p class="rh-empty">Você ainda não tem notificações.</p>';
      if(unread.length){await window.RH_SUPABASE.from('player_notifications').update({is_read:true}).in('id',unread.map(n=>n.id));}
    };
    noticeButton.addEventListener('click',async()=>{noticePanel.hidden=!noticePanel.hidden;if(!noticePanel.hidden)await loadNotifications();});
    noticePanel.querySelector('#rh-notifications-close').addEventListener('click',()=>{noticePanel.hidden=true;});
    document.addEventListener('click',event=>{if(!noticePanel.contains(event.target)&&!noticeButton.contains(event.target))noticePanel.hidden=true;});
    if(Array.isArray(user.levelRewardAwards)&&user.levelRewardAwards.length && sessionStorage.getItem('rh_level_reward_toast_seen')!=='1'){
      sessionStorage.setItem('rh_level_reward_toast_seen','1');
      const total=user.levelRewardAwards.reduce((sum,item)=>sum+Number(item.stars||0),0);
      const toast=document.createElement('div');
      toast.textContent='Recompensa recebida! '+total.toLocaleString('pt-BR')+' Estrelas por alcançar '+user.levelRewardAwards.map(item=>'Nível '+item.level).join(', ')+'.';
      toast.style.cssText='position:fixed;z-index:10002;left:50%;bottom:105px;transform:translateX(-50%);max-width:calc(100vw - 28px);padding:13px 18px;border:1px solid rgba(245,208,97,.5);border-radius:14px;background:#101827;color:#f5d061;font-size:13px;font-weight:800;text-align:center;box-shadow:0 12px 35px #0009';
      document.body.appendChild(toast);setTimeout(()=>toast.remove(),6500);
    }
    // Bloqueios globais: mantém os itens visíveis no menu, identifica com cadeado e impede a navegação.
    (async () => {
      try {
        const pageKey = (location.pathname.split('/').pop() || '').toLowerCase();
        const adminId = '9ff25bba-6e8d-44f4-9207-6ca80cdb7317';
        const isAdmin = user.id === adminId || user.app_metadata?.role === 'admin';
        const canBypassLocks = () => false; // Os bloqueios de inauguração também valem para a conta proprietária.
        const { data: controls, error: controlsError } = await window.RH_SUPABASE
          .from('site_feature_controls').select('page_key,label,enabled,notice');
        if (controlsError || !controls) return;
        const blocked = new Map(controls.filter(item => item.enabled === false).map(item => [String(item.page_key).toLowerCase(), item]));
        const lockStyle = document.createElement('style');
        lockStyle.id = 'rh-menu-lock-style';
        lockStyle.textContent = '.rh-menu-lock{display:inline-flex!important;align-items:center;justify-content:center;margin-left:8px;color:#d4af37;font-size:.78em;vertical-align:middle;flex:0 0 auto}.rh-menu-locked{opacity:.82!important}.rh-menu-locked .rh-menu-lock{filter:drop-shadow(0 0 3px #d4af3766)}.rh-menu-locked:after{content:none!important}';
        document.head.appendChild(lockStyle);
        const getKey = link => {
          try { return (new URL(link.href, location.href).pathname.split('/').pop() || '').toLowerCase(); }
          catch (_) { return ''; }
        };
        const decorateLinks = () => {
          document.querySelectorAll('a[href]').forEach(link => {
            const item = blocked.get(getKey(link));
            if (!item || canBypassLocks()) {
              link.classList.remove('rh-menu-locked');
              link.querySelector('.rh-menu-lock')?.remove();
              return;
            }
            link.classList.add('rh-menu-locked');
            if (!link.querySelector('.rh-menu-lock')) {
              const lock = document.createElement('span');
              lock.className = 'rh-menu-lock';
              lock.setAttribute('aria-label', 'Indisponível');
              lock.title = 'Indisponível';
              lock.innerHTML = '<i class="fa-solid fa-lock" aria-hidden="true"></i>';
              link.appendChild(lock);
            }
          });
        };
        decorateLinks();
        const observer = new MutationObserver(decorateLinks);
        observer.observe(document.body, { childList: true, subtree: true });
        document.addEventListener('click', event => {
          const link = event.target.closest && event.target.closest('a[href]');
          if (!link || canBypassLocks()) return;
          const item = blocked.get(getKey(link));
          if (!item) return;
          event.preventDefault();
          event.stopPropagation();
          const message = String(item.notice || 'Esta área está temporariamente indisponível. Volte em breve.').replace(/[<>]/g, '');
          let toast = document.getElementById('rh-locked-area-toast');
          if (!toast) {
            toast = document.createElement('div');
            toast.id = 'rh-locked-area-toast';
            toast.style.cssText = 'position:fixed;left:50%;bottom:calc(88px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:10050;width:min(92vw,420px);padding:13px 16px;border:1px solid #d4af3766;border-radius:14px;background:#0b1220;color:#e5e7eb;box-shadow:0 12px 35px #0009;font:600 13px/1.45 Inter,Arial,sans-serif;text-align:center';
            document.body.appendChild(toast);
          }
          toast.textContent = '🔒 ' + (item.label || 'Área') + ': ' + message;
          toast.style.display = 'block';
          clearTimeout(window.__rhLockedToastTimer);
          window.__rhLockedToastTimer = setTimeout(() => { toast.style.display = 'none'; }, 3200);
        }, true);
        const current = blocked.get(pageKey);
        if (current && !canBypassLocks()) {
          document.body.innerHTML = '<main style="min-height:100vh;display:grid;place-items:center;padding:24px;background:#070b14;color:#e5e7eb;font-family:Inter,Arial,sans-serif"><section style="width:min(440px,100%);padding:30px;border:1px solid #78350f;border-radius:22px;background:#0d1422;text-align:center;box-shadow:0 20px 60px #0008"><div style="font-size:48px;color:#f5d061">🔒</div><div style="font:900 12px Inter,Arial;color:#f5d061;letter-spacing:.2em;margin:12px 0">RARE HUNTER TCG</div><h1 style="font:700 25px Georgia,serif;margin:0 0 12px">Área temporariamente indisponível</h1><p style="color:#aab4c5;line-height:1.6;font-size:14px">' + String(current.notice || 'Esta área está temporariamente indisponível. Volte em breve.').replace(/[<>]/g,'') + '</p><a href="home.html" style="display:inline-block;margin-top:22px;padding:12px 22px;border-radius:12px;background:#d4af37;color:#111827;font-weight:800;text-decoration:none">Voltar para a Home</a></section></main>';
        }
      } catch (error) { console.warn('[RH feature controls]', error); }
    })();

        applyPlayerAccessPolicy(false);
    const avatar = bar.querySelector('img');
    avatar.loading = 'eager';
    avatar.decoding = 'async';
    avatar.fetchPriority = 'high';
    avatar.addEventListener('error', () => { avatar.src = DEFAULT_AVATAR; }, { once: true });
    // Atualizações locais de preferências não devem provocar recarga integral da página.
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { ensureResponsiveBarsFallback(); initBottomNavigation(); init(); }); else { ensureResponsiveBarsFallback(); initBottomNavigation(); init(); }

  // Fallback visual independente da autenticação: garante que a navegação apareça
  // mesmo se a sincronização do perfil/Supabase demorar ou falhar.
  function ensureResponsiveBarsFallback() {
    if (!document.getElementById('rh-responsive-fallback-style')) {
      const css = document.createElement('style');
      css.id = 'rh-responsive-fallback-style';
      css.textContent = '#rh-global-player-fallback{position:fixed!important;inset:0 0 auto 0!important;z-index:100300!important;min-height:62px!important;display:flex!important;align-items:center!important;padding:10px 16px!important;background:linear-gradient(90deg,#05080f,#101827)!important;border-bottom:1px solid rgba(212,175,55,.4)!important;color:#f5d061!important;font:800 15px Georgia,serif!important;box-sizing:border-box!important}#rh-bottom-nav{position:fixed!important;left:50%!important;right:auto!important;top:auto!important;bottom:0!important;transform:translateX(-50%)!important;z-index:100200!important;display:grid!important;grid-template-columns:repeat(5,minmax(0,1fr))!important;align-items:center!important;width:calc(100% - 16px)!important;max-width:760px!important;height:68px!important;padding:6px 6px calc(6px + env(safe-area-inset-bottom))!important;border:1px solid rgba(71,85,105,.55)!important;border-bottom:0!important;border-radius:18px 18px 0 0!important;background:rgba(5,12,23,.98)!important;box-shadow:0 -12px 35px rgba(0,0,0,.42)!important;box-sizing:border-box!important}#rh-bottom-nav a{display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:4px!important;min-width:0!important;height:52px!important;color:#cbd5e1!important;text-decoration:none!important;font:600 10px Arial,sans-serif!important}#rh-bottom-nav .rh-nav-icon{font-size:19px!important}@media(min-width:1024px){#rh-bottom-nav{display:none!important}#sidebar{display:flex!important;position:fixed!important;top:76px!important;left:0!important;bottom:0!important;width:256px!important;height:calc(100dvh - 76px)!important;z-index:100!important}body:has(#sidebar)>.flex-1{margin-left:256px!important;width:calc(100% - 256px)!important}#rh-global-player-fallback{min-height:76px!important}body{padding-top:76px!important;padding-bottom:0!important}}@media(max-width:1023px){#sidebar,#rank-sidebar,#sidebar-overlay{display:none!important}body{padding-top:62px!important;padding-bottom:calc(90px + env(safe-area-inset-bottom))!important}}';
      document.head.appendChild(css);
    }
    if (!document.getElementById('rh-global-player-bar') && !document.getElementById('rh-global-player-fallback')) {
      let name = 'RARE HUNTER';
      try {
        const raw = sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY);
        const data = raw ? JSON.parse(raw) : null;
        name = data?.displayName || data?.username || name;
      } catch (_) {}
      const header = document.createElement('header');
      header.id = 'rh-global-player-fallback';
      header.textContent = name;
      document.body.insertBefore(header, document.body.firstChild);
    }
    if (!document.getElementById('rh-bottom-nav')) {
      const nav = document.createElement('nav');
      nav.id = 'rh-bottom-nav';
      nav.setAttribute('aria-label','Navegação principal');
      nav.innerHTML = '<a href="home.html"><span class="rh-nav-icon">⌂</span><span>Home</span></a><a href="decks.html"><span class="rh-nav-icon">▤</span><span>Deck</span></a><a href="freeduel.html"><span class="rh-nav-icon">⚔</span><span>Jogar</span></a><a href="catalogo.html"><span class="rh-nav-icon">▣</span><span>Catálogo</span></a><a href="#menu" id="rh-fallback-menu"><span class="rh-nav-icon">☰</span><span>Menu</span></a>';
      nav.querySelector('#rh-fallback-menu').addEventListener('click', e => {
        e.preventDefault();
        const panel = document.getElementById('rh-quick-menu');
        if (panel) { panel.remove(); return; }
        const box = document.createElement('div');
        box.id = 'rh-quick-menu';
        box.style.cssText = 'position:fixed;right:12px;bottom:calc(82px + env(safe-area-inset-bottom));z-index:100250;width:min(300px,calc(100vw - 24px));padding:14px;border:1px solid #8b7432;border-radius:14px;background:#080d19;color:#fff;display:grid;gap:12px';
        box.innerHTML = '<a href="ranqueada.html">Ranqueada</a><a href="freeduel.html">Free Duel</a><a href="historia.html">Modo História</a><a href="torneios.html">Torneios</a><a href="decks.html">Meus Decks</a><a href="catalogo.html">Catálogo</a><a href="banlist.html">Banlist</a><a href="loja.html">Loja</a><a href="clan.html">Clãs</a><a href="rankings.html">Rankings</a><a href="perfil.html">Meu Perfil</a><a href="configuracoes.html">Configurações</a>';
        document.body.appendChild(box);
      });
      document.body.appendChild(nav);
    }
  }

})();
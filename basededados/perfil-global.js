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
    // Nunca renderize identidade ou estatísticas de cache antes de sincronizar
    // com a conta autenticada no Supabase. Isso evita expor dados de outra conta
    // durante a troca de usuário ou enquanto a sessão ainda está sendo validada.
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
    // A barra inferior acompanha todas as páginas de navegação, mas nunca cobre o tabuleiro do duelo.
    if (currentFile === 'duelo.html' || currentFile === 'duelo' || document.body.classList.contains('rh-duel')) {
      document.getElementById('rh-bottom-nav')?.remove();
      return;
    }
    let style = document.getElementById('rh-navigation-layout-style');
    if (!style) {
      style = document.createElement('style');
      style.id = 'rh-navigation-layout-style';
      style.textContent = '#rh-global-player-bar,#rh-global-player-fallback{position:fixed!important;inset:0 0 auto 0!important;z-index:100300!important;display:flex!important;visibility:visible!important;opacity:1!important;width:100%!important;box-sizing:border-box!important}#rh-bottom-nav{position:fixed!important;left:50%!important;right:auto!important;top:auto!important;bottom:0!important;transform:translateX(-50%)!important;z-index:100200!important;display:grid!important;grid-template-columns:repeat(6,minmax(0,1fr))!important;align-items:center!important;gap:0!important;width:min(calc(100% - 16px),760px)!important;max-width:760px!important;height:72px!important;padding:6px 8px calc(6px + env(safe-area-inset-bottom))!important;box-sizing:border-box!important;background:rgba(5,12,23,.98)!important;border:1px solid rgba(71,85,105,.6)!important;border-bottom:0!important;border-radius:19px 19px 0 0!important;box-shadow:0 -12px 35px #0007!important;visibility:visible!important;opacity:1!important}#rh-bottom-nav a{min-width:0!important;height:54px!important;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:4px!important;padding:0 3px!important;border-radius:12px!important;color:#aeb9ca!important;text-decoration:none!important;font:600 10px Inter,Arial,sans-serif!important}#rh-bottom-nav a .rh-nav-icon{width:24px;height:24px;display:grid;place-items:center;font-size:19px;line-height:1}#rh-bottom-nav a .rh-nav-icon i{font-size:19px;line-height:1}#rh-bottom-nav a.active{color:#25d9ed!important;background:rgba(6,182,212,.1)!important}#rh-bottom-nav a.rh-nav-play{color:#f2cf68!important}#rh-quick-menu{position:fixed!important;z-index:100250!important;right:10px!important;bottom:calc(82px + env(safe-area-inset-bottom))!important;width:min(320px,calc(100vw - 20px))!important;max-height:calc(100dvh - 170px - env(safe-area-inset-bottom))!important;overflow:auto!important;padding:12px!important;border:1px solid rgba(212,175,55,.4)!important;border-radius:16px!important;background:rgba(8,12,22,.99)!important;color:#e5e7eb!important;box-shadow:0 18px 50px #000b!important;backdrop-filter:blur(18px)!important}#rh-quick-menu .rh-qm-section{padding:10px 8px 4px;color:#d4af37;font-size:10px;font-weight:800;letter-spacing:.14em;border-top:1px solid #d4af3725;margin-top:5px}#rh-quick-menu .rh-qm-head{display:flex;justify-content:space-between;align-items:center;padding:4px 6px 10px}#rh-quick-menu .rh-qm-head img{display:block;width:190px;max-width:70%;height:auto;max-height:70px;object-fit:contain}#rh-quick-menu .rh-qm-head button{font-size:24px;color:#94a3b8;padding:0 8px}#rh-quick-menu>a{display:flex;align-items:center;gap:12px;padding:11px 10px;border-radius:10px;color:#e2e8f0;text-decoration:none;font-size:14px}#rh-quick-menu>a:hover{background:rgba(212,175,55,.1);color:#f5d061}#rh-quick-menu>a.rh-quick-locked:after{content:\"\\f023\";font-family:\"Font Awesome 6 Free\";font-weight:900;color:#d4af37;margin-left:auto;font-size:13px}#rh-quick-menu>a#rh-menu-logout{color:#f87171;border:1px solid #f8717138;background:#7f1d1d20;font-weight:700}@media(min-width:1024px){#rh-global-player-bar,#rh-global-player-fallback{min-height:76px!important;height:76px!important}#rh-bottom-nav{display:none!important}body{padding-top:76px!important;padding-bottom:0!important}body:has(#sidebar) #sidebar{display:flex!important;position:fixed!important;top:76px!important;left:0!important;bottom:0!important;width:256px!important;height:calc(100dvh - 76px)!important;max-height:none!important;z-index:100!important;transform:none!important;visibility:visible!important;overflow:hidden!important}body:has(#sidebar) #sidebar>nav{min-height:0!important;flex:1!important;overflow-y:auto!important}body:has(#sidebar)>.flex-1{margin-left:256px!important;width:calc(100% - 256px)!important;min-width:0!important}#sidebar-overlay,#rank-mobile-menu,#rank-sidebar-toggle,button[onclick=\"toggleSidebar()\"]{display:none!important}#rh-quick-menu{top:84px!important;bottom:auto!important;right:28px!important}}@media(max-width:1023px){#rh-global-player-bar,#rh-global-player-fallback{min-height:72px!important;height:auto!important}body{padding-top:72px!important;padding-bottom:calc(84px + env(safe-area-inset-bottom))!important}body:has(#sidebar)>.flex-1{margin-left:0!important;width:100%!important;max-width:100%!important}body:has(#sidebar) #sidebar,#rank-sidebar,#sidebar-overlay,#rank-mobile-menu,#rank-sidebar-toggle,button[onclick=\"toggleSidebar()\"]{display:none!important;visibility:hidden!important;pointer-events:none!important}}@media(max-width:420px){#rh-bottom-nav{width:calc(100% - 12px)!important;height:68px!important;padding-left:5px!important;padding-right:5px!important}#rh-bottom-nav a{height:52px!important;font-size:9px!important}}';
      style.textContent += 'body.rh-duel #rh-bottom-nav,body.pvp-duel-active #rh-bottom-nav{display:none!important}';
    document.head.appendChild(style);
    }
    if (!document.getElementById('rh-bottom-nav')) {
      const nav = document.createElement('nav');
      nav.id = 'rh-bottom-nav';
      nav.setAttribute('aria-label', 'Navegação principal');
      const items = [
        {file:'home.html',label:'Home',icon:'<i class="fa-solid fa-house" aria-hidden="true"></i>'},
        {file:'decks.html',label:'Deck',icon:'<i class="fa-solid fa-layer-group" aria-hidden="true"></i>'},
        {file:'freeduel.html',label:'Jogar',icon:'<i class="fa-solid fa-gamepad" aria-hidden="true"></i>',play:true},
        {file:'livraria.html',label:'Livraria',icon:'<i class="fa-solid fa-book-open" aria-hidden="true"></i>'},
        {file:'doacoes.html',label:'Apoio',icon:'<i class="fa-solid fa-gem" aria-hidden="true"></i>'},
        {file:'#menu',label:'Menu',icon:'<i class="fa-solid fa-bars" aria-hidden="true"></i>',menu:true}
      ];
      nav.innerHTML = items.map(item => {
        const active = item.file === currentFile || (currentFile === 'jogar.html' && item.file === 'freeduel.html');
        return '<a href="' + item.file + '" class="' + (active?'active ':'') + (item.play?'rh-nav-play ':'') + (item.menu?'rh-nav-menu':'') + '"' + (active?' aria-current="page"':'') + '><span class="rh-nav-icon" aria-hidden="true">' + item.icon + '</span><span>' + item.label + '</span></a>';
      }).join('');
      nav.querySelector('.rh-nav-menu').addEventListener('click', event => {
        event.preventDefault();
        const existing = document.getElementById('rh-quick-menu');
        if (existing) { existing.remove(); return; }
        const panel = document.createElement('div');
        panel.id = 'rh-quick-menu';
        panel.innerHTML = '<div class="rh-qm-head"><a href="home.html" aria-label="Início"><img src="../imagens/logo/rhtfmlogo.png" alt="Rare Hunter"></a><button type="button" aria-label="Fechar">×</button></div><div class="rh-qm-section">JOGAR</div><a href="ranqueada.html" class="rh-quick-locked"><span>Ranqueada</span></a><a href="freeduel.html"><span>Free Duel</span></a><a href="historia.html" class="rh-quick-locked"><span>Modo História</span></a><a href="torneios.html" class="rh-quick-locked"><span>Torneios</span></a><div class="rh-qm-section">CARTAS & COLEÇÃO</div><a href="decks.html"><span>Meus Decks</span></a><a href="livraria.html"><span>Livraria</span></a><a href="banlist.html"><span>Banlist</span></a><a href="loja.html"><span>Loja</span></a><div class="rh-qm-section">COMUNIDADE</div><a href="clan.html" class="rh-quick-locked"><span>Clãs</span></a><a href="rankings.html" class="rh-quick-locked"><span>Rankings</span></a><a href="recrutamento.html" class="rh-quick-locked"><span>Recrutamento</span></a><a href="news.html" class="rh-quick-locked"><span>Notícias</span></a><a href="doacoes.html"><span>Apoio Rare Hunter</span></a><div class="rh-qm-section">MINHA CONTA</div><a href="perfil.html"><span>Meu Perfil</span></a><a href="configuracoes-jogador.html"><span>Configurações</span></a><div class="rh-qm-section">SESSÃO</div><a href="#logout" id="rh-menu-logout"><span>Sair da conta</span></a>';
        document.body.appendChild(panel);
        panel.querySelector('button').addEventListener('click', () => panel.remove());
        panel.querySelector('#rh-menu-logout')?.addEventListener('click', async event => {
          event.preventDefault(); event.stopPropagation();
          if (!window.confirm('Tem certeza de que deseja sair da sua conta?')) return;
          const link = event.currentTarget; link.textContent = 'Saindo...';
          try {
            const result = await window.RH_SUPABASE?.auth.signOut({scope:'local'});
            if (result?.error) throw result.error;
          } catch (error) {
            console.error(error); alert('Não foi possível encerrar a sessão. Tente novamente.');
            link.textContent = 'Sair da conta'; return;
          }
          try { localStorage.removeItem(SESSION_KEY); sessionStorage.removeItem(SESSION_KEY); } catch (_) {}
          location.replace('../index.html');
        });
        panel.addEventListener('click', event => {
          if (event.target.closest('a') && !event.target.closest('#rh-menu-logout')) panel.remove();
        });
      });
      document.body.appendChild(nav);
    }
    document.body.classList.add('rh-has-bottom-nav');
  }
  // Aceita tanto o arquivo .html quanto a rota limpa usada pelo Cloudflare Pages.
  const PLAYER_ALLOWED_FILES = new Set(['ranqueada.html','ranqueada','freeduel.html','freeduel','duelo.html','duelo','decks.html','decks','jogar.html','jogar','catalogo.html','catalogo','livraria.html','livraria','banlist.html','banlist','perfil.html','perfil']);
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
    let stars = Number(user.starChips ?? 0);
    const level = Number(user.level ?? profile.level ?? 1);
    let supporterPass = null;
    try {
      const [{ data: passData }, { data: progressData }] = await Promise.all([
        window.RH_SUPABASE.from('player_passes').select('tier,expires_at').eq('user_id', user.id).eq('status', 'active').gt('expires_at', new Date().toISOString()).order('expires_at', { ascending: false }).limit(1).maybeSingle(),
        window.RH_SUPABASE.from('player_progress').select('star_chips').eq('user_id', user.id).maybeSingle()
      ]);
      supporterPass = passData || null;
      window.RH_CURRENT_USER.supporterPassActive = Boolean(supporterPass);
      window.dispatchEvent(new CustomEvent("rh-supporter-status", { detail: { active: Boolean(supporterPass) } }));
      if (progressData && Number.isFinite(Number(progressData.star_chips))) stars = Number(progressData.star_chips);
    } catch (error) { console.warn('[Rare Hunter] Não foi possível carregar os dados do apoiador:', error); }
    const bar = document.createElement('header');
    bar.id = 'rh-global-player-bar';
    bar.innerHTML = '<div class="rh-gpb-account"><a class="rh-gpb-profile" href="perfil.html" title="Abrir perfil"><span class="rh-gpb-avatar-wrap' + (supporterPass ? ' rh-supporter-active' : '') + '"><img class="rh-gpb-avatar" src="' + (user.avatarUrl || profile.avatarUrl || DEFAULT_AVATAR) + '" alt="Avatar">' + '</span><span class="rh-gpb-identity"><strong>' + displayName + '</strong><small><span class="rh-gpb-role">' + (user.role || 'Duelista') + '</span></small></span></a>' + '</div><div class="rh-gpb-stats"><span title="Nível"><i class="fa-solid fa-shield-halved"></i> ' + level + '</span><span title="Score"><i class="fa-solid fa-trophy"></i> ' + score.toLocaleString('pt-BR') + '</span><span title="Star Chips"><i class="fa-solid fa-star"></i> ' + stars.toLocaleString('pt-BR') + '</span></div>';
    const style = document.createElement('style');
    style.id = 'rh-global-player-style';
    style.textContent = 'h1{font-size:clamp(1.15rem,2vw,1.55rem)!important;line-height:1.2!important;letter-spacing:.015em}h2{font-size:clamp(1.02rem,1.7vw,1.3rem)!important;line-height:1.25!important}h3{font-size:clamp(.92rem,1.4vw,1.12rem)!important;line-height:1.3!important}#rh-global-player-bar{position:sticky;top:0;z-index:35;display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;padding:10px clamp(12px,2vw,24px);background:rgba(5,8,15,.96);border-bottom:1px solid rgba(212,175,55,.22);backdrop-filter:blur(14px);color:#e5e7eb;box-sizing:border-box}#rh-global-player-bar .rh-gpb-profile{display:flex;align-items:center;gap:11px;min-width:0;text-decoration:none;color:inherit}#rh-global-player-bar .rh-gpb-avatar-wrap{position:relative;display:inline-flex;flex:0 0 54px;width:54px;height:54px}#rh-global-player-bar .rh-gpb-avatar-wrap .rh-gpb-avatar{width:100%;height:100%;flex:0 0 100%}#rh-global-player-bar .rh-gpb-avatar-wrap.rh-supporter-active .rh-gpb-avatar{border:2px solid #f5d061;box-shadow:0 0 0 2px #d4af3766,0 0 15px #d4af3755}#rh-global-player-bar .rh-supporter-crown{position:absolute;right:-7px;top:-8px;width:23px;height:23px;display:grid;place-items:center;border:1px solid #f5d061;border-radius:50%;background:linear-gradient(135deg,#f5d061,#aa8822);color:#17120a;font-size:11px;box-shadow:0 2px 8px #0009}#rh-global-player-bar .rh-gpb-avatar{width:54px;height:54px;flex:0 0 54px;border-radius:15px;object-fit:cover;border:1px solid rgba(212,175,55,.45);background:#111827}#rh-global-player-bar .rh-gpb-identity{display:flex;flex-direction:column;min-width:0;gap:3px}#rh-global-player-bar .rh-gpb-identity strong{font-size:clamp(14px,1.5vw,21px);font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#rh-global-player-bar .rh-gpb-identity small{display:flex;flex-direction:column;gap:2px;color:#94a3b8;font-size:12px}#rh-global-player-bar .rh-gpb-role{color:#e8c75b}#rh-global-player-bar .rh-gpb-stats{display:flex;align-items:center;gap:8px;flex:0 0 auto}#rh-global-player-bar .rh-gpb-stats span{display:flex;align-items:center;gap:7px;padding:9px 13px;border:1px solid #263244;border-radius:999px;background:#0c1320;font-size:clamp(12px,1.4vw,18px);font-weight:800;white-space:nowrap}#rh-global-player-bar .rh-gpb-stats span:nth-child(1) i,#rh-global-player-bar .rh-gpb-stats span:nth-child(2) i{color:#f5d061}#rh-global-player-bar .rh-gpb-stats span:nth-child(3) i{color:#fbbf24}@media(max-width:640px){#rh-global-player-bar{gap:6px;padding:8px 10px}#rh-global-player-bar .rh-gpb-avatar-wrap{width:42px;height:42px;flex-basis:42px}#rh-global-player-bar .rh-supporter-crown{width:19px;height:19px;font-size:9px;right:-6px;top:-6px}#rh-global-player-bar .rh-gpb-avatar{width:42px;height:42px;flex-basis:42px;border-radius:12px}#rh-global-player-bar .rh-gpb-identity strong{font-size:13px}#rh-global-player-bar .rh-gpb-identity small{font-size:9px}#rh-global-player-bar .rh-gpb-stats{gap:4px}#rh-global-player-bar .rh-gpb-stats span{padding:7px 8px;font-size:11px;gap:4px}}';

    style.textContent += '#rh-global-player-bar{position:fixed!important;top:0!important;left:0!important;right:0!important;width:100%!important;z-index:10030!important;box-shadow:0 8px 24px rgba(0,0,0,.32)}body{padding-top:76px!important}@media(min-width:1024px){#rh-global-player-bar{top:0!important}body{padding-top:76px!important}}@media(max-width:640px){#rh-global-player-bar{min-height:62px!important}body{padding-top:62px!important}}';
    style.textContent += '#sidebar{z-index:100!important}#sidebar-overlay{z-index:95!important}header button[onclick="toggleSidebar()"]{display:none!important}';
    style.textContent += '#rh-bottom-nav{position:fixed;left:50%;bottom:0;transform:translateX(-50%);z-index:90;width:min(100%,760px);height:76px;padding:7px 12px calc(7px + env(safe-area-inset-bottom));display:grid;grid-template-columns:repeat(6,minmax(0,1fr));align-items:center;gap:5px;background:rgba(5,12,23,.94);border:1px solid rgba(71,85,105,.45);border-bottom:0;border-radius:22px 22px 0 0;box-shadow:0 -12px 35px rgba(0,0,0,.42);backdrop-filter:blur(18px);box-sizing:content-box}#rh-bottom-nav a{height:55px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;color:#94a3b8;text-decoration:none;font:600 10px Inter,Arial,sans-serif;letter-spacing:.02em;border-radius:14px;transition:color .18s,background .18s}#rh-bottom-nav a .rh-nav-icon{width:24px;height:24px;display:grid;place-items:center;font-size:20px;line-height:1}#rh-bottom-nav a .rh-nav-icon i{font-size:20px;line-height:1}#rh-bottom-nav a.active{color:#25d9ed;background:rgba(6,182,212,.08)}#rh-bottom-nav a.rh-nav-play{height:55px;margin-top:0;color:#e2e8f0}#rh-bottom-nav a.rh-nav-play .rh-nav-icon{width:24px;height:24px;border-radius:0;display:grid;place-items:center;background:none;border:0;box-shadow:none;font-size:20px;color:inherit}#rh-bottom-nav a.rh-nav-play span:last-child{color:#25d9ed;margin-top:-1px}@media(min-width:700px){#rh-bottom-nav{bottom:14px;border:1px solid rgba(71,85,105,.5);border-radius:22px;padding-bottom:7px}body{padding-bottom:110px!important}}@media(max-width:699px){body{padding-bottom:calc(116px + env(safe-area-inset-bottom))!important} .sidebar-scroll{padding-bottom:calc(116px + env(safe-area-inset-bottom))!important}#rh-bottom-nav{width:calc(100% - 20px);height:67px;padding-left:8px;padding-right:8px;border-radius:20px 20px 0 0}#rh-bottom-nav a{height:50px;font-size:9px}#rh-bottom-nav a .rh-nav-icon{width:24px;height:24px;display:grid;place-items:center;font-size:20px;line-height:1}#rh-bottom-nav a .rh-nav-icon i{font-size:20px;line-height:1}#rh-bottom-nav a.rh-nav-play{height:50px;margin-top:0}#rh-bottom-nav a.rh-nav-play .rh-nav-icon{width:24px;height:24px;font-size:20px;background:none;border:0;box-shadow:none}}';
    style.textContent += '#rh-global-player-bar{flex-wrap:nowrap}#rh-global-player-bar .rh-gpb-account{display:flex;align-items:center;gap:9px;min-width:0;flex:0 1 auto}#rh-global-player-bar .rh-mode-switch{display:flex;flex:0 0 auto;align-items:center;padding:3px;border:1px solid rgba(148,163,184,.28);border-radius:999px;background:#0c1320;gap:2px}#rh-global-player-bar .rh-mode-switch button{padding:7px 9px;border-radius:999px;color:#94a3b8;font-size:10px;font-weight:800;line-height:1;white-space:nowrap}#rh-global-player-bar .rh-mode-switch button.active{background:rgba(34,211,238,.16);color:#67e8f9;box-shadow:inset 0 0 0 1px rgba(34,211,238,.3)}#rh-global-player-bar .rh-mode-switch button:last-child.active{background:rgba(212,175,55,.16);color:#f5d061;box-shadow:inset 0 0 0 1px rgba(212,175,55,.35)}body.rh-player-preview .admin-only,body.rh-player-preview [data-admin-only="true"],body.rh-player-preview #sidebar-admin-link{display:none!important}@media(max-width:420px){#rh-global-player-bar{gap:5px}#rh-global-player-bar .rh-gpb-account{gap:5px}#rh-global-player-bar .rh-mode-switch button{padding:7px 7px;font-size:9px}#rh-global-player-bar .rh-gpb-stats{gap:3px}#rh-global-player-bar .rh-gpb-stats span{padding:6px 6px;font-size:10px}}';
    style.textContent += '#rh-global-player-bar .rh-gpb-brand{display:none!important}#rh-global-player-bar{min-height:76px!important;padding:8px clamp(16px,2.2vw,32px)!important;display:flex!important;align-items:center!important;gap:clamp(12px,2vw,28px)!important;background:linear-gradient(90deg,rgba(5,8,15,.99),rgba(10,15,25,.98) 55%,rgba(7,10,18,.99))!important;border-bottom:1px solid rgba(212,175,55,.32)!important}#rh-global-player-bar .rh-gpb-brand{display:flex;align-items:center;justify-content:center;flex:0 0 auto;width:154px;height:58px;padding:2px 8px;border-right:1px solid rgba(212,175,55,.2)}#rh-global-player-bar .rh-gpb-brand img{display:block;width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 0 9px rgba(212,175,55,.2))}#rh-global-player-bar .rh-gpb-account{display:flex;align-items:center;gap:10px;min-width:0;flex:1}#rh-global-player-bar .rh-gpb-stats{margin-left:auto}#sidebar{top:76px!important;height:calc(100dvh - 76px)!important;max-height:calc(100dvh - 76px)!important}#sidebar-overlay{top:76px!important}#sidebar>div:first-child:has(.rh-sidebar-brand){display:none!important}@media(max-width:1023px){#rh-global-player-bar .rh-gpb-brand{width:116px;height:48px;padding:1px 5px}#rh-global-player-bar{min-height:62px!important;padding:6px 9px!important;gap:7px!important}#sidebar{top:62px!important;height:calc(100dvh - 62px)!important;max-height:calc(100dvh - 62px)!important}#sidebar-overlay{top:62px!important}}@media(max-width:420px){#rh-global-player-bar .rh-gpb-brand{width:84px;height:42px;padding:0 3px;border-right:0}#rh-global-player-bar .rh-gpb-profile{gap:6px}#rh-global-player-bar .rh-gpb-avatar{width:36px;height:36px;flex-basis:36px}#rh-global-player-bar .rh-gpb-stats span{padding:5px 6px;font-size:9px}#rh-global-player-bar .rh-gpb-stats{gap:3px}}@media(max-width:1023px){#rh-global-player-bar{width:100%!important;max-width:100vw!important;min-width:0!important;box-sizing:border-box!important;overflow:hidden!important;gap:8px!important;padding:7px 9px!important}#rh-global-player-bar .rh-gpb-brand{width:76px!important;height:52px!important;flex:0 0 76px!important;padding:0 4px!important}#rh-global-player-bar .rh-gpb-account{flex:1 1 0!important;min-width:0!important;gap:6px!important}#rh-global-player-bar .rh-gpb-profile{min-width:0!important;gap:6px!important}#rh-global-player-bar .rh-gpb-avatar{width:44px!important;height:44px!important;flex:0 0 44px!important;object-fit:cover!important}#rh-global-player-bar .rh-gpb-identity{min-width:0!important}#rh-global-player-bar .rh-gpb-identity strong{font-size:12px!important;max-width:78px!important;overflow:hidden!important;text-overflow:ellipsis!important}#rh-global-player-bar .rh-gpb-stats{flex:0 1 auto!important;min-width:0!important;gap:3px!important;margin-left:auto!important}#rh-global-player-bar .rh-gpb-stats span{padding:5px 6px!important;font-size:9px!important;gap:3px!important}}@media(max-width:520px){#rh-global-player-bar .rh-gpb-brand{width:62px!important;flex-basis:62px!important;height:46px!important}#rh-global-player-bar .rh-gpb-avatar{width:40px!important;height:40px!important;flex-basis:40px!important}#rh-global-player-bar .rh-gpb-identity strong{max-width:58px!important;font-size:11px!important}#rh-global-player-bar .rh-gpb-stats span{padding:4px 5px!important;font-size:8px!important}}body.pvp-duel-active #rh-global-player-bar{display:none!important}';
    style.textContent += '@media(min-width:1024px){#rh-bottom-nav{display:none!important}body.rh-has-bottom-nav{padding-top:76px!important;padding-bottom:0!important}#rh-global-player-bar{top:0!important}body{padding-top:76px!important;padding-bottom:0!important}}';
    style.textContent += '@media(max-width:640px){#rh-global-player-bar{min-height:74px!important;height:auto!important;padding:7px 9px!important;gap:7px!important;align-items:center!important}#rh-global-player-bar .rh-gpb-brand{width:78px!important;height:58px!important;flex:0 0 78px!important;padding:0 6px!important;border-right:1px solid rgba(212,175,55,.2)!important}#rh-global-player-bar .rh-gpb-account{flex:1 1 auto!important;min-width:0!important;gap:7px!important}#rh-global-player-bar .rh-gpb-profile{gap:7px!important;min-width:0!important}#rh-global-player-bar .rh-gpb-avatar{width:48px!important;height:48px!important;flex:0 0 48px!important;aspect-ratio:1/1!important;object-fit:cover!important;border-radius:8px!important;border:1px solid rgba(212,175,55,.58)!important}#rh-global-player-bar .rh-gpb-identity{gap:3px!important}#rh-global-player-bar .rh-gpb-identity strong{font-size:12px!important;line-height:1.15!important;max-width:74px!important}#rh-global-player-bar .rh-gpb-identity small{font-size:9px!important;line-height:1.1!important}#rh-global-player-bar .rh-gpb-stats{flex:0 0 auto!important;gap:3px!important;margin-left:0!important}#rh-global-player-bar .rh-gpb-stats span{min-width:29px!important;justify-content:center!important;gap:3px!important;padding:6px 5px!important;font-size:9px!important;line-height:1!important;border-radius:999px!important}#rh-notifications-button{width:32px!important;height:32px!important;flex:0 0 32px!important;margin-left:1px!important}}@media(max-width:390px){#rh-global-player-bar{gap:5px!important;padding-left:7px!important;padding-right:7px!important}#rh-global-player-bar .rh-gpb-brand{width:65px!important;flex-basis:65px!important;height:52px!important;padding:0 3px!important}#rh-global-player-bar .rh-gpb-avatar{width:43px!important;height:43px!important;flex-basis:43px!important}#rh-global-player-bar .rh-gpb-profile{gap:5px!important}#rh-global-player-bar .rh-gpb-identity strong{font-size:11px!important;max-width:62px!important}#rh-global-player-bar .rh-gpb-stats{gap:2px!important}#rh-global-player-bar .rh-gpb-stats span{min-width:26px!important;padding:5px 4px!important;font-size:8px!important}#rh-notifications-button{width:29px!important;height:29px!important;flex-basis:29px!important}}@media(max-width:340px){#rh-global-player-bar .rh-gpb-brand{width:54px!important;flex-basis:54px!important}#rh-global-player-bar .rh-gpb-avatar{width:39px!important;height:39px!important;flex-basis:39px!important}#rh-global-player-bar .rh-gpb-stats span{min-width:23px!important;padding:5px 3px!important;font-size:7px!important}#rh-notifications-button{width:26px!important;height:26px!important;flex-basis:26px!important}}';
    // Navegação responsiva correta: sidebar fixa no PC; barra inferior fixa no celular; cabeçalho fixo em ambos.
    style.textContent += '#rh-global-player-bar{position:fixed!important;top:0!important;left:0!important;right:0!important;z-index:10030!important}#sidebar-overlay,#rank-mobile-menu,#rank-sidebar-toggle,#rh-sidebar-reopen,.rh-sidebar-toggle,button[onclick="toggleSidebar()"]{display:none!important;visibility:hidden!important;pointer-events:none!important}#rh-bottom-nav{display:none!important}body:has(#sidebar){min-height:100dvh!important;overflow-x:hidden!important}body:has(#sidebar)>.flex-1{margin-left:256px!important;width:calc(100% - 256px)!important;max-width:none!important}body:has(#sidebar) #sidebar{display:flex!important;position:fixed!important;top:76px!important;left:0!important;bottom:0!important;width:256px!important;height:calc(100dvh - 76px)!important;max-height:none!important;z-index:100!important;transform:none!important;visibility:visible!important;overflow:hidden!important}body:has(#sidebar) #sidebar>nav{min-height:0!important;flex:1!important;overflow-y:auto!important}#rh-quick-menu{top:84px!important;bottom:auto!important;right:28px!important;max-height:calc(100dvh - 170px)!important}@media(max-width:1023px){body:has(#sidebar)>.flex-1{margin-left:0!important;width:100%!important;max-width:100%!important}body:has(#sidebar) #sidebar{display:none!important;visibility:hidden!important;pointer-events:none!important}#rh-bottom-nav{display:grid!important;position:fixed!important;left:50%!important;right:auto!important;top:auto!important;bottom:0!important;transform:translateX(-50%)!important;z-index:10020!important;width:min(calc(100% - 20px),760px)!important;max-width:760px!important;height:76px!important;grid-template-columns:repeat(6,minmax(0,1fr))!important;justify-content:stretch!important;border:1px solid rgba(71,85,105,.55)!important;border-bottom:0!important;border-radius:22px 22px 0 0!important;background:rgba(5,12,23,.97)!important;box-shadow:0 -12px 35px rgba(0,0,0,.42)!important;padding:7px 12px calc(7px + env(safe-area-inset-bottom))!important;box-sizing:border-box!important}#rh-bottom-nav:before{content:"RARE HUNTER"!important;position:absolute!important;left:18px!important;top:-27px!important;font:800 11px Georgia,serif!important;letter-spacing:.14em!important;color:#f2cf68!important;pointer-events:none!important}#rh-bottom-nav a{min-width:0!important;justify-content:center!important;flex-direction:column!important;gap:4px!important;font-size:10px!important;padding:0 4px!important}body.rh-has-bottom-nav{padding-bottom:calc(100px + env(safe-area-inset-bottom))!important}#rh-quick-menu{top:auto!important;bottom:calc(84px + env(safe-area-inset-bottom))!important;right:max(10px,calc((100vw - 760px)/2))!important;max-height:calc(100dvh - 170px - env(safe-area-inset-bottom))!important}}@media(max-width:640px){#rh-bottom-nav{width:calc(100% - 16px)!important;height:68px!important;padding:6px 6px calc(6px + env(safe-area-inset-bottom))!important;border-radius:18px 18px 0 0!important}#rh-bottom-nav:before{display:none!important}#rh-bottom-nav a{height:52px!important;font-size:9px!important}}@media(min-width:641px) and (max-width:1023px){#rh-bottom-nav{bottom:12px!important;border:1px solid rgba(71,85,105,.55)!important;border-radius:20px!important;padding-bottom:7px!important}}@media(min-width:1024px){#rh-bottom-nav{display:none!important}body.rh-has-bottom-nav{padding-bottom:0!important}}';
    document.head.appendChild(style);
    // Reaplica a folha única de navegação por último: estilos antigos do perfil não podem sobrescrever as barras.
    const navigationLayoutStyle = document.getElementById('rh-navigation-layout-style');
    if (navigationLayoutStyle) document.head.appendChild(navigationLayoutStyle);
    const host = document.querySelector('body > div.flex-1.flex.flex-col.min-w-0, body > div.flex-1.flex.flex-col.lg\\:flex-row.min-w-0, body > div.flex-1.flex.flex-col');
    if (host) host.insertBefore(bar, host.firstChild);
    else document.body.insertBefore(bar, document.body.firstChild);
    document.getElementById('rh-global-player-fallback')?.remove();
    // Carrega os cosméticos em todas as páginas autenticadas, inclusive no duelo.
    if (!window.__rhSupporterCosmeticsLoader && !window.RH_SUPPORTER_COSMETICS) {
      window.__rhSupporterCosmeticsLoader = true;
      loadScript('../basededados/supporter-cosmetics.js?v=20261229-global-frame')
        .catch(error => console.warn('[Rare Hunter] Não foi possível carregar a moldura global:', error));
    }
    // Mantém o conteúdo abaixo da barra global, usando sua altura real em cada tela.
    // Isso evita sobreposição em páginas com cabeçalhos e estruturas diferentes.
    const syncGlobalLayout = () => {
      const duelActive = document.body.classList.contains('pvp-duel-active') || document.body.classList.contains('rh-duel');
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
        const canBypassLocks = () => false; // Todas as páginas respeitam os bloqueios definidos no controle administrativo.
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
    if (!document.getElementById('rh-global-player-bar') && !document.getElementById('rh-global-player-fallback')) {
      // Placeholder neutro: nunca leia nome, avatar ou números de uma sessão antiga.
      const header = document.createElement('header');
      header.id = 'rh-global-player-fallback';
      header.textContent = 'RARE HUNTER';
      document.body.insertBefore(header, document.body.firstChild);
    }
  }

})();
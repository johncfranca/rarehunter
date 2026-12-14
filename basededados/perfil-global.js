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
    return await window.RHAuth.syncLegacySession(data.session.user);
  }
  async function init() {
    if (document.getElementById('rh-global-player-bar')) return;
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
    const username = String(user.username || '');
    if (!username) { location.replace('../index.html'); return; }
    const account = read(ACCOUNT_PREFIX + username.toLowerCase()) || {};
    const decks = Array.isArray(account.decks) ? account.decks : [];
    const activeDeck = decks.find(d => d.id === account.activeDeckId) || null;
    const deckName = activeDeck ? activeDeck.name : 'Nenhum deck ativo';
    const deckCount = activeDeck && Array.isArray(activeDeck.cards) ? activeDeck.cards.length : 0;
    const displayName = profile.displayName || username;
    const clan = profile.clanTag ? '[' + String(profile.clanTag).toUpperCase() + '] ' : '';
    const score = Number(profile.totalScore ?? user.score ?? 0);
    const stars = Number(user.starChips ?? 0);
    const level = Number(profile.level ?? user.level ?? 1);
    const bar = document.createElement('header');
    bar.id = 'rh-global-player-bar';
    bar.innerHTML = '<a class="rh-gpb-profile" href="perfil.html" title="Abrir perfil"><img class="rh-gpb-avatar" src="' + (profile.avatarUrl || user.avatarUrl || DEFAULT_AVATAR) + '" alt="Avatar"><span class="rh-gpb-identity"><strong>' + clan + displayName + '</strong><small><span class="rh-gpb-role">' + (user.role || 'Duelista') + '</span><span class="rh-gpb-deck">Deck Ativo: ' + deckName + ' (' + deckCount + '/40)</span></small></span></a><div class="rh-gpb-stats"><span title="Nível"><i class="fa-solid fa-shield-halved"></i> ' + level + '</span><span title="Score"><i class="fa-solid fa-crown"></i> ' + score.toLocaleString('pt-BR') + '</span><span title="Star Chips"><i class="fa-solid fa-star"></i> ' + stars.toLocaleString('pt-BR') + '</span></div>';
    const style = document.createElement('style');
    style.id = 'rh-global-player-style';
    style.textContent = 'h1{font-size:clamp(1.15rem,2vw,1.55rem)!important;line-height:1.2!important;letter-spacing:.015em}h2{font-size:clamp(1.02rem,1.7vw,1.3rem)!important;line-height:1.25!important}h3{font-size:clamp(.92rem,1.4vw,1.12rem)!important;line-height:1.3!important}#rh-global-player-bar{position:sticky;top:0;z-index:35;display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;padding:10px clamp(12px,2vw,24px);background:rgba(5,8,15,.96);border-bottom:1px solid rgba(212,175,55,.22);backdrop-filter:blur(14px);color:#e5e7eb;box-sizing:border-box}#rh-global-player-bar .rh-gpb-profile{display:flex;align-items:center;gap:11px;min-width:0;text-decoration:none;color:inherit}#rh-global-player-bar .rh-gpb-avatar{width:54px;height:54px;flex:0 0 54px;border-radius:15px;object-fit:cover;border:1px solid rgba(212,175,55,.45);background:#111827}#rh-global-player-bar .rh-gpb-identity{display:flex;flex-direction:column;min-width:0;gap:3px}#rh-global-player-bar .rh-gpb-identity strong{font-size:clamp(14px,1.5vw,21px);font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#rh-global-player-bar .rh-gpb-identity small{display:flex;flex-direction:column;gap:2px;color:#94a3b8;font-size:12px}#rh-global-player-bar .rh-gpb-role{color:#e8c75b}#rh-global-player-bar .rh-gpb-deck{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:42vw}#rh-global-player-bar .rh-gpb-stats{display:flex;align-items:center;gap:8px;flex:0 0 auto}#rh-global-player-bar .rh-gpb-stats span{display:flex;align-items:center;gap:7px;padding:9px 13px;border:1px solid #263244;border-radius:999px;background:#0c1320;font-size:clamp(12px,1.4vw,18px);font-weight:800;white-space:nowrap}#rh-global-player-bar .rh-gpb-stats span:nth-child(1) i,#rh-global-player-bar .rh-gpb-stats span:nth-child(2) i{color:#f5d061}#rh-global-player-bar .rh-gpb-stats span:nth-child(3) i{color:#fbbf24}@media(max-width:640px){#rh-global-player-bar{gap:6px;padding:8px 10px}#rh-global-player-bar .rh-gpb-avatar{width:42px;height:42px;flex-basis:42px;border-radius:12px}#rh-global-player-bar .rh-gpb-identity strong{font-size:13px}#rh-global-player-bar .rh-gpb-identity small{font-size:9px}#rh-global-player-bar .rh-gpb-deck{max-width:35vw}#rh-global-player-bar .rh-gpb-stats{gap:4px}#rh-global-player-bar .rh-gpb-stats span{padding:7px 8px;font-size:11px;gap:4px}}';

    style.textContent += '#sidebar{z-index:100!important}#sidebar-overlay{z-index:95!important}header button[onclick="toggleSidebar()"]{display:none!important}';
    style.textContent += '#rh-bottom-nav{position:fixed;left:50%;bottom:0;transform:translateX(-50%);z-index:90;width:min(100%,760px);height:76px;padding:7px 12px calc(7px + env(safe-area-inset-bottom));display:grid;grid-template-columns:repeat(5,minmax(0,1fr));align-items:center;gap:5px;background:rgba(5,12,23,.94);border:1px solid rgba(71,85,105,.45);border-bottom:0;border-radius:22px 22px 0 0;box-shadow:0 -12px 35px rgba(0,0,0,.42);backdrop-filter:blur(18px);box-sizing:content-box}#rh-bottom-nav a{height:55px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;color:#94a3b8;text-decoration:none;font:600 10px Inter,Arial,sans-serif;letter-spacing:.02em;border-radius:14px;transition:color .18s,background .18s}#rh-bottom-nav a .rh-nav-icon{font-size:21px;line-height:1}#rh-bottom-nav a.active{color:#25d9ed;background:rgba(6,182,212,.08)}#rh-bottom-nav a.rh-nav-play{height:66px;margin-top:-25px;color:#07111b}#rh-bottom-nav a.rh-nav-play .rh-nav-icon{width:58px;height:58px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(145deg,#26e3ef,#00a9cf);border:5px solid rgba(5,12,23,.95);box-shadow:0 0 22px rgba(0,210,235,.35);font-size:26px}#rh-bottom-nav a.rh-nav-play span:last-child{color:#25d9ed;margin-top:-1px}@media(min-width:700px){#rh-bottom-nav{bottom:14px;border:1px solid rgba(71,85,105,.5);border-radius:22px;padding-bottom:7px}body{padding-bottom:110px!important}}@media(max-width:699px){body{padding-bottom:calc(116px + env(safe-area-inset-bottom))!important} .sidebar-scroll{padding-bottom:calc(116px + env(safe-area-inset-bottom))!important}#rh-bottom-nav{width:calc(100% - 20px);height:67px;padding-left:8px;padding-right:8px;border-radius:20px 20px 0 0}#rh-bottom-nav a{height:50px;font-size:9px}#rh-bottom-nav a .rh-nav-icon{font-size:19px}#rh-bottom-nav a.rh-nav-play{height:62px;margin-top:-23px}#rh-bottom-nav a.rh-nav-play .rh-nav-icon{width:54px;height:54px;font-size:24px}}';
    document.head.appendChild(style);
    const host = document.querySelector('body > div.flex-1.flex.flex-col.min-w-0, body > div.flex-1.flex.flex-col.lg\\:flex-row.min-w-0, body > div.flex-1.flex.flex-col');
    if (host) host.insertBefore(bar, host.firstChild); else document.body.insertBefore(bar, document.body.firstChild);
    const avatar = bar.querySelector('img');
    avatar.addEventListener('error', () => { avatar.src = DEFAULT_AVATAR; }, { once: true });
    const nav = document.createElement('nav');
    nav.id = 'rh-bottom-nav';
    nav.style.display = 'grid';
    nav.style.visibility = 'visible';
    nav.setAttribute('aria-label', 'Navegação principal');
    // Padroniza a marca em todas as páginas sem alterar chaves internas de armazenamento.
    document.title = document.title.replace(/YGO\s+Rare\s+Hunter|YGO\s+RARE\s+HUNTER|YGO\s+FM/gi, 'RARE HUNTER TCG');
    document.querySelectorAll('h1, h2, .brand-title, .site-brand').forEach(el => {
      const label = (el.textContent || '').trim();
      if (/^YGO\s+RARE\s+HUNTER$/i.test(label) || /^YGO\s+FM$/i.test(label)) el.textContent = 'RARE HUNTER TCG';
    });
    const currentFile = (location.pathname.split('/').pop() || 'home.html').toLowerCase();
    const navItems = [
      { file: 'home.html', label: 'Home', icon: '⌂' },
      { file: 'decks.html', label: 'Deck', icon: '▤' },
      { file: 'ranqueada.html', label: 'Jogar', icon: '⚔', play: true },
      { file: 'loja.html', label: 'Loja', icon: '♜' },
      { file: '#menu', label: 'Menu', icon: '☰', menu: true }
    ];
    nav.innerHTML = navItems.map(item => '<a href="' + item.file + '" class="' + (item.file === currentFile ? 'active ' : '') + (item.play ? 'rh-nav-play ' : '') + (item.menu ? 'rh-nav-menu' : '') + '" ' + (item.file === currentFile ? 'aria-current="page"' : '') + '><span class="rh-nav-icon" aria-hidden="true">' + item.icon + '</span><span>' + item.label + '</span></a>').join('');
    const menuLink = nav.querySelector('.rh-nav-menu');
    if (menuLink) menuLink.addEventListener('click', event => { event.preventDefault(); if (typeof window.toggleSidebar === 'function') window.toggleSidebar(); else { const sidebar = document.getElementById('sidebar'); const overlay = document.getElementById('sidebar-overlay'); if (sidebar) sidebar.classList.toggle('-translate-x-full'); if (overlay) overlay.classList.toggle('hidden'); } });
    document.body.appendChild(nav);
    nav.style.display = 'grid';
    document.body.classList.add('rh-has-bottom-nav');

    window.addEventListener('storage', () => location.reload());
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
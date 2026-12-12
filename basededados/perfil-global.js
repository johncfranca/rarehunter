(function () {
  'use strict';
  const SESSION_KEY = 'ygo_rh_active_session';
  const PROFILE_KEY = 'ygo_rh_duelist_profile_v1';
  const ACCOUNT_PREFIX = 'ygo_rh_account_data_';
  const DEFAULT_AVATAR = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="22" fill="#131929"/><circle cx="60" cy="45" r="21" fill="#d4af37" fill-opacity=".35" stroke="#f5d061" stroke-width="2"/><path d="M22 108 C28 82 44 74 60 74 C76 74 92 82 98 108Z" fill="#d4af37" fill-opacity=".25" stroke="#f5d061" stroke-width="2"/></svg>');
  function read(key) { try { return JSON.parse(localStorage.getItem(key) || sessionStorage.getItem(key) || 'null'); } catch (_) { return null; } }
  function init() {
    if (document.getElementById('rh-global-player-bar')) return;
    const user = read(SESSION_KEY) || { username: 'admin', role: 'Duelista', score: 9999, starChips: 500 };
    const profile = read(PROFILE_KEY) || {};
    const username = String(user.username || 'admin');
    const account = read(ACCOUNT_PREFIX + username.toLowerCase()) || {};
    const decks = Array.isArray(account.decks) ? account.decks : [];
    const activeDeck = decks.find(d => d.id === account.activeDeckId) || null;
    const deckName = activeDeck ? activeDeck.name : 'Nenhum deck ativo';
    const deckCount = activeDeck && Array.isArray(activeDeck.cards) ? activeDeck.cards.length : 0;
    const displayName = profile.displayName || username;
    const clan = profile.clanTag ? '[' + String(profile.clanTag).toUpperCase() + '] ' : '';
    const score = Number(profile.totalScore ?? user.score ?? 9999);
    const stars = Number(user.starChips ?? 500);
    const level = Number(profile.level ?? user.level ?? 1);
    const bar = document.createElement('header');
    bar.id = 'rh-global-player-bar';
    bar.innerHTML = '<a class="rh-gpb-profile" href="perfil.html" title="Abrir perfil"><img class="rh-gpb-avatar" src="' + (profile.avatarUrl || user.avatarUrl || DEFAULT_AVATAR) + '" alt="Avatar"><span class="rh-gpb-identity"><strong>' + clan + displayName + '</strong><small><span class="rh-gpb-role">' + (user.role || 'Duelista') + '</span><span class="rh-gpb-deck">Deck Ativo: ' + deckName + ' (' + deckCount + '/40)</span></small></span></a><div class="rh-gpb-stats"><span title="Nível"><i class="fa-solid fa-shield-halved"></i> ' + level + '</span><span title="Score"><i class="fa-solid fa-crown"></i> ' + score.toLocaleString('pt-BR') + '</span><span title="Star Chips"><i class="fa-solid fa-star"></i> ' + stars.toLocaleString('pt-BR') + '</span></div>';
    const style = document.createElement('style');
    style.id = 'rh-global-player-style';
    style.textContent = 'h1{font-size:clamp(1.15rem,2vw,1.55rem)!important;line-height:1.2!important;letter-spacing:.015em}h2{font-size:clamp(1.02rem,1.7vw,1.3rem)!important;line-height:1.25!important}h3{font-size:clamp(.92rem,1.4vw,1.12rem)!important;line-height:1.3!important}#rh-global-player-bar{position:sticky;top:0;z-index:35;display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;padding:10px clamp(12px,2vw,24px);background:rgba(5,8,15,.96);border-bottom:1px solid rgba(212,175,55,.22);backdrop-filter:blur(14px);color:#e5e7eb;box-sizing:border-box}#rh-global-player-bar .rh-gpb-profile{display:flex;align-items:center;gap:11px;min-width:0;text-decoration:none;color:inherit}#rh-global-player-bar .rh-gpb-avatar{width:54px;height:54px;flex:0 0 54px;border-radius:15px;object-fit:cover;border:1px solid rgba(212,175,55,.45);background:#111827}#rh-global-player-bar .rh-gpb-identity{display:flex;flex-direction:column;min-width:0;gap:3px}#rh-global-player-bar .rh-gpb-identity strong{font-size:clamp(14px,1.5vw,21px);font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#rh-global-player-bar .rh-gpb-identity small{display:flex;flex-direction:column;gap:2px;color:#94a3b8;font-size:12px}#rh-global-player-bar .rh-gpb-role{color:#e8c75b}#rh-global-player-bar .rh-gpb-deck{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:42vw}#rh-global-player-bar .rh-gpb-stats{display:flex;align-items:center;gap:8px;flex:0 0 auto}#rh-global-player-bar .rh-gpb-stats span{display:flex;align-items:center;gap:7px;padding:9px 13px;border:1px solid #263244;border-radius:999px;background:#0c1320;font-size:clamp(12px,1.4vw,18px);font-weight:800;white-space:nowrap}#rh-global-player-bar .rh-gpb-stats span:nth-child(1) i,#rh-global-player-bar .rh-gpb-stats span:nth-child(2) i{color:#f5d061}#rh-global-player-bar .rh-gpb-stats span:nth-child(3) i{color:#fbbf24}@media(max-width:640px){#rh-global-player-bar{gap:6px;padding:8px 10px}#rh-global-player-bar .rh-gpb-avatar{width:42px;height:42px;flex-basis:42px;border-radius:12px}#rh-global-player-bar .rh-gpb-identity strong{font-size:13px}#rh-global-player-bar .rh-gpb-identity small{font-size:9px}#rh-global-player-bar .rh-gpb-deck{max-width:35vw}#rh-global-player-bar .rh-gpb-stats{gap:4px}#rh-global-player-bar .rh-gpb-stats span{padding:7px 8px;font-size:11px;gap:4px}}';
    document.head.appendChild(style);
    const host = document.querySelector('body > div.flex-1.flex.flex-col.min-w-0, body > div.flex-1.flex.flex-col.lg\\:flex-row.min-w-0, body > div.flex-1.flex.flex-col');
    if (host) host.insertBefore(bar, host.firstChild); else document.body.insertBefore(bar, document.body.firstChild);
    const avatar = bar.querySelector('img');
    avatar.addEventListener('error', () => { avatar.src = DEFAULT_AVATAR; }, { once: true });
    window.addEventListener('storage', () => location.reload());
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
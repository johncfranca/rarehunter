(()=> {
  if (window.__RH_SUPPORTER_COSMETICS_ACTIVE) return;
  window.__RH_SUPPORTER_COSMETICS_ACTIVE = true;
  const ITEMS = [
    { code: 'supporter_avatar_frame', name: 'Moldura Dourada', description: 'Moldura exclusiva para a foto do perfil.', icon: 'fa-crown' },
    { code: 'supporter_card_sleeve', name: 'Card Sleeve do Apoiador', description: 'Verso especial dourado para suas cartas nos duelos.', icon: 'fa-layer-group' }
  ];
  const state = { activePass: false, expiresAt: null, items: [], loading: true };
  window.RH_SUPPORTER_COSMETICS = state;
  const supabaseReady = window.RH_SUPABASE_READY || Promise.resolve();
  const applyFrame = () => {
    const equipped = state.activePass && state.items.some(x => x.item_code === 'supporter_avatar_frame' && x.equipped);
    const frame = document.getElementById('profile-avatar-frame');
    if (frame) {
      frame.classList.toggle('rh-supporter-frame-equipped', false);
      const wrap = frame.parentElement;
      let art = wrap?.querySelector(':scope > .rh-supporter-frame-art');
      if (equipped && wrap) {
        if (!art) {
          art = document.createElement('img');
          art.className = 'rh-supporter-frame-art';
          art.src = '../basededados/supporter-frame.png';
          art.alt = '';
          art.setAttribute('aria-hidden','true');
          wrap.appendChild(art);
        }
        art.hidden = false;
      } else if (art) art.hidden = true;
    }
    // A mesma moldura equipada acompanha o avatar da barra global e os retratos do duelo.
    const sharedTargets = [
      document.querySelector('#rh-global-player-bar .rh-gpb-avatar-wrap'),
      document.getElementById('playerAvatar'),
      document.getElementById('enemyAvatar')
    ].filter(Boolean);
    sharedTargets.forEach(wrap => {
      let art = wrap.querySelector(':scope > .rh-supporter-frame-art');
      if (equipped && !art) {
        art = document.createElement('img');
        art.className = 'rh-supporter-frame-art';
        art.src = (wrap.id === 'playerAvatar' || wrap.id === 'enemyAvatar')
          ? '../basededados/supporter-frame.png'
          : '../basededados/supporter-frame.png';
        art.alt = '';
        art.setAttribute('aria-hidden','true');
        wrap.appendChild(art);
      }
      if (art) art.hidden = !equipped;
      wrap.classList.toggle('rh-supporter-frame-equipped', !!equipped);
    });
    const name = document.getElementById('profile-display-name');
    if (name) {
      let crown = document.getElementById('rh-supporter-name-crown');
      if (!crown) {
        crown = document.createElement('span');
        crown.id = 'rh-supporter-name-crown';
        crown.className = 'rh-supporter-name-crown';
        crown.innerHTML = '<i class="fa-solid fa-crown"></i>';
        crown.title = 'Passe do Apoiador ativo';
        crown.setAttribute('aria-label', 'Passe do Apoiador ativo');
        name.insertAdjacentElement('beforebegin', crown);
      }
      crown.hidden = !state.activePass;
    }
  };
  const applySleeve = node => {
    if (!node) return;
    const img = node.matches?.('img.card-img-layer') ? node : node.querySelector?.('img.card-img-layer');
    if (!img) return;
    if (!img.dataset.rhOriginalBack) img.dataset.rhOriginalBack = img.getAttribute('src') || '';
    const equipped = state.activePass && state.items.some(x => x.item_code === 'supporter_card_sleeve' && x.equipped);
    img.classList.toggle('rh-supporter-sleeve-equipped', !!equipped);
    const sleeveUrl = new URL('../basededados/supporter-sleeve.png', document.baseURI).href;
    const original = img.dataset.rhOriginalBack;
    const desired = equipped ? sleeveUrl : original;
    if (desired && img.src !== desired) img.src = desired;
  };
  window.RH_APPLY_SUPPORTER_SLEEVE = applySleeve;
  const applyAllSleeves = () => document.querySelectorAll('.rh-player-back-container').forEach(applySleeve);
  async function load() {
    await supabaseReady;
    if (!window.RH_SUPABASE) return;
    const { data: { session } } = await window.RH_SUPABASE.auth.getSession();
    if (!session?.user) return;
    const now = new Date().toISOString();
    const { data: pass, error: passError } = await window.RH_SUPABASE.from('player_passes')
      .select('expires_at').eq('user_id', session.user.id).eq('status', 'active').gt('expires_at', now)
      .order('expires_at', { ascending: false }).limit(1).maybeSingle();
    if (passError) throw passError;
    state.activePass = !!pass;
    state.expiresAt = pass?.expires_at || null;
    const { data: items, error } = await window.RH_SUPABASE.from('player_supporter_cosmetics')
      .select('item_code,equipped,acquired_at').eq('user_id', session.user.id);
    if (error) throw error;
    state.items = items || [];
    state.loading = false;
    applyFrame();
    if (!window.__rhSupporterFrameObserver && document.body) {
      window.__rhSupporterFrameObserver = new MutationObserver(() => {
        if (document.getElementById('playerAvatar') || document.getElementById('enemyAvatar')) applyFrame();
      });
      window.__rhSupporterFrameObserver.observe(document.body, { childList: true, subtree: true });
    }
    document.dispatchEvent(new CustomEvent('rh-supporter-cosmetics-ready', { detail: state }));
    renderInventory();
  }
  function renderInventory() {
    const host = document.getElementById('inventory-view');
    if (!host || document.getElementById('rh-supporter-inventory')) return;
    const panel = document.createElement('section');
    panel.id = 'rh-supporter-inventory';
    panel.className = 'rh-supporter-inventory';
    panel.innerHTML = '<div class="rh-supporter-inventory-head"><div><div class="rh-supporter-eyebrow">INVENTÁRIO COSMÉTICO</div><h3>Itens do Apoiador</h3><p>Equipe seus itens exclusivos para personalizar o jogo.</p></div><span class="rh-supporter-inventory-icon"><i class="fa-solid fa-gem"></i></span></div><div class="rh-supporter-tabs"><button type="button" data-kind="frame" class="active">Molduras</button><button type="button" data-kind="sleeve">Card Sleeves</button></div><div class="rh-supporter-items"></div><div class="rh-supporter-expiry"></div>';
    host.innerHTML = '';
    host.appendChild(panel);
    const list = panel.querySelector('.rh-supporter-items');
    let activeKind = 'frame';
    const draw = () => {
    panel.querySelectorAll('.rh-supporter-tabs button').forEach(b => b.classList.toggle('active', b.dataset.kind === activeKind));
    if (!state.activePass) {
      list.innerHTML = '<div class="rh-supporter-empty">O inventário cosmético fica disponível enquanto seu Passe do Apoiador estiver ativo.</div>';
    } else {
      list.innerHTML = ITEMS.filter(item => activeKind === 'frame' ? item.code === 'supporter_avatar_frame' : item.code === 'supporter_card_sleeve').map(item => {
        const owned = state.items.find(x => x.item_code === item.code);
        return '<article class="rh-supporter-item"><div class="rh-supporter-item-preview '+(item.code === 'supporter_avatar_frame' ? 'rh-preview-frame' : 'rh-preview-sleeve')+'"><img src="../basededados/'+(item.code === 'supporter_avatar_frame' ? 'supporter-frame.png' : 'supporter-sleeve.png')+'" alt="Prévia de '+item.name+'"></div><div class="rh-supporter-item-copy"><strong>'+item.name+'</strong><span>'+item.description+'</span></div><button type="button" data-code="'+item.code+'" '+(!owned?'disabled':'')+'>'+ (owned?.equipped ? 'Remover' : 'Equipar') +'</button></article>';
      }).join('');
      list.querySelectorAll('button[data-code]').forEach(button => button.addEventListener('click', () => toggleItem(button.dataset.code, button)));
    }
    panel.querySelector('.rh-supporter-expiry').textContent = state.expiresAt ? 'Passe válido até '+new Date(state.expiresAt).toLocaleDateString('pt-BR') : '';
    };
    panel.querySelectorAll('.rh-supporter-tabs button').forEach(button => button.addEventListener('click', () => { activeKind = button.dataset.kind; draw(); }));
    draw();
  }
  async function toggleItem(code, button) {
    if (!state.activePass || !ITEMS.some(x => x.code === code)) return;
    const item = state.items.find(x => x.item_code === code);
    if (!item) return;
    const next = !item.equipped;
    button.disabled = true;
    button.textContent = 'Salvando...';
    const { data, error } = await window.RH_SUPABASE.from('player_supporter_cosmetics')
      .update({ equipped: next, updated_at: new Date().toISOString() })
      .eq('user_id', (await window.RH_SUPABASE.auth.getUser()).data.user.id)
      .eq('item_code', code).select('item_code,equipped,acquired_at').maybeSingle();
    if (error || !data) {
      button.disabled = false; button.textContent = item.equipped ? 'Remover' : 'Equipar';
      alert(error?.message || 'Não foi possível atualizar o cosmético.');
      return;
    }
    state.items = state.items.map(x => x.item_code === code ? data : x);
    applyFrame();
    applyAllSleeves();
    renderInventory();
    document.dispatchEvent(new CustomEvent('rh-supporter-cosmetics-changed', { detail: state }));
  }
  const css = document.createElement('style');
  css.textContent = `
    .rh-supporter-name-crown{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;margin:0 0 0 0;color:#f5d061;font-size:16px;line-height:1;filter:drop-shadow(0 1px 2px #d4af3755);vertical-align:middle;flex:0 0 18px}\n    .rh-supporter-name-crown[hidden]{display:none!important}\n    .rh-supporter-frame-art{position:absolute!important;z-index:20;top:-19px!important;left:-13px!important;right:-13px!important;bottom:-13px!important;width:calc(100% + 26px)!important;height:calc(100% + 32px)!important;max-width:none!important;object-fit:fill!important;pointer-events:none;border:0!important;border-radius:0!important;opacity:1!important}.rh-supporter-frame-art[hidden]{display:none!important}
    .rh-supporter-tabs{display:flex;gap:8px;margin:12px 0}.rh-supporter-tabs button{padding:9px 14px;border:1px solid #334155;border-radius:10px;color:#cbd5e1;font-size:11px;font-weight:800;background:#0b1220}.rh-supporter-tabs button.active{border-color:#d4af37;color:#f5d061;background:#d4af3718}\n    .rh-supporter-inventory{margin-top:12px;padding:15px;border-radius:16px;border:1px solid rgba(212,175,55,.24);background:linear-gradient(145deg,rgba(17,25,39,.97),rgba(9,14,24,.97))}
    .rh-supporter-inventory-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px}
    .rh-supporter-eyebrow{font-size:9px;letter-spacing:.16em;color:#d4af37;font-weight:800}
    .rh-supporter-inventory h3{font-size:16px;font-weight:800;color:#f8fafc;margin-top:3px}
    .rh-supporter-inventory-head p{font-size:10px;color:#94a3b8;margin-top:3px}
    .rh-supporter-inventory-icon,.rh-supporter-item-icon{display:grid;place-items:center;color:#f5d061;background:rgba(212,175,55,.12);border:1px solid rgba(212,175,55,.25);border-radius:12px;width:38px;height:38px;flex-shrink:0}
    .rh-supporter-items{display:grid;gap:8px}
    .rh-supporter-item{display:flex;align-items:center;gap:10px;padding:10px;border-radius:12px;background:rgba(3,7,18,.48);border:1px solid rgba(148,163,184,.12)}
    .rh-supporter-item-preview{width:72px;height:72px;flex:0 0 72px;display:grid;place-items:center;border-radius:12px;background:radial-gradient(circle,#1b2940,#080d18);overflow:hidden}.rh-supporter-item-preview img{width:100%;height:100%;object-fit:contain}.rh-preview-sleeve img{height:68px;width:auto}\n    .rh-supporter-item-copy{min-width:0;flex:1;display:flex;flex-direction:column;gap:3px}
    .rh-supporter-item-copy strong{font-size:12px;color:#f1f5f9}
    .rh-supporter-item-copy span{font-size:10px;line-height:1.35;color:#94a3b8}
    .rh-supporter-item button{padding:7px 10px;border-radius:8px;background:rgba(212,175,55,.14);border:1px solid rgba(212,175,55,.45);color:#f5d061;font-size:10px;font-weight:800;white-space:nowrap}
    .rh-supporter-item button:disabled{opacity:.5}
    .rh-supporter-empty{padding:13px;border:1px dashed #475569;border-radius:10px;color:#94a3b8;font-size:11px}
    .rh-supporter-expiry{font-size:9px;color:#64748b;margin-top:10px}
    .rh-supporter-sleeve-equipped{outline:2px solid #d4af37!important;outline-offset:1px;box-shadow:0 0 8px #d4af3777,inset 0 0 0 2px #f5d061!important;border-radius:5px;position:relative}.rh-supporter-sleeve-equipped:after{content:'';position:absolute;inset:0;background:url('../basededados/supporter-sleeve.png') center/100% 100% no-repeat;opacity:.22;pointer-events:none;border-radius:5px}
    .rh-supporter-sleeve-equipped img.card-img-layer{filter:sepia(.18) saturate(1.18) contrast(1.04)}
  `;
  document.head.appendChild(css);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => load().catch(e => console.warn('[Rare Hunter] Cosméticos:', e)));
  else load().catch(e => console.warn('[Rare Hunter] Cosméticos:', e));
})();
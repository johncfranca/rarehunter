/* Rare Hunter — Supabase client (publishable key only). */
(function () {
  'use strict';

  const SUPABASE_URL = 'https://ynjeiwkjdadjbnazwvys.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_P09BYCkMPw90ApSH0zFPlQ_7ev5T8M_';
  const SYNC_CACHE_KEY = 'ygo_rh_sync_cache_v1';
  const SYNC_CACHE_TTL = 20000;

  let client = null;
  let syncInFlight = null;

  function loadFallbackSdk() {
    if (window.supabase && typeof window.supabase.createClient === 'function') return Promise.resolve();
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://unpkg.com/@supabase/supabase-js@2/dist/umd/supabase.js';
      script.async = true;
      script.onload = () => {
        if (window.supabase && typeof window.supabase.createClient === 'function') resolve();
        else reject(new Error('A biblioteca Supabase não disponibilizou createClient.'));
      };
      script.onerror = () => reject(new Error('Não foi possível carregar a biblioteca Supabase.'));
      document.head.appendChild(script);
    });
  }

  function createAuthHelpers() {
    return {
      async syncLegacySession(authUser, options = {}) {
        if (!authUser) return null;
        if (!options.forceRefresh) {
          try {
            const cached = JSON.parse(sessionStorage.getItem(SYNC_CACHE_KEY) || 'null');
            if (cached && cached.userId === authUser.id && Date.now() - cached.savedAt < SYNC_CACHE_TTL && cached.session) {
              return cached.session;
            }
          } catch (_) {}
          if (syncInFlight) {
            const pending = await syncInFlight;
            if (pending && pending.id === authUser.id) return pending;
          }
        }

        const syncTask = (async () => {
          const [
            { data: profileData, error: profileError },
            { data: progressData, error: progressError },
            { data: statsData, error: statsError }
          ] = await Promise.all([
            client.from('profiles').select('username, display_name, avatar_url, nickname_changed_at').eq('id', authUser.id).maybeSingle(),
            client.from('player_progress').select('level, score, star_chips').eq('user_id', authUser.id).maybeSingle(),
            client.from('player_stats').select('wins, losses, draws, total_duels, current_win_streak, best_win_streak').eq('user_id', authUser.id).maybeSingle()
          ]);
          if (profileError) throw profileError;
          if (progressError) throw progressError;
          if (statsError) throw statsError;

          let levelRewardAwards = [];
          const { data: rewardResult, error: rewardError } = await client.rpc('award_level_rewards');
          if (rewardError) console.warn('[Rare Hunter] Não foi possível verificar recompensas de nível:', rewardError);
          else if (Array.isArray(rewardResult?.awarded)) levelRewardAwards = rewardResult.awarded;

          let currentProgress = progressData;
          if (levelRewardAwards.length) {
            const refreshed = await client.from('player_progress').select('level, score, star_chips').eq('user_id', authUser.id).maybeSingle();
            if (!refreshed.error && refreshed.data) currentProgress = refreshed.data;
          }

          const metadata = authUser.user_metadata || {};
          const isPrimaryAdmin = false;
          const username = isPrimaryAdmin ? 'John' : (profileData?.username || metadata.username || (authUser.email || '').split('@')[0]);
          const session = {
            id: authUser.id,
            username,
            email: authUser.email || '',
            displayName: isPrimaryAdmin ? 'John' : (profileData?.display_name || metadata.display_name || username),
            nicknameChangedAt: profileData?.nickname_changed_at || null,
            avatarUrl: profileData?.avatar_url || null,
            role: isPrimaryAdmin ? 'admin' : 'Duelista',
            isAdmin: isPrimaryAdmin,
            level: Number(currentProgress?.level || 1),
            score: Number(currentProgress?.score || 0),
            starChips: Number(currentProgress?.star_chips || 0),
            wins: Number(statsData?.wins || 0),
            losses: Number(statsData?.losses || 0),
            draws: Number(statsData?.draws || 0),
            totalDuels: Number(statsData?.total_duels || 0),
            currentWinStreak: Number(statsData?.current_win_streak || 0),
            bestWinStreak: Number(statsData?.best_win_streak || 0),
            levelRewardAwards,
            loggedAt: new Date().toISOString()
          };
          sessionStorage.setItem('ygo_rh_active_session', JSON.stringify(session));
          localStorage.setItem('ygo_rh_active_session', JSON.stringify(session));
          try {
            sessionStorage.setItem(SYNC_CACHE_KEY, JSON.stringify({ userId: authUser.id, savedAt: Date.now(), session }));
          } catch (_) {}
          return session;
        })();

        syncInFlight = syncTask;
        try { return await syncTask; }
        finally { if (syncInFlight === syncTask) syncInFlight = null; }
      },

      async invalidateSessionCache() {
        try { sessionStorage.removeItem(SYNC_CACHE_KEY); } catch (_) {}
      },

      async signOut() {
        const { error } = await client.auth.signOut();
        if (error) throw error;
        sessionStorage.removeItem('ygo_rh_active_session');
        localStorage.removeItem('ygo_rh_active_session');
        sessionStorage.removeItem(SYNC_CACHE_KEY);
      }
    };
  }

  window.RH_SUPABASE_READY = loadFallbackSdk().then(() => {
    client = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
    window.RH_SUPABASE = client;
    window.RHAuth = createAuthHelpers();
    return client;
  }).catch(error => {
    console.error('[Rare Hunter] Falha ao inicializar Supabase:', error);
    throw error;
  });
})();
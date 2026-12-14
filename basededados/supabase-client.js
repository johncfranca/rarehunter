/* Rare Hunter TCG — Supabase client (publishable key only). */
(function () {
  'use strict';
  const SUPABASE_URL = 'https://ynjeiwkjdadjbnazwvys.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_P09BYCkMPw90ApSH0zFPlQ_7ev5T8M_';
  if (!window.supabase || typeof window.supabase.createClient !== 'function') {
    console.error('[Rare Hunter] Supabase JS não foi carregado.');
    return;
  }
  const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
  window.RH_SUPABASE = client;

  window.RHAuth = {
    async syncLegacySession(authUser) {
      if (!authUser) return null;
      const [{ data: profileData, error: profileError }, { data: progressData, error: progressError }] = await Promise.all([
        client.from('profiles').select('username, display_name, avatar_url, nickname_changed_at').eq('id', authUser.id).maybeSingle(),
        client.from('player_progress').select('level, score, star_chips').eq('user_id', authUser.id).maybeSingle()
      ]);
      if (profileError) throw profileError;
      if (progressError) throw progressError;
      const metadata = authUser.user_metadata || {};
      const isPrimaryAdmin = authUser.id === '0391f922-8bfb-4998-8816-4f66bc99f2a4';
      const username = isPrimaryAdmin ? 'John' : (profileData?.username || metadata.username || (authUser.email || '').split('@')[0]);
      const session = {
        id: authUser.id,
        username,
        email: authUser.email || '',
        displayName: isPrimaryAdmin ? 'John' : (profileData?.display_name || metadata.display_name || username),
        nicknameChangedAt: profileData?.nickname_changed_at || null,
        avatarUrl: profileData?.avatar_url || null,
        role: authUser.app_metadata?.role === 'admin' ? 'admin' : 'Duelista',
        isAdmin: authUser.app_metadata?.role === 'admin',
        level: Number(progressData?.level || 1),
        score: Number(progressData?.score || 0),
        starChips: Number(progressData?.star_chips || 0),
        loggedAt: new Date().toISOString()
      };
      sessionStorage.setItem('ygo_rh_active_session', JSON.stringify(session));
      localStorage.setItem('ygo_rh_active_session', JSON.stringify(session));
      return session;
    },
    async signOut() {
      const { error } = await client.auth.signOut();
      if (error) throw error;
      sessionStorage.removeItem('ygo_rh_active_session');
      localStorage.removeItem('ygo_rh_active_session');
    }
  };
})();

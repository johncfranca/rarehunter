/* Rare Hunter TCG — Supabase exclusivo do PvP de homologação. */
(function () {
  'use strict';
  const URL = 'https://drcwaxtqathshabdlalt.supabase.co';
  const KEY = 'sb_publishable_WhKf9ZlvjKnviTFt4ES0rA_tbMes23g';
  if (!window.supabase?.createClient) {
    console.error('[Rare Hunter PvP] Supabase JS não foi carregado.');
    return;
  }
  window.RH_PVP_SUPABASE = window.supabase.createClient(URL, KEY, {
    auth: {
      storageKey: 'rh_pvp_test_auth',
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      // O PvP de homologação usa uma única sessão por aba. Evita bloqueio
      // exclusivo do Navigator LockManager que estava impedindo o bootstrap.
      lock: async (_name, _acquireTimeout, fn) => await fn()
    }
  });
})();
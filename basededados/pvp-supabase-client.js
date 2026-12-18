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

  window.RHPVPAuth = {
    async connectFromPrimary() {
      const primary = window.RH_SUPABASE;
      if (!primary?.auth) throw new Error('A autenticação principal não foi carregada.');
      const { data: sessionData, error: sessionError } = await primary.auth.getSession();
      if (sessionError) throw sessionError;
      const accessToken = sessionData?.session?.access_token;
      if (!accessToken) throw new Error('Entre primeiro na sua conta normal do Rare Hunter.');
      const { data, error } = await window.RH_PVP_SUPABASE.functions.invoke('pvp-primary-auth', {
        headers: { Authorization: 'Bearer ' + accessToken },
        body: {}
      });
      if (error) throw new Error(error.message || 'Não foi possível validar sua conta principal.');
      if (!data?.token_hash) throw new Error(data?.error || 'O servidor não retornou a sessão PvP.');
      window.RH_PRIMARY_USER_ID = data.primary_user_id;
      const { data: verified, error: verifyError } = await window.RH_PVP_SUPABASE.auth.verifyOtp({
        token_hash: data.token_hash,
        type: data.type || 'magiclink'
      });
      if (verifyError) throw verifyError;
      if (!verified?.session) throw new Error('O servidor não estabeleceu a sessão PvP.');
      return verified.user;
    }
  };
})();
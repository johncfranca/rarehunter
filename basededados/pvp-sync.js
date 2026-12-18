/* Rare Hunter TCG — transporte de eventos PvP (homologação). */
(function (global) {
  'use strict';

  function createPvPSync(client, matchId, onUpdate) {
    if (!client || !matchId) throw new Error('Cliente e sala são obrigatórios.');
    let version = 0;
    let channel = null;
    let closed = false;
    const seen = new Set();

    async function refresh() {
      const { data, error } = await client
        .from('pvp_matches')
        .select('id,status,state,state_version,current_turn_user_id,player1_id,player2_id')
        .eq('id', matchId)
        .single();
      if (error) throw error;
      version = Number(data.state_version || 0);

      const { data: actions, error: actionsError } = await client
        .from('pvp_actions')
        .select('id,actor_id,action_no,action,created_at')
        .eq('match_id', matchId)
        .order('action_no', { ascending: true });
      if (actionsError) throw actionsError;

      const fresh = (actions || []).filter(item => !seen.has(item.id));
      fresh.forEach(item => seen.add(item.id));
      if (typeof onUpdate === 'function') {
        onUpdate({ type: 'snapshot', match: data, actions: fresh, version });
      }
      return { match: data, actions: fresh, version };
    }

    async function submit(action) {
      if (closed) throw new Error('Sincronização encerrada.');
      const { data, error } = await client.rpc('pvp_submit_action', {
        p_match_id: matchId,
        p_expected_version: version,
        p_action: action
      });
      if (error) throw error;
      version = Number(data.state_version);
      if (typeof onUpdate === 'function') onUpdate({ type: 'accepted', result: data, action });
      return data;
    }

    function connect() {
      if (channel) return channel;
      channel = client.channel('rh-pvp-sync-' + matchId)
        .on('postgres_changes', {
          event: 'UPDATE', schema: 'public', table: 'pvp_matches',
          filter: 'id=eq.' + matchId
        }, async () => {
          try { await refresh(); }
          catch (error) {
            if (typeof onUpdate === 'function') onUpdate({ type: 'error', error });
          }
        })
        .on('postgres_changes', {
          event: 'INSERT', schema: 'public', table: 'pvp_actions',
          filter: 'match_id=eq.' + matchId
        }, async payload => {
          const item = payload.new;
          if (item && !seen.has(item.id)) {
            seen.add(item.id);
            if (typeof onUpdate === 'function') onUpdate({ type: 'action', action: item });
          }
          try { await refresh(); }
          catch (error) {
            if (typeof onUpdate === 'function') onUpdate({ type: 'error', error });
          }
        })
        .subscribe(status => {
          if (typeof onUpdate === 'function') onUpdate({ type: 'connection', status });
        });
      return channel;
    }

    async function close() {
      closed = true;
      if (channel) await client.removeChannel(channel);
      channel = null;
    }

    return { connect, refresh, submit, close, getVersion: () => version };
  }

  global.RHPvPSync = { create: createPvPSync };
})(window);

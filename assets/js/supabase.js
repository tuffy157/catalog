(function () {
  function hasSupabaseConfig() {
    const config = window.IGGY_CONFIG || {};
    return Boolean(
      config.USE_SUPABASE &&
      config.SUPABASE_URL &&
      config.SUPABASE_ANON_KEY &&
      window.supabase
    );
  }

  function getSupabaseClient() {
    if (!hasSupabaseConfig()) return null;

    if (!window.__IGGY_SUPABASE_CLIENT__) {
      window.__IGGY_SUPABASE_CLIENT__ = window.supabase.createClient(
        window.IGGY_CONFIG.SUPABASE_URL,
        window.IGGY_CONFIG.SUPABASE_ANON_KEY
      );
    }

    return window.__IGGY_SUPABASE_CLIENT__;
  }

  window.IGGY = window.IGGY || {};
  window.IGGY.hasSupabaseConfig = hasSupabaseConfig;
  window.IGGY.getSupabaseClient = getSupabaseClient;
})();

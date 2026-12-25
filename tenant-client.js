(() => {
  const CACHE_PREFIX = "vendra_tenant_cache_v1_";
  const SESSION_KEY = "vendra_session_v1";
  let currentSession = null;

  function cacheKey(tenantId) {
    return CACHE_PREFIX + String(tenantId || "default");
  }

  function readSession() {
    if (currentSession) return currentSession;
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      currentSession = raw ? JSON.parse(raw) : null;
    } catch {
      currentSession = null;
    }
    return currentSession;
  }

  function writeSession(session) {
    currentSession = session || null;
    try {
      if (currentSession) localStorage.setItem(SESSION_KEY, JSON.stringify(currentSession));
      else localStorage.removeItem(SESSION_KEY);
    } catch {}
  }

  async function api(url, opts = {}) {
    const res = await fetch(url, {
      credentials: "include",
      headers: { "Content-Type": "application/json", ...(opts.headers || {}) },
      ...opts,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || ("HTTP " + res.status));
    return data;
  }

  const VendraAuth = {
    getSession: readSession,
    cacheKey,
    async login(identifier, password) {
      const data = await api("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ identifier, password }),
      });
      writeSession(data);
      return data;
    },
    async logout(cb) {
      const s = readSession();
      try { await api("/api/auth/logout", { method: "POST" }); } catch {}
      try {
        if (s?.tenant?.id) localStorage.removeItem(cacheKey(s.tenant.id));
      } catch {}
      writeSession(null);
      if (typeof cb === "function") cb();
    },
    async pullState() {
      const res = await fetch("/api/state", { credentials: "include" });
      if (res.status === 401) return null;
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    },
    async pushState(payload) {
      return api("/api/state", { method: "PUT", body: JSON.stringify({ payload }) });
    },
    async listTenants() {
      const data = await api("/api/admin/tenants");
      return Array.isArray(data) ? data : (data.tenants || []);
    },
    async createTenant(body) {
      return api("/api/admin/tenants", { method: "POST", body: JSON.stringify(body) });
    },
  };

  window.VendraAuth = VendraAuth;
})();

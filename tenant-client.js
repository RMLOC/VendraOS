const VendraAuth = (() => {
  const CACHE_PREFIX = "vendra_tenant_cache_v1_";
  let currentSession = null;

  function cacheKey(tenantId) {
    return `${CACHE_PREFIX}${tenantId}`;
  }

  function clearLocalTenantCaches() {
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(CACHE_PREFIX)) keysToRemove.push(k);
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
  }

  async function login(identifier, password) {
    const resp = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ identifier, password }),
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || !data.ok) throw new Error(data.error || "Falha no login");
    clearLocalTenantCaches();
    currentSession = { user: data.user, tenant: data.tenant };
    return currentSession;
  }

  async function pullState() {
    const resp = await fetch("/api/state", { method: "GET", credentials: "include" });
    if (resp.status === 401) return null;
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || !data.ok) throw new Error(data.error || "Erro ao carregar estado da loja");
    if (data.tenant_id) {
      localStorage.setItem(
        cacheKey(data.tenant_id),
        JSON.stringify({ payload: data.payload || {}, updated_at: data.updated_at || null })
      );
    }
    return data;
  }

  async function pushState(payload) {
    const tenantId = currentSession?.tenant?.id;
    if (tenantId) {
      localStorage.setItem(
        cacheKey(tenantId),
        JSON.stringify({ payload: payload || {}, updated_at: new Date().toISOString() })
      );
    }
    const resp = await fetch("/api/state", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ payload: payload || {} }),
    });
    if (resp.status === 401) return { unauthorized: true };
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || !data.ok) throw new Error(data.error || "Erro ao salvar estado da loja");
    return data;
  }

  function readCachedState(tenantId) {
    if (!tenantId) return null;
    try {
      const raw = localStorage.getItem(cacheKey(tenantId));
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  async function listTenants() {
    const resp = await fetch("/api/admin/tenants", { method: "GET", credentials: "include" });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || !data.ok) throw new Error(data.error || "Sem permissão para listar lojas");
    return data.tenants || [];
  }

  async function createTenant({ tenant_name, owner_name, cpf, password }) {
    const resp = await fetch("/api/admin/tenants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ tenant_name, owner_name, cpf, password }),
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || !data.ok) throw new Error(data.error || "Erro ao criar loja");
    return data;
  }

  function logout(onAfterLogout) {
    clearLocalTenantCaches();
    currentSession = null;
    if (typeof onAfterLogout === "function") onAfterLogout();
  }

  return { login, pullState, pushState, readCachedState, listTenants, createTenant, logout, getSession: () => currentSession };
})();

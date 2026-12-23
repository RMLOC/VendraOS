import { getSession, normalizeCpf, hashPassword, sbRequest, readJsonBody } from "../_lib.js";

export default async function handler(req, res) {
  const session = getSession(req);
  if (!session) {
    return res.status(401).json({ error: "Não autenticado" });
  }
  if (!session.is_platform_admin) {
    return res.status(403).json({ error: "Acesso restrito ao administrador da plataforma" });
  }

  try {
    if (req.method === "GET") {
      const tenants = await sbRequest("tenants?select=id,name,status,created_at&order=created_at.desc");
      return res.status(200).json({ ok: true, tenants: tenants || [] });
    }

    if (req.method === "POST") {
      const { tenant_name, owner_name, cpf, password } = await readJsonBody(req);
      const cleanCpf = normalizeCpf(cpf);
      if (!tenant_name || !owner_name || cleanCpf.length !== 11 || !password || String(password).length < 6) {
        return res.status(400).json({
          error: "Informe tenant_name, owner_name, cpf (11 dígitos) e password (mín. 6 caracteres)",
        });
      }

      const createdTenants = await sbRequest("tenants", {
        method: "POST",
        prefer: "return=representation",
        body: [{ name: String(tenant_name).trim(), status: "active" }],
      });
      const tenant = Array.isArray(createdTenants) ? createdTenants[0] : null;

      const createdUsers = await sbRequest("users", {
        method: "POST",
        prefer: "return=representation",
        body: [
          {
            tenant_id: tenant.id,
            name: String(owner_name).trim(),
            cpf: cleanCpf,
            password_hash: hashPassword(password),
            role: "owner",
            is_platform_admin: false,
            active: true,
          },
        ],
      });
      const owner = Array.isArray(createdUsers) ? createdUsers[0] : null;

      await sbRequest("tenant_state?on_conflict=tenant_id", {
        method: "POST",
        prefer: "resolution=merge-duplicates",
        body: [{ tenant_id: tenant.id, payload: {}, updated_at: new Date().toISOString(), updated_by: session.user_id }],
      });

      return res.status(201).json({
        ok: true,
        tenant,
        owner: { id: owner.id, name: owner.name, cpf: owner.cpf, role: owner.role },
      });
    }

    return res.status(405).json({ error: "Método não permitido" });
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message || "Erro ao gerenciar lojas" });
  }
}

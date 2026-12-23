import {
  normalizeCpf,
  verifyPassword,
  signSession,
  setSessionCookie,
  sbRequest,
  readJsonBody,
} from "../_lib.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Método não permitido" });
  }
  try {
    const body = await readJsonBody(req);
    const identifier = String(body.identifier || body.email || body.cpf || "").trim();
    const password = body.password;

    if (!identifier || !password) {
      return res.status(400).json({ error: "Informe e-mail ou CPF e a senha" });
    }

    let query = "";
    if (identifier.includes("@")) {
      const cleanEmail = identifier.toLowerCase();
      query = `users?email=eq.${encodeURIComponent(cleanEmail)}&select=id,tenant_id,name,email,cpf,password_hash,role,is_platform_admin,active&limit=1`;
    } else {
      const cleanCpf = normalizeCpf(identifier);
      if (cleanCpf.length !== 11) {
        return res.status(400).json({ error: "CPF inválido. Digite os 11 números ou use um e-mail." });
      }
      query = `users?cpf=eq.${encodeURIComponent(cleanCpf)}&select=id,tenant_id,name,email,cpf,password_hash,role,is_platform_admin,active&limit=1`;
    }

    const users = await sbRequest(query);
    const user = Array.isArray(users) ? users[0] : null;
    if (!user || !user.active || !verifyPassword(password, user.password_hash)) {
      return res.status(401).json({ error: "E-mail/CPF ou senha inválidos" });
    }

    const tenants = await sbRequest(
      `tenants?id=eq.${encodeURIComponent(user.tenant_id)}&select=id,name,status&limit=1`
    );
    const tenant = Array.isArray(tenants) ? tenants[0] : null;
    if (!tenant || tenant.status !== "active") {
      return res.status(403).json({ error: "Loja suspensa ou inativa" });
    }

    const token = signSession({
      user_id: user.id,
      tenant_id: user.tenant_id,
      role: user.role,
      is_platform_admin: Boolean(user.is_platform_admin),
      name: user.name,
    });
    setSessionCookie(res, token);

    return res.status(200).json({
      ok: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        is_platform_admin: Boolean(user.is_platform_admin),
      },
      tenant: {
        id: tenant.id,
        name: tenant.name,
        status: tenant.status,
      },
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Erro interno no login" });
  }
}

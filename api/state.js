import { getSession, sbRequest, readJsonBody } from "./_lib.js";

export default async function handler(req, res) {
  const session = getSession(req);
  if (!session?.tenant_id) {
    return res.status(401).json({ error: "Sessão inválida ou expirada" });
  }

  try {
    if (req.method === "GET") {
      const rows = await sbRequest(
        `tenant_state?tenant_id=eq.${encodeURIComponent(session.tenant_id)}&select=payload,updated_at&limit=1`
      );
      const row = Array.isArray(rows) ? rows[0] : null;
      return res.status(200).json({
        ok: true,
        tenant_id: session.tenant_id,
        payload: row?.payload ?? {},
        updated_at: row?.updated_at ?? null,
      });
    }

    if (req.method === "PUT") {
      const body = await readJsonBody(req);
      const payload = body?.payload && typeof body.payload === "object" ? body.payload : body;
      const now = new Date().toISOString();

      const rows = await sbRequest("tenant_state?on_conflict=tenant_id", {
        method: "POST",
        prefer: "resolution=merge-duplicates,return=representation",
        body: [
          {
            tenant_id: session.tenant_id,
            payload: payload || {},
            updated_at: now,
            updated_by: session.user_id,
          },
        ],
      });
      const saved = Array.isArray(rows) ? rows[0] : null;
      return res.status(200).json({
        ok: true,
        tenant_id: session.tenant_id,
        updated_at: saved?.updated_at || now,
      });
    }

    return res.status(405).json({ error: "Método não permitido" });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Erro ao sincronizar estado" });
  }
}

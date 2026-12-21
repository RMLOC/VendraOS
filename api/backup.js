const memoryStore = {
  snapshots: [],
  latest: null
};

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  const auth = req.headers.authorization || "";
  if (!auth.startsWith("Bearer ") && !auth.startsWith("Basic ")) {
    return res.status(401).json({ ok: false, error: "Autorização de administrador necessária." });
  }

  if (req.method === "GET") {
    return res.status(200).json({
      ok: true,
      latest: memoryStore.latest,
      count: memoryStore.snapshots.length
    });
  }

  if (req.method === "POST") {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    if (!body || typeof body !== "object") {
      return res.status(400).json({ ok: false, error: "Payload de backup inválido." });
    }

    const entry = {
      savedAt: new Date().toISOString(),
      payload: body
    };

    memoryStore.latest = entry;
    memoryStore.snapshots.unshift(entry);
    memoryStore.snapshots = memoryStore.snapshots.slice(0, 20);

    return res.status(200).json({
      ok: true,
      savedAt: entry.savedAt,
      snapshots: memoryStore.snapshots.length
    });
  }

  return res.status(405).json({ ok: false, error: "Método não permitido." });
}
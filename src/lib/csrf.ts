export function validateOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (!origin || !host) return true; // server-to-server or same-origin form
  try {
    const originHost = new URL(origin).host;
    return originHost === host || originHost.endsWith("." + host);
  } catch {
    return false;
  }
}

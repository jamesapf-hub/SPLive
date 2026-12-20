export function buildShareUrl(params: Record<string, string | number | boolean | undefined>): string {
  if (typeof window === "undefined") return "";
  const url = new URL(window.location.pathname, window.location.origin);
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === "" || v === false) continue;
    url.searchParams.set(k, v === true ? "1" : String(v));
  }
  return url.toString();
}

export async function copyShareUrl(params: Record<string, string | number | boolean | undefined>): Promise<boolean> {
  const link = buildShareUrl(params);
  if (!link) return false;
  try {
    await navigator.clipboard.writeText(link);
    return true;
  } catch {
    try {
      window.prompt("Copy this link:", link);
      return true;
    } catch {
      return false;
    }
  }
}

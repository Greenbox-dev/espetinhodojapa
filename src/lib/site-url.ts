export function siteUrl(path = "") {
  const base = new URL(import.meta.env.BASE_URL, window.location.origin);
  return new URL(path, base).href;
}

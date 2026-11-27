const EMPTY_ICON = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"/>';
const CACHE = { "Cache-Control": "public, max-age=86400" };

export async function GET(request: Request) {
  const domain = new URL(request.url).searchParams.get("domain") ?? "";
  if (domain.length > 253 || !/^(?:[a-z0-9-]+\.)+[a-z0-9-]+$/i.test(domain)) {
    return new Response(EMPTY_ICON, { headers: { "Content-Type": "image/svg+xml", ...CACHE } });
  }

  try {
    const signal = AbortSignal.timeout(2500);
    const url = new URL("https://www.google.com/s2/favicons");
    url.searchParams.set("domain", domain);
    url.searchParams.set("sz", "32");
    let response = await fetch(url, { signal, redirect: "manual" });
    const location = response.headers.get("Location");
    if (response.status >= 300 && response.status < 400 && location) {
      const image = new URL(location, url);
      if (image.protocol === "https:" && /^t[0-9]+\.gstatic\.com$/.test(image.hostname)) {
        response = await fetch(image, { signal, redirect: "error" });
      }
    }
    const contentType = response.headers.get("Content-Type");
    if (response.ok && response.body && contentType && /^image\/(?:png|jpeg|webp|gif|x-icon|vnd\.microsoft\.icon)$/i.test(contentType)) {
      return new Response(response.body, { headers: { "Content-Type": contentType, ...CACHE } });
    }
  } catch {
    // Some sites have no icon in the provider cache.
  }

  return new Response(EMPTY_ICON, { headers: { "Content-Type": "image/svg+xml", ...CACHE } });
}

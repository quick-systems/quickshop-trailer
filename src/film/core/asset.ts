import { staticFile } from "remotion";

// Root-relative addresses of the live site, mapped to the copies scripts/prep.mjs makes in public/site.
export const asset = (url: string): string => {
  if (/^(https?:|data:|blob:)/.test(url) || url.includes("/static-") || url.startsWith("/public/")) return url;
  const image = /^\/api\/image\?url=(.+)$/.exec(url);
  if (image) return asset(decodeURIComponent(image[1]));
  if (url === "/logo.png") return staticFile("site/logo.png");
  if (url.startsWith("/demo/items/")) return staticFile(`site/items/${url.slice(12)}`);
  if (url.startsWith("/heads/")) return staticFile(`site/heads/${url.slice(7)}.png`);
  return url;
};

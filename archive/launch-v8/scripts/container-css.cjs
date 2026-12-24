// Turns viewport media queries and viewport units into their container forms, for CSS shown inside a film Viewport.
const SIZE = /(?:min-width|max-width|width\s*[<>]=?|[<>]=?\s*width)/;

exports.toContainer = (css) =>
  css
    .replace(/@media\s+([^{;]+)\{/g, (whole, query) => {
      if (/prefers-reduced-motion|scripting|hover:\s*hover|pointer:\s*coarse/.test(query)) return "@media not all {";
      if (!SIZE.test(query)) return whole;
      const only = query.replace(/\b(?:only\s+)?screen\s+and\s+/g, "").trim();
      return `@container vp ${only} {`;
    })
    .replace(/(-?\d*\.?\d+)(?:s|d|l)?vh\b/g, (_, n) => `calc(${n} * var(--vp-vh, 1vh))`)
    .replace(/(-?\d*\.?\d+)(?:s|d|l)?vw\b/g, (_, n) => `calc(${n} * var(--vp-vw, 1vw))`);

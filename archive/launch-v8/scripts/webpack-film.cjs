// One webpack setup for the studio, the stills script and the renders.
const path = require("path");
const root = path.resolve(__dirname, "..");
const site = path.resolve(root, "../quickshop/src");
const shim = (name) => path.join(root, "src/film/shims", name);

exports.webpackFilm = (config) => ({
  ...config,
  resolve: {
    ...config.resolve,
    alias: {
      ...config.resolve.alias,
      "react-dom$": require.resolve("react-dom"),
      "next/image$": shim("next-image.tsx"),
      "next/link$": shim("next-link.tsx"),
      "next/navigation$": shim("next-navigation.ts"),
      "next-auth/react$": shim("next-auth.ts"),
      "@/lib/mc-avatar$": shim("mc-avatar.ts"),
      "@/lib/product-image$": shim("product-image.ts"),
      "@/lib/custom-domain-server$": shim("site-url.ts"),
      "@/components/home/hooks$": shim("home-hooks.ts"),
      "@/components/CountUp$": shim("count-up.tsx"),
      "@/components/home/StoreFrame$": shim("store-frame.tsx"),
      "@film": path.join(root, "src/film"),
      "@": site,
    },
  },
  module: {
    ...config.module,
    rules: [...config.module.rules, { test: /\.js$/, include: site, enforce: "pre", use: [{ loader: path.join(__dirname, "site-loader.cjs") }] }],
  },
});

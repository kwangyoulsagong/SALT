// 수집 모니터 화면(OPS-006) — 빌드는 모니터 서버가 내주는 `ops/collect-monitor/public/index.html` **한 파일**이다.
// 모니터 서버(`src/server.mjs`)는 `/` 와 `/api/*` 만 내주고 정적 파일 경로가 없다 — JS · CSS 를 HTML 안에 넣어 서버를 바꾸지 않는다.
import { fileURLToPath } from "node:url";

import { vanillaExtractPlugin } from "@vanilla-extract/vite-plugin";
import { defineConfig, type Plugin } from "vite";

const src = (layer: string) => fileURLToPath(new URL(`./src/${layer}`, import.meta.url));

/** 묶음 JS · CSS 를 index.html 안으로 넣고 따로 쓴 파일은 지운다 */
const inlineIntoHtml = (): Plugin => ({
  name: "ops-monitor-inline",
  enforce: "post",
  generateBundle(_, bundle) {
    const html = bundle["index.html"];
    if (!html || html.type !== "asset") return;
    let page = String(html.source);
    for (const [name, item] of Object.entries(bundle)) {
      if (item.type === "chunk" && item.isEntry) {
        // 문자열 · 정규식 안의 `</script` 가 HTML 파서에게 태그 끝으로 읽히지 않게
        const code = item.code.replace(/<\/script/gi, "<\\/script");
        page = page.replace(new RegExp(`<script[^>]*src="/${name}"[^>]*></script>`), () => `<script type="module">${code}</script>`);
        delete bundle[name];
      } else if (item.type === "asset" && name.endsWith(".css")) {
        const css = String(item.source);
        page = page.replace(new RegExp(`<link[^>]*href="/${name}"[^>]*>`), () => `<style>${css}</style>`);
        delete bundle[name];
      }
    }
    html.source = page;
  },
});

export default defineConfig({
  base: "/",
  plugins: [vanillaExtractPlugin(), inlineIntoHtml()],
  esbuild: { jsx: "automatic" },
  resolve: {
    alias: ["app", "pages", "widgets", "features", "entities", "shared"].map((layer) => ({
      find: new RegExp(`^@/${layer}`),
      replacement: src(layer),
    })),
  },
  server: { proxy: { "/api": "http://127.0.0.1:4090" } },
  preview: { proxy: { "/api": "http://127.0.0.1:4090" } },
  build: {
    outDir: fileURLToPath(new URL("../../../ops/collect-monitor/public", import.meta.url)),
    emptyOutDir: true,
    modulePreload: false,
    cssCodeSplit: false,
    assetsInlineLimit: 100_000_000,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});

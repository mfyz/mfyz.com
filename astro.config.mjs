// @ts-check
import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import { unified } from "@astrojs/markdown-remark";
import sitemap from "@astrojs/sitemap";
import { visualizer } from "rollup-plugin-visualizer";
import { transformerNotationHighlight } from "@shikijs/transformers";
import remarkToc from "remark-toc";
import { remarkEmoticons } from "./src/remark-plugins/remark-emoticons.mjs";
import { rehypeLinkPreview } from "./src/remark-plugins/rehype-link-preview.mjs";
import { rehypeGlossary } from "./src/remark-plugins/rehype-glossary.mjs";
import draftReviewIntegration from "./scripts/draft-review/server.mjs";

// Define shared Shiki configuration
const shikiConfig = {
  themes: {
    light: "dracula",
    dark: "dracula",
  },
  transformers: [transformerNotationHighlight()],
};

// Shared unified (remark/rehype) pipeline for Markdown and MDX
const markdownProcessor = unified({
  remarkPlugins: [remarkToc, remarkEmoticons],
  rehypePlugins: [rehypeLinkPreview, rehypeGlossary],
});

// https://astro.build/config
export default defineConfig({
  site: "https://mfyz.com",
  devToolbar: { enabled: false },
  server: {
    port: parseInt(process.env.PORT || "6543"),
    host: true,
    allowedHosts: true,
  },
  integrations: [
    mdx({
      processor: markdownProcessor,
      syntaxHighlight: "shiki",
      shikiConfig: shikiConfig, // Add Shiki config to MDX
    }),
    sitemap(),
    draftReviewIntegration(),
  ],
  markdown: {
    processor: markdownProcessor,
    shikiConfig: shikiConfig, // Reuse same config for consistency
  },
  vite: {
    server: {
      host: true,
      allowedHosts: true,
    },
    optimizeDeps: {
      exclude: ["@resvg/resvg-js"],
    },
    resolve: {
      alias: {
        "@": "/src",
        "@components": "/src/components",
        "@layouts": "/src/layouts",
        "@content": "/src/content",
        "@utils": "/src/utils",
        "@styles": "/src/styles",
      },
    },
    plugins: [
      visualizer({
        emitFile: true,
        filename: "stats.html",
      }),
    ],
  },
  output: "static",
  adapter: undefined,
});

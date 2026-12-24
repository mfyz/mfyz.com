import { describe, it, expect } from "vitest";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import SuggestEditsOnGithub from "./SuggestEditsOnGithub.astro";
import { getPostGithubEditUrl, getPostRawMarkdownUrl } from "@utils/github";

describe("GitHub post URL helpers", () => {
  it("builds direct GitHub edit URLs for English and Turkish posts", () => {
    expect(
      getPostGithubEditUrl("2026/2026-12-22-example-post.mdx")
    ).toBe(
      "https://github.com/mfyz/mfyz.com/edit/main/src/content/blog/2026/2026-12-22-example-post.mdx"
    );
    expect(
      getPostGithubEditUrl("tr/2025/2025-06-02-ornek-yazi.mdx")
    ).toBe(
      "https://github.com/mfyz/mfyz.com/edit/main/src/content/blog/tr/2025/2025-06-02-ornek-yazi.mdx"
    );
    expect(
      getPostGithubEditUrl("/2025/2025-02-04-legacy-post.md")
    ).toBe(
      "https://github.com/mfyz/mfyz.com/edit/main/src/content/blog/2025/2025-02-04-legacy-post.md"
    );
  });

  it("builds raw markdown URLs for AI agent discovery", () => {
    expect(
      getPostRawMarkdownUrl("2026/2026-12-22-example-post.mdx")
    ).toBe(
      "https://raw.githubusercontent.com/mfyz/mfyz.com/main/src/content/blog/2026/2026-12-22-example-post.mdx"
    );
  });
});

describe("SuggestEditsOnGithub component", () => {
  it("renders the footer variant in English with dark and light classes", async () => {
    const container = await AstroContainer.create();
    const result = await container.renderToString(SuggestEditsOnGithub, {
      request: new Request("https://mfyz.com/example-post"),
      props: {
        postId: "2026/2026-12-22-example-post.mdx",
        lang: "en",
        variant: "footer",
      },
    });

    expect(result).toContain(
      'href="https://github.com/mfyz/mfyz.com/edit/main/src/content/blog/2026/2026-12-22-example-post.mdx"'
    );
    expect(result).toContain('target="_blank"');
    expect(result).toContain('rel="noopener noreferrer"');
    expect(result).toContain("Suggest edits on GitHub");
    expect(result).toContain("Spotted a typo or want to improve this post?");
    expect(result).toContain("dark:bg-gray-800");
  });

  it("renders the hero variant in Turkish", async () => {
    const container = await AstroContainer.create();
    const result = await container.renderToString(SuggestEditsOnGithub, {
      request: new Request("https://mfyz.com/ornek-yazi"),
      props: {
        postId: "tr/2025/2025-06-02-ornek-yazi.mdx",
        lang: "tr",
        variant: "hero",
      },
    });

    expect(result).toContain(
      'href="https://github.com/mfyz/mfyz.com/edit/main/src/content/blog/tr/2025/2025-06-02-ornek-yazi.mdx"'
    );
    expect(result).toContain('aria-label="GitHub&#39;da düzenleme öner"');
    expect(result).toContain("Düzenleme öner");
  });

  it("renders nothing when postId is omitted", async () => {
    const container = await AstroContainer.create();
    const result = await container.renderToString(SuggestEditsOnGithub, {
      request: new Request("https://mfyz.com/example-post"),
      props: {
        lang: "en",
      },
    });

    expect(result.trim()).toBe("");
  });
});

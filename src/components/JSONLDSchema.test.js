import { describe, it, expect } from "vitest";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import JSONLDSchema from "./JSONLDSchema.astro";

function extractJsonLd(html) {
  const matches = [
    ...html.matchAll(
      /<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g
    ),
  ];
  return matches.map(m => JSON.parse(m[1]));
}

describe("JSONLDSchema component", () => {
  it("renders a single valid JSON-LD script tag for website pages", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(JSONLDSchema, {
      props: {
        type: "website",
        lang: "en",
        canonicalURL: "https://mfyz.com/",
      },
    });

    const parsed = extractJsonLd(html);
    expect(parsed).toHaveLength(1);
    expect(parsed[0]["@context"]).toBe("https://schema.org");

    const types = parsed[0]["@graph"].map(node => node["@type"]);
    expect(types).toEqual(["WebSite", "Person", "WebPage"]);
  });

  it("renders escaped BlogPosting JSON-LD safely when title has script tags", async () => {
    const container = await AstroContainer.create();
    const title = "Escaping </script> in Astro & HTML";
    const html = await container.renderToString(JSONLDSchema, {
      props: {
        type: "article",
        title,
        description: "Test post",
        date: new Date("2026-05-01T00:00:00Z"),
        slug: "escaping-script",
        tags: ["astro", "security"],
      },
    });

    expect(html).not.toContain("Escaping </script>");
    const parsed = extractJsonLd(html);
    expect(parsed).toHaveLength(1);

    const post = parsed[0]["@graph"].find(
      node => node["@type"] === "BlogPosting"
    );
    expect(post.headline).toBe(title);
    expect(post.image).toBe("https://mfyz.com/escaping-script/og.png");
    expect(post.keywords).toEqual(["astro", "security"]);
  });
});

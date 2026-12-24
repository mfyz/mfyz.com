import { describe, it, expect } from "vitest";
import {
  buildJsonLdGraph,
  serializeJsonLd,
  WEBSITE_ID,
  PERSON_ID,
} from "./jsonLd";
import { SITE } from "@/consts";

type GraphNode = Record<string, unknown>;

function getGraph(schema: Record<string, unknown>): GraphNode[] {
  return schema["@graph"] as GraphNode[];
}

function findNode(schema: Record<string, unknown>, type: string): GraphNode {
  const node = getGraph(schema).find(item => item["@type"] === type);
  expect(node).toBeDefined();
  return node as GraphNode;
}

describe("jsonLd utilities", () => {
  it("builds WebSite, Person, and WebPage graph for home page", () => {
    const schema = buildJsonLdGraph({
      type: "website",
      lang: "en",
      canonicalURL: "https://mfyz.com/",
      title: "mfyz",
    });

    expect(schema["@context"]).toBe("https://schema.org");

    const website = findNode(schema, "WebSite");
    expect(website["@id"]).toBe(WEBSITE_ID);
    expect(website.url).toBe("https://mfyz.com/");
    expect(website.name).toBe(SITE.title);
    expect(website.description).toBe(SITE.description);
    expect(website.inLanguage).toBe("en");
    expect(website.author).toEqual({ "@id": PERSON_ID });
    expect(website.publisher).toEqual({ "@id": PERSON_ID });

    const person = findNode(schema, "Person");
    expect(person["@id"]).toBe(PERSON_ID);
    expect(person.name).toBe(SITE.author);
    expect(person.alternateName).toBe(SITE.authorAlternateName);
    expect(person.sameAs).toEqual(SITE.authorSameAs);

    const webpage = findNode(schema, "WebPage");
    expect(webpage["@id"]).toBe("https://mfyz.com/#webpage");
    expect(webpage.isPartOf).toEqual({ "@id": WEBSITE_ID });
    expect(webpage.about).toEqual({ "@id": PERSON_ID });
  });

  it("builds ProfilePage graph for about pages in EN and TR", () => {
    const enSchema = buildJsonLdGraph({
      type: "profile",
      lang: "en",
      canonicalURL: "https://mfyz.com/about/",
      title: "About this website",
      description: "About Fatih",
    });

    const profilePage = findNode(enSchema, "ProfilePage");
    expect(profilePage["@id"]).toBe("https://mfyz.com/about/#webpage");
    expect(profilePage.url).toBe("https://mfyz.com/about/");
    expect(profilePage.name).toBe("About this website");
    expect(profilePage.description).toBe("About Fatih");
    expect(profilePage.inLanguage).toBe("en");
    expect(profilePage.isPartOf).toEqual({ "@id": WEBSITE_ID });
    expect(profilePage.mainEntity).toEqual({ "@id": PERSON_ID });

    const trSchema = buildJsonLdGraph({
      type: "profile",
      lang: "tr",
      canonicalURL: "https://mfyz.com/hakkinda/",
      title: "Hakkında",
    });

    const trWebsite = findNode(trSchema, "WebSite");
    expect(trWebsite.description).toBe(SITE.descriptionTr);
    expect(trWebsite.inLanguage).toBe("tr");

    const trProfilePage = findNode(trSchema, "ProfilePage");
    expect(trProfilePage.description).toBe(SITE.descriptionTr);
    expect(trProfilePage.inLanguage).toBe("tr");
  });

  it("builds BlogPosting and BreadcrumbList graph for blog posts", () => {
    const publishDate = new Date("2026-06-22T00:00:00.000Z");
    const modifiedDate = new Date("2026-06-23T12:00:00.000Z");

    const schema = buildJsonLdGraph({
      type: "article",
      lang: "en",
      canonicalURL: "https://mfyz.com/json-ld-guide/",
      title: "JSON-LD Guide",
      description: "Adding structured data to Astro",
      date: publishDate,
      modifiedDate,
      slug: "json-ld-guide",
      tags: ["astro", " seo ", ""],
      breadcrumbs: [
        { name: "Home", url: "/" },
        { name: "JSON-LD Guide", url: "/json-ld-guide/" },
      ],
    });

    const post = findNode(schema, "BlogPosting");
    expect(post["@id"]).toBe("https://mfyz.com/json-ld-guide/#article");
    expect(post.url).toBe("https://mfyz.com/json-ld-guide/");
    expect(post.headline).toBe("JSON-LD Guide");
    expect(post.description).toBe("Adding structured data to Astro");
    expect(post.image).toBe("https://mfyz.com/json-ld-guide/og.png");
    expect(post.datePublished).toBe("2026-06-22T00:00:00.000Z");
    expect(post.dateModified).toBe("2026-06-23T12:00:00.000Z");
    expect(post.inLanguage).toBe("en");
    expect(post.author).toEqual({ "@id": PERSON_ID });
    expect(post.publisher).toEqual({ "@id": PERSON_ID });
    expect(post.isPartOf).toEqual({ "@id": WEBSITE_ID });
    expect(post.mainEntityOfPage).toEqual({
      "@type": "WebPage",
      "@id": "https://mfyz.com/json-ld-guide/",
    });
    expect(post.keywords).toEqual(["astro", "seo"]);

    const breadcrumbs = findNode(schema, "BreadcrumbList");
    expect(breadcrumbs.itemListElement).toEqual([
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: "https://mfyz.com/",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "JSON-LD Guide",
        item: "https://mfyz.com/json-ld-guide/",
      },
    ]);
  });

  it("uses custom imageURL when provided and omits empty keywords", () => {
    const schema = buildJsonLdGraph({
      type: "article",
      title: "Custom Image Post",
      description: "Desc",
      date: "2026-01-10",
      slug: "custom-image",
      imageURL: "/images/blog/2026/hero.png",
      tags: [],
    });

    const post = findNode(schema, "BlogPosting");
    expect(post.image).toBe("https://mfyz.com/images/blog/2026/hero.png");
    expect(post.datePublished).toBe("2026-01-10T00:00:00.000Z");
    expect(post.dateModified).toBe("2026-01-10T00:00:00.000Z");
    expect("keywords" in post).toBe(false);
  });

  it("escapes HTML-sensitive characters safely while preserving valid JSON", () => {
    const dangerousTitle =
      'Using </script><script>alert("xss")</script> & HTML';
    const dangerousDesc = "Line\u2028Break\u2029and <!-- comment -->";

    const schema = buildJsonLdGraph({
      type: "article",
      title: dangerousTitle,
      description: dangerousDesc,
      slug: "xss-test",
    });

    const serialized = serializeJsonLd(schema);
    expect(serialized).not.toContain("</script>");
    expect(serialized).not.toContain("<");
    expect(serialized).not.toContain(">");
    expect(serialized).not.toContain("&");
    expect(serialized).not.toContain("\u2028");
    expect(serialized).not.toContain("\u2029");

    const parsed = JSON.parse(serialized) as Record<string, unknown>;
    const post = findNode(parsed, "BlogPosting");
    expect(post.headline).toBe(dangerousTitle);
    expect(post.description).toBe(dangerousDesc);
  });
});

import { SITE } from "@/consts";

export type JsonLdPageType = "website" | "profile" | "article" | "person";

export interface JsonLdBreadcrumb {
  name: string;
  url: string;
}

export interface JsonLdInput {
  type?: JsonLdPageType;
  lang?: string;
  canonicalURL?: string;
  title?: string;
  description?: string;
  date?: Date | string;
  modifiedDate?: Date | string;
  slug?: string;
  imageURL?: string;
  tags?: string[];
  breadcrumbs?: JsonLdBreadcrumb[];
}

const SITE_URL = SITE.website.replace(/\/+$/, "");
export const WEBSITE_ID = `${SITE_URL}/#website`;
export const PERSON_ID = `${SITE_URL}/#person`;

function toAbsoluteUrl(pathOrUrl: string): string {
  return new URL(pathOrUrl, `${SITE_URL}/`).toString();
}

function toIsoDate(value?: Date | string): string | undefined {
  if (!value) return undefined;
  const parsed = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(parsed.getTime())) return undefined;
  return parsed.toISOString();
}

function buildWebSiteNode(lang: "en" | "tr"): Record<string, unknown> {
  return {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    url: `${SITE_URL}/`,
    name: SITE.title,
    description: lang === "tr" ? SITE.descriptionTr : SITE.description,
    inLanguage: lang,
    author: { "@id": PERSON_ID },
    publisher: { "@id": PERSON_ID },
  };
}

function buildPersonNode(lang: "en" | "tr"): Record<string, unknown> {
  return {
    "@type": "Person",
    "@id": PERSON_ID,
    name: SITE.author,
    alternateName: SITE.authorAlternateName,
    url: `${SITE_URL}/`,
    description: lang === "tr" ? SITE.descriptionTr : SITE.description,
    jobTitle: SITE.authorJobTitle,
    worksFor: {
      "@type": "Organization",
      name: SITE.authorWorksFor,
    },
    sameAs: SITE.authorSameAs,
  };
}

export function buildJsonLdGraph(input: JsonLdInput): Record<string, unknown> {
  const type = input.type ?? "website";
  const lang: "en" | "tr" = input.lang === "tr" ? "tr" : "en";
  const defaultDescription =
    lang === "tr" ? SITE.descriptionTr : SITE.description;

  const trimmedSlug = input.slug?.replace(/^\/+|\/+$/g, "");
  const pageUrl = input.canonicalURL
    ? toAbsoluteUrl(input.canonicalURL)
    : trimmedSlug
      ? toAbsoluteUrl(`/${trimmedSlug}/`)
      : `${SITE_URL}/`;

  const graph: Record<string, unknown>[] = [
    buildWebSiteNode(lang),
    buildPersonNode(lang),
  ];

  if (type === "article") {
    const customImage = input.imageURL?.trim();
    const imageUrl = customImage
      ? toAbsoluteUrl(customImage)
      : trimmedSlug
        ? toAbsoluteUrl(`/${trimmedSlug}/og.png`)
        : toAbsoluteUrl(SITE.ogImage);

    const datePublished = toIsoDate(input.date);
    const dateModified = toIsoDate(input.modifiedDate) ?? datePublished;
    const keywords = (input.tags ?? []).map(tag => tag.trim()).filter(Boolean);

    const blogPosting: Record<string, unknown> = {
      "@type": "BlogPosting",
      "@id": `${pageUrl}#article`,
      url: pageUrl,
      ...(input.title ? { headline: input.title } : {}),
      description: input.description || defaultDescription,
      image: imageUrl,
      ...(datePublished ? { datePublished } : {}),
      ...(dateModified ? { dateModified } : {}),
      inLanguage: lang,
      author: { "@id": PERSON_ID },
      publisher: { "@id": PERSON_ID },
      isPartOf: { "@id": WEBSITE_ID },
      mainEntityOfPage: {
        "@type": "WebPage",
        "@id": pageUrl,
      },
      ...(keywords.length > 0 ? { keywords } : {}),
    };

    graph.push(blogPosting);

    if (input.breadcrumbs && input.breadcrumbs.length > 0) {
      graph.push({
        "@type": "BreadcrumbList",
        "@id": `${pageUrl}#breadcrumb`,
        itemListElement: input.breadcrumbs.map((item, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: item.name,
          item: toAbsoluteUrl(item.url),
        })),
      });
    }
  } else if (type === "profile" || type === "person") {
    graph.push({
      "@type": "ProfilePage",
      "@id": `${pageUrl}#webpage`,
      url: pageUrl,
      name: input.title || SITE.author,
      description: input.description || defaultDescription,
      inLanguage: lang,
      isPartOf: { "@id": WEBSITE_ID },
      mainEntity: { "@id": PERSON_ID },
    });
  } else {
    graph.push({
      "@type": "WebPage",
      "@id": `${pageUrl}#webpage`,
      url: pageUrl,
      name: input.title || SITE.title,
      description: input.description || defaultDescription,
      inLanguage: lang,
      isPartOf: { "@id": WEBSITE_ID },
      about: { "@id": PERSON_ID },
    });
  }

  return {
    "@context": "https://schema.org",
    "@graph": graph,
  };
}

/**
 * Serialize JSON-LD safely for embedding inside an HTML <script> element.
 * Escapes characters that could prematurely close the script tag or break
 * HTML/JS parsing while remaining 100% valid RFC 8259 JSON.
 */
export function serializeJsonLd(schema: Record<string, unknown>): string {
  return JSON.stringify(schema)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

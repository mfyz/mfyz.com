import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import { parseGitHubRepo, rehypeLinkPreview } from "./rehype-link-preview.mjs";

const popoversSource = readFileSync(
  new URL("../../public/js/popovers.js", import.meta.url),
  "utf8"
);

function makeLinkNode(href, extraProps = {}) {
  return {
    type: "element",
    tagName: "a",
    properties: { href, ...extraProps },
    children: [{ type: "text", value: href }],
  };
}

function setupPopovers(html, { dark = false } = {}) {
  const dom = new JSDOM(html, {
    url: "https://mfyz.com/some-post/",
    runScripts: "outside-only",
  });
  if (dark) {
    dom.window.document.documentElement.classList.add("dark");
  }
  dom.window.requestAnimationFrame = cb => {
    cb();
    return 1;
  };
  dom.window.eval(popoversSource);
  dom.window.document.dispatchEvent(new dom.window.Event("DOMContentLoaded"));
  return dom;
}

describe("parseGitHubRepo", () => {
  it("parses GitHub repository root URLs", () => {
    expect(parseGitHubRepo("https://github.com/mfyz/mfyz.com")).toEqual({
      owner: "mfyz",
      repo: "mfyz.com",
    });
    expect(parseGitHubRepo("https://github.com/rails/solid_queue/")).toEqual({
      owner: "rails",
      repo: "solid_queue",
    });
    expect(
      parseGitHubRepo("http://github.com/mfyz/heroku-nodejs-express-helloworld")
    ).toEqual({
      owner: "mfyz",
      repo: "heroku-nodejs-express-helloworld",
    });
    expect(parseGitHubRepo("https://www.github.com/sql-js/sql.js/")).toEqual({
      owner: "sql-js",
      repo: "sql.js",
    });
    expect(
      parseGitHubRepo(
        "https://github.com/backnotprop/plannotator#html-artifacts-live-sites-and-guided-reviews"
      )
    ).toEqual({
      owner: "backnotprop",
      repo: "plannotator",
    });
    expect(
      parseGitHubRepo("https://github.com/mfyz/mfyz.com?tab=readme-ov-file")
    ).toEqual({
      owner: "mfyz",
      repo: "mfyz.com",
    });
    expect(parseGitHubRepo("https://github.com/mfyz/dotfiles.git")).toEqual({
      owner: "mfyz",
      repo: "dotfiles",
    });
  });

  it("parses GitHub repository sub-URLs", () => {
    const subUrls = [
      "https://github.com/mfyz/mfyz.com/blob/main/public/robots.txt",
      "https://github.com/mfyz/mfyz.com/blob/main/src/consts.js#L1-L10",
      "https://github.com/mfyz/mfyz.com/tree/main/src/components",
      "https://github.com/mfyz/mfyz.com/issues",
      "https://github.com/mfyz/mfyz.com/issues/42",
      "https://github.com/mfyz/mfyz.com/pull/76",
      "https://github.com/mfyz/mfyz.com/pull/76/files",
      "https://github.com/mfyz/mfyz.com/releases/tag/v1.0.0",
      "https://github.com/mfyz/mfyz.com/commit/9c703da",
      "https://github.com/mfyz/mfyz.com/compare/v1...v2",
      "https://github.com/mfyz/mfyz.com/discussions/10",
      "https://github.com/mfyz/mfyz.com/wiki/Home",
      "https://github.com/mfyz/mfyz.com/actions/workflows/ci.yml",
    ];

    for (const url of subUrls) {
      expect(parseGitHubRepo(url)).toEqual({
        owner: "mfyz",
        repo: "mfyz.com",
      });
    }
  });

  it("returns null for non-repository GitHub URLs and non-GitHub URLs", () => {
    const nonRepoUrls = [
      "",
      null,
      undefined,
      "/relative/path",
      "https://github.com",
      "https://github.com/",
      "https://github.com/mfyz",
      "https://github.com/swifteducation",
      "https://github.com/mfyz?tab=repositories",
      "https://github.com/search?q=topic%3Agoogle-apps-script",
      "https://github.com/features/actions",
      "https://github.com/topics/javascript",
      "https://github.com/orgs/vercel/repositories",
      "https://github.com/marketplace/actions/checkout",
      "https://github.com/settings/tokens",
      "https://github.com/sponsors/mfyz",
      "https://github.com/apps/dependabot",
      "https://github.com/explore",
      "https://github.com/trending/typescript",
      "https://gist.github.com/mfyz/123456",
      "https://raw.githubusercontent.com/mfyz/mfyz.com/main/README.md",
      "https://mfyz.github.io/project",
      "https://docs.github.com/en/actions",
      "https://gitlab.com/mfyz/mfyz.com",
      "mailto:test@github.com",
    ];

    for (const url of nonRepoUrls) {
      expect(parseGitHubRepo(url)).toBeNull();
    }
  });
});

describe("rehypeLinkPreview", () => {
  it("annotates GitHub repo root and sub-URL links with preview attributes", async () => {
    const rootLink = makeLinkNode("https://github.com/mfyz/mfyz.com");
    const blobLink = makeLinkNode(
      "https://github.com/mfyz/mfyz.com/blob/main/public/robots.txt"
    );
    const prLink = makeLinkNode(
      "https://github.com/coredevices/mobileapp/pull/373"
    );
    const profileLink = makeLinkNode("https://github.com/swifteducation");
    const topicLink = makeLinkNode("https://github.com/topics/astro");
    const internalLink = makeLinkNode("/example-post/");
    const externalLink = makeLinkNode("https://example.com/foo/bar");

    const tree = {
      type: "root",
      children: [
        rootLink,
        blobLink,
        prLink,
        profileLink,
        topicLink,
        internalLink,
        externalLink,
      ],
    };

    const postMap = new Map([
      [
        "/example-post/",
        { title: "Example Post", description: "Example description" },
      ],
    ]);

    const transform = rehypeLinkPreview({ postMap });
    await transform(tree);

    expect(rootLink.properties).toMatchObject({
      "data-preview-type": "github",
      "data-preview-repo": "mfyz/mfyz.com",
      "data-preview-title": "mfyz/mfyz.com",
      "data-preview-slug": "https://github.com/mfyz/mfyz.com",
      className: ["github-link"],
    });

    expect(blobLink.properties).toMatchObject({
      "data-preview-type": "github",
      "data-preview-repo": "mfyz/mfyz.com",
      "data-preview-title": "mfyz/mfyz.com",
      "data-preview-slug":
        "https://github.com/mfyz/mfyz.com/blob/main/public/robots.txt",
      className: ["github-link"],
    });

    expect(prLink.properties).toMatchObject({
      "data-preview-type": "github",
      "data-preview-repo": "coredevices/mobileapp",
      "data-preview-title": "coredevices/mobileapp",
      "data-preview-slug": "https://github.com/coredevices/mobileapp/pull/373",
      className: ["github-link"],
    });

    expect(internalLink.properties).toMatchObject({
      "data-preview-title": "Example Post",
      "data-preview-desc": "Example description",
      "data-preview-slug": "/example-post/",
      className: ["internal-link"],
    });

    expect(profileLink.properties["data-preview-type"]).toBeUndefined();
    expect(topicLink.properties["data-preview-type"]).toBeUndefined();
    expect(externalLink.properties["data-preview-type"]).toBeUndefined();
  });
});

describe("popovers.js GitHub preview rendering", () => {
  it("renders repo Socialify image and clean display URL for repo root and sub-URLs", () => {
    const dom = setupPopovers(`
      <a
        id="repo-root"
        class="github-link"
        href="https://github.com/mfyz/mfyz.com"
        data-preview-type="github"
        data-preview-repo="mfyz/mfyz.com"
        data-preview-title="mfyz/mfyz.com"
        data-preview-slug="https://github.com/mfyz/mfyz.com"
      >mfyz.com</a>
      <a
        id="repo-blob"
        class="github-link"
        href="https://github.com/mfyz/mfyz.com/blob/main/public/robots.txt"
        data-preview-type="github"
        data-preview-repo="mfyz/mfyz.com"
        data-preview-title="mfyz/mfyz.com"
        data-preview-slug="https://github.com/mfyz/mfyz.com/blob/main/public/robots.txt"
      >robots.txt</a>
      <a
        id="repo-hash"
        class="github-link"
        href="https://www.github.com/backnotprop/plannotator/blob/main/README.md#section-1"
        data-preview-type="github"
        data-preview-repo="backnotprop/plannotator"
        data-preview-title="backnotprop/plannotator"
        data-preview-slug="https://www.github.com/backnotprop/plannotator/blob/main/README.md#section-1"
      >plannotator</a>
    `);

    const doc = dom.window.document;
    const rootEl = doc.getElementById("repo-root");
    const blobEl = doc.getElementById("repo-blob");
    const hashEl = doc.getElementById("repo-hash");

    rootEl.dispatchEvent(new dom.window.MouseEvent("mouseenter"));
    const card = doc.querySelector(".link-preview");
    const img = card.querySelector(".link-preview-image");
    const urlEl = card.querySelector(".link-preview-url");
    const contentEl = card.querySelector(".link-preview-content");
    const titleEl = card.querySelector(".link-preview-title");
    const descEl = card.querySelector(".link-preview-desc");

    expect(card.classList.contains("github-preview")).toBe(true);
    expect(card.classList.contains("visible")).toBe(true);
    expect(img.getAttribute("src")).toBe(
      "https://socialify.git.ci/mfyz/mfyz.com/image?description=1&forks=1&language=1&name=1&owner=1&pattern=Plus&stargazers=1&theme=Light"
    );
    expect(contentEl.style.display).toBe("");
    expect(urlEl.style.display).toBe("block");
    expect(urlEl.textContent).toBe("github.com/mfyz/mfyz.com");
    expect(titleEl.style.display).toBe("none");
    expect(descEl.style.display).toBe("none");

    // Hover a sub-URL in the same repo
    blobEl.dispatchEvent(new dom.window.MouseEvent("mouseenter"));
    expect(img.getAttribute("src")).toBe(
      "https://socialify.git.ci/mfyz/mfyz.com/image?description=1&forks=1&language=1&name=1&owner=1&pattern=Plus&stargazers=1&theme=Light"
    );
    expect(urlEl.textContent).toBe(
      "github.com/mfyz/mfyz.com/blob/main/public/robots.txt"
    );

    // Hover a sub-URL with www. and #hash
    hashEl.dispatchEvent(new dom.window.MouseEvent("mouseenter"));
    expect(img.getAttribute("src")).toBe(
      "https://socialify.git.ci/backnotprop/plannotator/image?description=1&forks=1&language=1&name=1&owner=1&pattern=Plus&stargazers=1&theme=Light"
    );
    expect(urlEl.textContent).toBe(
      "github.com/backnotprop/plannotator/blob/main/README.md#section-1"
    );

    dom.window.close();
  });

  it("uses Dark Socialify theme in dark mode and resets card when switching to internal link", () => {
    const dom = setupPopovers(
      `
      <a
        id="gh-pr"
        class="github-link"
        href="https://github.com/coredevices/mobileapp/pull/373"
        data-preview-type="github"
        data-preview-title="coredevices/mobileapp"
        data-preview-slug="https://github.com/coredevices/mobileapp/pull/373"
      >PR #373</a>
      <a
        id="internal-post"
        class="internal-link"
        href="/my-post/"
        data-preview-title="My Blog Post"
        data-preview-desc="A helpful summary"
        data-preview-slug="/my-post/"
      >My Post</a>
    `,
      { dark: true }
    );

    const doc = dom.window.document;
    const ghEl = doc.getElementById("gh-pr");
    const internalEl = doc.getElementById("internal-post");

    // Hover GitHub PR link (without data-preview-repo to verify fallback)
    ghEl.dispatchEvent(new dom.window.MouseEvent("mouseenter"));
    const card = doc.querySelector(".link-preview");
    const img = card.querySelector(".link-preview-image");
    const urlEl = card.querySelector(".link-preview-url");
    const titleEl = card.querySelector(".link-preview-title");
    const descEl = card.querySelector(".link-preview-desc");

    expect(img.getAttribute("src")).toContain(
      "https://socialify.git.ci/coredevices/mobileapp/image?"
    );
    expect(img.getAttribute("src")).toContain("theme=Dark");
    expect(urlEl.textContent).toBe("github.com/coredevices/mobileapp/pull/373");

    // Switch to internal blog link
    internalEl.dispatchEvent(new dom.window.MouseEvent("mouseenter"));
    expect(card.classList.contains("github-preview")).toBe(false);
    expect(img.getAttribute("src")).toBe("/my-post/og.png");
    expect(titleEl.style.display).toBe("");
    expect(titleEl.textContent).toBe("My Blog Post");
    expect(descEl.style.display).toBe("");
    expect(descEl.textContent).toBe("A helpful summary");
    expect(urlEl.style.display).toBe("none");
    expect(urlEl.textContent).toBe("");

    dom.window.close();
  });
});

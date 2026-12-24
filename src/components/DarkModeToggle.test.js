import { describe, it, expect } from "vitest";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { JSDOM } from "jsdom";
import DarkModeToggle from "./DarkModeToggle.astro";
import Header from "./Header.astro";

async function renderToggleHtml() {
  const container = await AstroContainer.create();
  return container.renderToString(DarkModeToggle, {
    request: new Request("https://mfyz.com/"),
  });
}

function createMatchMedia(initialMatches = false) {
  let matches = initialMatches;
  const listeners = new Set();

  const mediaQueryList = {
    get matches() {
      return matches;
    },
    media: "(prefers-color-scheme: dark)",
    addEventListener(event, handler) {
      if (event === "change") listeners.add(handler);
    },
    removeEventListener(event, handler) {
      if (event === "change") listeners.delete(handler);
    },
    addListener(handler) {
      listeners.add(handler);
    },
    removeListener(handler) {
      listeners.delete(handler);
    },
  };

  return {
    matchMedia: () => mediaQueryList,
    setMatches(nextMatches) {
      matches = nextMatches;
      for (const listener of listeners) {
        listener({ matches });
      }
    },
  };
}

function runInlineScripts(dom) {
  const scripts = dom.window.document.querySelectorAll("script");
  for (const script of scripts) {
    if (script.textContent) {
      dom.window.eval(script.textContent);
    }
  }
}

function mountToggle(
  html,
  { savedTheme = null, prefersDark = false, dispatchPageLoad = true } = {}
) {
  const dom = new JSDOM(`<!doctype html><html><body>${html}</body></html>`, {
    url: "https://mfyz.com/",
    runScripts: "outside-only",
  });

  if (savedTheme !== null) {
    dom.window.localStorage.setItem("theme", savedTheme);
  }

  const media = createMatchMedia(prefersDark);
  dom.window.matchMedia = media.matchMedia;

  runInlineScripts(dom);

  if (dispatchPageLoad) {
    dom.window.document.dispatchEvent(new dom.window.Event("astro:page-load"));
  }

  return { dom, media };
}

function getToggleElements(dom) {
  const doc = dom.window.document;
  return {
    root: doc.documentElement,
    button: doc.getElementById("dark-mode-toggle"),
    sunIcon: doc.getElementById("sun-icon"),
    moonIcon: doc.getElementById("moon-icon"),
  };
}

describe("DarkModeToggle component", () => {
  it("renders inside Header with accessible toggle attributes", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(Header, {
      request: new Request("https://mfyz.com/"),
    });

    const dom = new JSDOM(html);
    const button = dom.window.document.getElementById("dark-mode-toggle");

    expect(button).not.toBeNull();
    expect(button.getAttribute("aria-label")).toBe("Toggle dark mode");
    expect(button.getAttribute("aria-pressed")).toBe("false");
  });

  it("synchronizes aria-pressed on initial render after theme initialization", async () => {
    const html = await renderToggleHtml();

    const lightDefault = mountToggle(html, { prefersDark: false });
    const lightEls = getToggleElements(lightDefault.dom);
    expect(lightEls.root.classList.contains("dark")).toBe(false);
    expect(lightEls.button.getAttribute("aria-pressed")).toBe("false");
    expect(lightEls.moonIcon.classList.contains("hidden")).toBe(false);
    expect(lightEls.sunIcon.classList.contains("hidden")).toBe(true);

    const darkSystem = mountToggle(html, {
      prefersDark: true,
      dispatchPageLoad: false,
    });
    const darkSystemEls = getToggleElements(darkSystem.dom);
    expect(darkSystemEls.root.classList.contains("dark")).toBe(true);
    expect(darkSystemEls.button.getAttribute("aria-pressed")).toBe("true");
    expect(darkSystemEls.sunIcon.classList.contains("hidden")).toBe(false);
    expect(darkSystemEls.moonIcon.classList.contains("hidden")).toBe(true);

    const savedDark = mountToggle(html, {
      savedTheme: "dark",
      prefersDark: false,
    });
    const savedDarkEls = getToggleElements(savedDark.dom);
    expect(savedDarkEls.root.classList.contains("dark")).toBe(true);
    expect(savedDarkEls.button.getAttribute("aria-pressed")).toBe("true");

    const savedLight = mountToggle(html, {
      savedTheme: "light",
      prefersDark: true,
    });
    const savedLightEls = getToggleElements(savedLight.dom);
    expect(savedLightEls.root.classList.contains("dark")).toBe(false);
    expect(savedLightEls.button.getAttribute("aria-pressed")).toBe("false");
  });

  it("keeps aria-pressed synchronized when toggling theme", async () => {
    const html = await renderToggleHtml();
    const { dom } = mountToggle(html, { prefersDark: false });
    const { root, button, sunIcon, moonIcon } = getToggleElements(dom);

    expect(button.getAttribute("aria-pressed")).toBe("false");

    button.click();
    expect(root.classList.contains("dark")).toBe(true);
    expect(dom.window.localStorage.getItem("theme")).toBe("dark");
    expect(button.getAttribute("aria-pressed")).toBe("true");
    expect(sunIcon.classList.contains("hidden")).toBe(false);
    expect(moonIcon.classList.contains("hidden")).toBe(true);

    button.click();
    expect(root.classList.contains("dark")).toBe(false);
    expect(dom.window.localStorage.getItem("theme")).toBe("light");
    expect(button.getAttribute("aria-pressed")).toBe("false");
    expect(moonIcon.classList.contains("hidden")).toBe(false);
    expect(sunIcon.classList.contains("hidden")).toBe(true);
  });

  it("keeps aria-pressed and click toggling synchronized across Astro navigation", async () => {
    const html = await renderToggleHtml();
    const { dom } = mountToggle(html, { prefersDark: false });

    // Switch to dark mode on initial page
    getToggleElements(dom).button.click();
    expect(getToggleElements(dom).button.getAttribute("aria-pressed")).toBe(
      "true"
    );

    // Simulate Astro ClientRouter swap to a fresh page
    dom.window.document.documentElement.classList.remove("dark");
    dom.window.document.body.innerHTML = html;
    dom.window.document.dispatchEvent(new dom.window.Event("astro:after-swap"));

    let navEls = getToggleElements(dom);
    expect(navEls.root.classList.contains("dark")).toBe(true);
    expect(navEls.button.getAttribute("aria-pressed")).toBe("true");
    expect(navEls.sunIcon.classList.contains("hidden")).toBe(false);
    expect(navEls.moonIcon.classList.contains("hidden")).toBe(true);

    // ClientRouter re-executes inline scripts and fires astro:page-load
    runInlineScripts(dom);
    dom.window.document.dispatchEvent(new dom.window.Event("astro:page-load"));

    navEls = getToggleElements(dom);
    expect(navEls.root.classList.contains("dark")).toBe(true);
    expect(navEls.button.getAttribute("aria-pressed")).toBe("true");

    // Clicking once after navigation must toggle cleanly without duplicate listeners
    navEls.button.click();
    expect(navEls.root.classList.contains("dark")).toBe(false);
    expect(navEls.button.getAttribute("aria-pressed")).toBe("false");
    expect(dom.window.localStorage.getItem("theme")).toBe("light");

    // Simulate a second navigation in light mode
    dom.window.document.body.innerHTML = html;
    dom.window.document.dispatchEvent(new dom.window.Event("astro:after-swap"));
    runInlineScripts(dom);
    dom.window.document.dispatchEvent(new dom.window.Event("astro:page-load"));

    navEls = getToggleElements(dom);
    expect(navEls.root.classList.contains("dark")).toBe(false);
    expect(navEls.button.getAttribute("aria-pressed")).toBe("false");

    navEls.button.click();
    expect(navEls.root.classList.contains("dark")).toBe(true);
    expect(navEls.button.getAttribute("aria-pressed")).toBe("true");
  });

  it("updates aria-pressed on system theme changes when no user preference is saved", async () => {
    const html = await renderToggleHtml();
    const { dom, media } = mountToggle(html, { prefersDark: false });

    expect(getToggleElements(dom).button.getAttribute("aria-pressed")).toBe(
      "false"
    );

    media.setMatches(true);
    expect(getToggleElements(dom).root.classList.contains("dark")).toBe(true);
    expect(getToggleElements(dom).button.getAttribute("aria-pressed")).toBe(
      "true"
    );

    // Navigate and verify system changes still target the newly swapped button
    dom.window.document.documentElement.classList.remove("dark");
    dom.window.document.body.innerHTML = html;
    dom.window.document.dispatchEvent(new dom.window.Event("astro:after-swap"));
    runInlineScripts(dom);
    dom.window.document.dispatchEvent(new dom.window.Event("astro:page-load"));

    media.setMatches(false);
    expect(getToggleElements(dom).root.classList.contains("dark")).toBe(false);
    expect(getToggleElements(dom).button.getAttribute("aria-pressed")).toBe(
      "false"
    );
  });
});

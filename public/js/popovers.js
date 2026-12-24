/**
 * Popovers — Link Preview Cards + Glossary Term Tooltips
 * Shared positioning and hover logic for both popover types.
 */

(function () {
  // ── Shared state ──────────────────────────────────────────────
  let activeCard = null; // Currently visible card element
  let activeTrigger = null; // Element that triggered the card
  let hideTimeout = null;

  // ── Shared helpers ────────────────────────────────────────────

  function positionCard(trigger, card, cardWidth) {
    const rect = trigger.getBoundingClientRect();
    const gap = 8;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cardHeight = card.offsetHeight || 200;

    let left = rect.left;
    let top = rect.bottom + gap;

    if (left + cardWidth > vw - 16) left = vw - cardWidth - 16;
    if (left < 16) left = 16;
    if (top + cardHeight > vh - 16) top = rect.top - cardHeight - gap;
    if (top < 16) top = 16;

    card.style.left = left + "px";
    card.style.top = top + "px";
  }

  function hideActive() {
    if (activeCard) activeCard.classList.remove("visible");
    activeTrigger = null;
    activeCard = null;
  }

  function scheduleHide() {
    hideTimeout = setTimeout(hideActive, 100);
  }

  function cancelHide() {
    if (hideTimeout) {
      clearTimeout(hideTimeout);
      hideTimeout = null;
    }
  }

  // ── Link Preview Cards ────────────────────────────────────────

  let linkPreviewCard = null;

  function formatGitHubDisplayUrl(url) {
    if (!url) return "";
    try {
      var parsed = new URL(url);
      var host = parsed.hostname.replace(/^www\./i, "");
      var path = parsed.pathname.replace(/\/+$/, "");
      return host + path + parsed.search + parsed.hash;
    } catch (e) {
      return url.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/+$/, "");
    }
  }

  function getGitHubRepoPath(link, slug, title) {
    if (link.dataset.previewRepo) return link.dataset.previewRepo;
    if (title && /^[^/]+\/[^/]+$/.test(title)) return title;
    var rawUrl = slug || link.href;
    if (!rawUrl) return "";
    try {
      var parsed = new URL(rawUrl);
      var segments = parsed.pathname.split("/").filter(Boolean);
      if (segments.length >= 2) {
        return segments[0] + "/" + segments[1].replace(/\.git$/i, "");
      }
    } catch (e) {
      // Fall through
    }
    return "";
  }

  function getLinkPreviewCard() {
    if (linkPreviewCard) return linkPreviewCard;
    const card = document.createElement("div");
    card.className = "link-preview";
    card.innerHTML =
      '<img class="link-preview-image" alt="" />' +
      '<div class="link-preview-content">' +
      '<h3 class="link-preview-title"></h3>' +
      '<p class="link-preview-desc"></p>' +
      '<p class="link-preview-url"></p>' +
      "</div>";
    var img = card.querySelector(".link-preview-image");
    img.addEventListener("load", function () {
      if (activeCard === card && activeTrigger) {
        positionCard(activeTrigger, card, 480);
      }
    });
    card.addEventListener("mouseenter", cancelHide);
    card.addEventListener("mouseleave", scheduleHide);
    document.body.appendChild(card);
    linkPreviewCard = card;
    return card;
  }

  function showLinkPreview(link) {
    var title = link.dataset.previewTitle;
    var desc = link.dataset.previewDesc;
    var slug = link.dataset.previewSlug;
    var type = link.dataset.previewType;

    cancelHide();
    if (activeTrigger && activeTrigger !== link) hideActive();

    var card = getLinkPreviewCard();
    var titleEl = card.querySelector(".link-preview-title");
    var descEl = card.querySelector(".link-preview-desc");
    var urlEl = card.querySelector(".link-preview-url");
    var img = card.querySelector(".link-preview-image");
    var contentEl = card.querySelector(".link-preview-content");

    if (type === "github") {
      // GitHub preview — Socialify repo card image + full hovered URL
      var repoPath = getGitHubRepoPath(link, slug, title);
      if (!repoPath) return;
      var isDark = document.documentElement.classList.contains("dark");
      var theme = isDark ? "Dark" : "Light";
      var nextSrc =
        "https://socialify.git.ci/" +
        repoPath +
        "/image?description=1&forks=1&language=1&name=1&owner=1&pattern=Plus&stargazers=1&theme=" +
        theme;
      if (img.getAttribute("src") !== nextSrc) {
        img.setAttribute("src", nextSrc);
      }
      img.alt = repoPath;
      img.style.display = "block";
      titleEl.textContent = "";
      titleEl.style.display = "none";
      descEl.textContent = "";
      descEl.style.display = "none";
      urlEl.textContent = formatGitHubDisplayUrl(slug || link.href);
      urlEl.style.display = "block";
      contentEl.style.display = "";
      card.classList.add("github-preview");
    } else {
      // Internal link preview
      if (!title || !desc) return;
      titleEl.textContent = title;
      titleEl.style.display = "";
      descEl.textContent = desc;
      descEl.style.display = "";
      urlEl.textContent = "";
      urlEl.style.display = "none";
      if (slug) {
        var ogSrc = slug + (slug.endsWith("/") ? "" : "/") + "og.png";
        if (img.getAttribute("src") !== ogSrc) {
          img.setAttribute("src", ogSrc);
        }
        img.alt = title;
        img.style.display = "block";
      } else {
        img.style.display = "none";
      }
      contentEl.style.display = "";
      card.classList.remove("github-preview");
    }

    positionCard(link, card, 480);
    activeTrigger = link;
    activeCard = card;
    requestAnimationFrame(function () {
      card.classList.add("visible");
    });
  }

  // ── Glossary Popovers ─────────────────────────────────────────

  let glossaryCard = null;

  function getGlossaryCard() {
    if (glossaryCard) return glossaryCard;
    var card = document.createElement("div");
    card.className = "glossary-popover";
    card.innerHTML =
      '<div class="glossary-popover-term"></div>' +
      '<div class="glossary-popover-desc"></div>';
    card.addEventListener("mouseenter", cancelHide);
    card.addEventListener("mouseleave", scheduleHide);
    document.body.appendChild(card);
    glossaryCard = card;
    return card;
  }

  function showGlossary(span) {
    var term = span.dataset.glossaryTerm;
    var desc = span.dataset.glossaryDesc;
    if (!term || !desc) return;

    cancelHide();
    if (activeTrigger && activeTrigger !== span) hideActive();

    var card = getGlossaryCard();
    card.querySelector(".glossary-popover-term").textContent = term;
    card.querySelector(".glossary-popover-desc").innerHTML = desc;

    positionCard(span, card, 320);
    activeTrigger = span;
    activeCard = card;
    requestAnimationFrame(function () {
      card.classList.add("visible");
    });
  }

  // ── Event wiring ──────────────────────────────────────────────

  function init() {
    // After view transitions, old card elements may be detached from DOM.
    // Reset references so they get recreated fresh.
    if (linkPreviewCard && !document.body.contains(linkPreviewCard)) {
      linkPreviewCard = null;
    }
    if (glossaryCard && !document.body.contains(glossaryCard)) {
      glossaryCard = null;
    }
    hideActive();

    // Link previews (internal + GitHub)
    document
      .querySelectorAll(
        "a.internal-link[data-preview-title], a.github-link[data-preview-type='github']"
      )
      .forEach(function (link) {
        link.addEventListener("mouseenter", function () {
          showLinkPreview(link);
        });
        link.addEventListener("mouseleave", scheduleHide);
      });

    // Glossary terms
    document
      .querySelectorAll("span.glossary-term[data-glossary-term]")
      .forEach(function (span) {
        span.addEventListener("mouseenter", function () {
          showGlossary(span);
        });
        span.addEventListener("mouseleave", scheduleHide);
      });
  }

  // Reposition on scroll/resize
  window.addEventListener("scroll", function () {
    if (activeTrigger && activeCard) {
      var w = activeCard === glossaryCard ? 320 : 480;
      positionCard(activeTrigger, activeCard, w);
    }
  });
  window.addEventListener("resize", function () {
    if (activeTrigger && activeCard) {
      var w = activeCard === glossaryCard ? 320 : 480;
      positionCard(activeTrigger, activeCard, w);
    }
  });

  // Init on load + Astro view transitions
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
  document.addEventListener("astro:page-load", init);
})();

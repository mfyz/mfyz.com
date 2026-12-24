import { visit } from 'unist-util-visit';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import matter from 'gray-matter';

let postMapCache = null;

/**
 * Build a map of blog posts by slug
 * This reads the content directory directly without relying on Astro APIs
 */
async function buildPostMap() {
  if (postMapCache) return postMapCache;

  const postMap = new Map();
  const contentDir = join(process.cwd(), 'src/content/blog');

  async function scanDirectory(dir, prefix = '') {
    const entries = await readdir(dir, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = join(dir, entry.name);

      if (entry.isDirectory()) {
        // Recursively scan subdirectories
        await scanDirectory(fullPath, prefix ? `${prefix}/${entry.name}` : entry.name);
      } else if (entry.name.endsWith('.md') || entry.name.endsWith('.mdx')) {
        // Extract slug from filename (remove date prefix and extension)
        const slug = entry.name
          .replace(/^\d{4}-\d{2}-\d{2}-/, '') // Remove YYYY-MM-DD-
          .replace(/\.(md|mdx)$/, ''); // Remove extension

        try {
          const content = await readFile(fullPath, 'utf-8');
          const { data } = matter(content);

          // Skip hidden posts
          if (data.hidden) continue;

          // Store with both forms
          postMap.set(`/${slug}`, data);
          postMap.set(`/${slug}/`, data);
        } catch (err) {
          // Skip files that can't be parsed
        }
      }
    }
  }

  await scanDirectory(contentDir);
  postMapCache = postMap;
  return postMap;
}

const GITHUB_RESERVED_OWNERS = new Set([
  'about',
  'account',
  'advisories',
  'apps',
  'blog',
  'codespaces',
  'collections',
  'contact',
  'customer-stories',
  'discussions',
  'enterprise',
  'events',
  'explore',
  'features',
  'gist',
  'gists',
  'issues',
  'join',
  'login',
  'logout',
  'marketplace',
  'new',
  'notifications',
  'organizations',
  'orgs',
  'pricing',
  'pulls',
  'readme',
  'releases',
  'resources',
  'search',
  'security',
  'sessions',
  'settings',
  'signup',
  'site',
  'solutions',
  'sponsors',
  'stars',
  'team',
  'topics',
  'trending',
  'users',
  'watching',
  'why-github',
]);

/**
 * Parse a GitHub repository URL (root or sub-URL such as /blob, /tree,
 * /issues, /pull, /releases, etc.) into { owner, repo }.
 * Returns null for non-repo URLs (user profiles, search, reserved GitHub pages, etc.).
 */
export function parseGitHubRepo(url) {
  if (!url || typeof url !== 'string') return null;

  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  if (host !== 'github.com' && host !== 'www.github.com') {
    return null;
  }

  const segments = parsed.pathname.split('/').filter(Boolean);
  if (segments.length < 2) return null;

  const owner = segments[0];
  const repo = segments[1].replace(/\.git$/i, '');

  if (
    !owner ||
    !repo ||
    owner === '.' ||
    owner === '..' ||
    repo === '.' ||
    repo === '..' ||
    GITHUB_RESERVED_OWNERS.has(owner.toLowerCase())
  ) {
    return null;
  }

  return { owner, repo };
}

/**
 * Rehype plugin to add preview data attributes to internal blog post links
 * and GitHub repository links (including sub-URLs). Enables hover preview cards.
 */
export function rehypeLinkPreview(options = {}) {
  const { postMap: providedPostMap } = options;

  return async (tree) => {
    const postMap = providedPostMap ?? (await buildPostMap());

    visit(tree, 'element', (node) => {
      if (node.tagName !== 'a') return;

      const href = node.properties?.href;
      if (!href || typeof href !== 'string') return;

      const existingClass = node.properties.className || [];
      const addClass = (cls) => {
        node.properties.className = Array.isArray(existingClass)
          ? [...existingClass, cls]
          : [existingClass, cls];
      };

      // Check for GitHub repo links (root or sub-URLs)
      const ghRepo = parseGitHubRepo(href);
      if (ghRepo) {
        const repoPath = `${ghRepo.owner}/${ghRepo.repo}`;
        node.properties['data-preview-type'] = 'github';
        node.properties['data-preview-repo'] = repoPath;
        node.properties['data-preview-title'] = repoPath;
        node.properties['data-preview-slug'] = href;
        addClass('github-link');
        return;
      }

      // Only process internal links (start with /, not //, not http)
      if (!href.startsWith('/') || href.startsWith('//')) {
        return;
      }

      // Look up the post
      const post = postMap.get(href);
      if (!post) return;

      // Add preview data attributes
      node.properties['data-preview-title'] = post.title || '';
      node.properties['data-preview-desc'] = post.description || '';
      // Store the href so we can construct OG image URL client-side
      node.properties['data-preview-slug'] = href;

      // Add a class to mark it as an internal link with preview
      addClass('internal-link');
    });
  };
}

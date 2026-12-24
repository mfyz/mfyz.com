const GITHUB_REPO = "mfyz/mfyz.com";
const GITHUB_BRANCH = "main";
const BLOG_CONTENT_DIR = "src/content/blog";

function normalizePostId(postId: string): string {
  return postId.replace(/^\/+/, "");
}

export function getPostGithubEditUrl(postId: string): string {
  return `https://github.com/${GITHUB_REPO}/edit/${GITHUB_BRANCH}/${BLOG_CONTENT_DIR}/${normalizePostId(postId)}`;
}

export function getPostRawMarkdownUrl(postId: string): string {
  return `https://raw.githubusercontent.com/${GITHUB_REPO}/${GITHUB_BRANCH}/${BLOG_CONTENT_DIR}/${normalizePostId(postId)}`;
}

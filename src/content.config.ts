import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const blog = defineCollection({
  loader: glob({
    pattern: "**/*.{md,mdx}",
    base: "./src/content/blog",
    // Preserve relative file path (with extension) as `id` to match legacy
    // collection IDs used for language detection (`tr/...`) and GitHub source links.
    generateId: ({ entry }) => entry,
  }),
  // Type-check frontmatter using a schema
  schema: z
    .object({
      title: z.string(),
      description: z.string(),
      slug: z.string().optional(),
      lang: z.string().optional(),
      // Transform string to Date object
      date: z.coerce.date(),
      imageURL: z.string().optional(),
      tags: z.array(z.string()),
      hidden: z.boolean().optional().default(false),
      // Social media post text (max 255 chars)
      social_post: z
        .string()
        .max(255, "Social post must be 255 characters or less")
        .optional(),
    })
    .refine((data) => data.date.getFullYear() < 2026 || !!data.social_post, {
      message: "social_post is required for posts dated 2026 and later",
      path: ["social_post"],
    }),
});

export const collections = { blog };

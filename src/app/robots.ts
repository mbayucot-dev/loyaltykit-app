import type { MetadataRoute } from "next";

// Keep the authenticated app surface out of crawler indexes.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      disallow: [
        "/members",
        "/staff",
        "/rewards",
        "/campaigns",
        "/chat",
        "/transactions",
        "/settings",
      ],
    },
  };
}

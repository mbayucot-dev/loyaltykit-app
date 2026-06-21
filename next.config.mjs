const config = {
  // Don't advertise the framework — one less fingerprinting signal.
  poweredByHeader: false,
  // Self-contained server bundle for a slim Docker runtime (copies into the image).
  output: "standalone",
  reactStrictMode: true,

  // Allowlist hosts for tenant logos. A wildcard here is an SSRF/abuse vector
  // for the image optimizer — keep this tight and add hosts as needed.
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "placehold.co" }, // seeded tenant logos
    ],
  },

  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          // Content-Security-Policy is enforced per-request from the proxy with a fresh
          // nonce — see src/lib/csp.ts (policy) and src/proxy.ts (nonce minting). It can't
          // live here because a static header can't carry a per-request nonce.
        ],
      },
    ];
  },
};

export default config;

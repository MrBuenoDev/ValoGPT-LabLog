/** @type {import('next').NextConfig} */
const nextConfig = {
  // Emits .next/standalone — a self-contained server bundle used by the Docker image
  output: "standalone",
  // pdf-parse -> pdfjs-dist loads canvas shims dynamically, which Next's file
  // tracer cannot see; force-include them so PDF extraction works in the
  // standalone/Docker build.
  // pdf-parse -> pdfjs-dist is ESM-only and crashes webpack in dev mode
  // ("Object.defineProperty called on non-object"); load it natively at
  // runtime instead of bundling.
  experimental: {
    serverComponentsExternalPackages: ["pdf-parse", "pdfjs-dist", "@napi-rs/canvas"],
    outputFileTracingIncludes: {
      "/api/audit": [
        "./node_modules/pdf-parse/**",
        "./node_modules/pdfjs-dist/**",
        "./node_modules/@napi-rs/**",
      ],
      "/api/extract": [
        "./node_modules/pdf-parse/**",
        "./node_modules/pdfjs-dist/**",
        "./node_modules/@napi-rs/**",
      ],
    },
  },
};

export default nextConfig;

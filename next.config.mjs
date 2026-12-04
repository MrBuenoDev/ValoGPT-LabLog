/** @type {import('next').NextConfig} */
const nextConfig = {
  // Emits .next/standalone — a self-contained server bundle used by the Docker image
  output: "standalone",
  // pdf-parse -> pdfjs-dist loads canvas shims dynamically, which Next's file
  // tracer cannot see; force-include them so PDF extraction works in the
  // standalone/Docker build.
  experimental: {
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

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Product photography will eventually be served from a CDN / object store.
  // Add the hostname here when you switch <ProductVisual /> placeholders for <Image /> tags.
  images: { remotePatterns: [] },

  // The Pinecone SDK reaches for node:stream (Readable.fromWeb) at runtime.
  // Webpack bundling rewrites that into something undefined, which surfaces as
  // "Cannot read properties of undefined (reading 'fromWeb')" the first time
  // chatStream() is called. Leaving the package external keeps it on the real
  // Node require, which is what it expects.
  experimental: {
    serverComponentsExternalPackages: ["@pinecone-database/pinecone"],
  },

};

export default nextConfig;

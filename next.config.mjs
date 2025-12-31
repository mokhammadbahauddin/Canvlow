/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  // SECURITY: Request body size limits
  experimental: {
    serverActions: {
      bodySizeLimit: '2mb', // Limit server action payloads
    },
  },
  // API route body size limit (for canvas data, etc.)
  api: {
    bodyParser: {
      sizeLimit: '4mb', // Reasonable limit for canvas data
    },
  },
}

export default nextConfig

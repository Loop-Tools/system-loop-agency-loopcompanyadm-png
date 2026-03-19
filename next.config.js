/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    domains: ['res.cloudinary.com', 'pbs.twimg.com', 'scontent.instagram.com'],
  },
  // Allow large file uploads (up to 200MB)
  experimental: {
    serverActions: {
      bodySizeLimit: '200mb',
    },
  },
}

module.exports = nextConfig

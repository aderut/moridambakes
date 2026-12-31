/** @type {import('next').NextConfig} */
const nextConfig = {
    images: {
      // Serve pictures straight from where they are stored (Supabase / your site)
      // instead of re-processing them on first view, which was making the first
      // load of every picture slow. Uploads are now shrunk before saving.
      unoptimized: true,
      remotePatterns: [
        { protocol: "https", hostname: "*.supabase.co" },
        { protocol: "https", hostname: "images.unsplash.com" },
      ],
    },
  };
  
  module.exports = nextConfig;
  
/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Standalone build keeps the Docker image small (only needed runtime files).
  output: 'standalone',
};

export default nextConfig;

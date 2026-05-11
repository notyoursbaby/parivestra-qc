/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ["groq-sdk", "@google/generative-ai"],
  },
};

module.exports = nextConfig;

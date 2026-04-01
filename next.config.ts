import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  // Allow access from any device on the local network
  allowedDevOrigins: ['192.168.19.13', '192.168.100.161'],
};

export default nextConfig;

const NOINDEX_API_SOURCES = [
    '/api/posts/:path*',
    '/api/artposts/:path*',
    '/api/noteqs/:path*',
    '/api/songs/:path*',
    '/api/tags/:path*',
    '/api/photos/:path*',
    '/api/auth/:path*',
    '/api/health',
    '/api/images',
]

/** @type {import('next').NextConfig} */
const nextConfig = {
    transpilePackages: ['next-mdx-remote'],
    allowedDevOrigins: ['172.21.98.95'],
    images: {
        // Uploads resize in /api/images/[id]; Unsplash resizes on its own CDN.
        // Nothing goes through /_next/image, so formats/remotePatterns are
        // unused and removed.
        loader: 'custom',
        loaderFile: './src/lib/shared/image-loader.ts',
        deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2560],
        imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    },
    async headers() {
        return [
            {
                source: '/:path*',
                headers: [
                    {
                        key: 'X-Content-Type-Options',
                        value: 'nosniff',
                    },
                    {
                        key: 'X-Frame-Options',
                        value: 'DENY',
                    },
                    {
                        key: 'Referrer-Policy',
                        value: 'strict-origin-when-cross-origin',
                    },
                    {
                        key: 'Strict-Transport-Security',
                        value: 'max-age=63072000; includeSubDomains',
                    },
                ],
            },
            ...NOINDEX_API_SOURCES.map((source) => ({
                source,
                headers: [
                    {
                        key: 'X-Robots-Tag',
                        value: 'noindex, nofollow',
                    },
                ],
            })),
        ]
    },
}

export default nextConfig

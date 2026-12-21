import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: false,
  },
  eslint: {
    // Aligné avec `npm run check` : le build échoue si ESLint échoue.
    ignoreDuringBuilds: false,
  },
  // Artefact Docker / App Hosting : serveur Node autonome avec `node server.js`.
  output: "standalone",
  serverExternalPackages: ["pdfkit"],
  // PDFKit charge Helvetica.* + AFM au runtime même avec TTF custom.
  outputFileTracingIncludes: {
    "/api/club/registration/[id]/invoice": [
      "./public/fonts/payment-receipt/**/*",
      "./public/sqyping-logo.png",
      "./node_modules/pdfkit/js/data/**/*",
      "./node_modules/pdfkit/js/standard-fonts/**/*",
    ],
    "/api/club/registration/[id]/invoice/[invoiceId]": [
      "./public/fonts/payment-receipt/**/*",
      "./public/sqyping-logo.png",
      "./node_modules/pdfkit/js/data/**/*",
      "./node_modules/pdfkit/js/standard-fonts/**/*",
    ],
    "/api/club/registration/[id]/payment-receipt": [
      "./public/fonts/payment-receipt/**/*",
      "./public/sqyping-logo.png",
      "./node_modules/pdfkit/js/data/**/*",
      "./node_modules/pdfkit/js/standard-fonts/**/*",
    ],
    "/api/club/registration/[id]/aid-receipt/[aidType]": [
      "./public/fonts/payment-receipt/**/*",
      "./public/sqyping-logo.png",
      "./node_modules/pdfkit/js/data/**/*",
      "./node_modules/pdfkit/js/standard-fonts/**/*",
    ],
    "/api/club/registration/[id]/registration-certificate": [
      "./public/fonts/payment-receipt/**/*",
      "./public/sqyping-logo.png",
      "./public/club-registration/registration-certificate-signature.jpg",
      "./node_modules/pdfkit/js/data/**/*",
      "./node_modules/pdfkit/js/standard-fonts/**/*",
    ],
  },
  // Identifiant unique par build pour invalider le cache navigateur/CDN entre déploiements.
  generateBuildId: async () => `build-${Date.now()}`,
  // Désactivé par défaut : limite l’exposition du source client en prod. Réactiver ponctuellement
  // pour du debug ou si un outil (ex. Sentry) nécessite des source maps côté navigateur.
  productionBrowserSourceMaps: false,
  // Les variables NEXT_PUBLIC_* sont injectées par Next.js depuis `process.env` au build
  // (.env.local, CI, apphosting.yaml). Ne pas dupliquer de valeurs par défaut ici (voir Epic E).
  async headers() {
    const securityHeaders = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      {
        key: "Permissions-Policy",
        value: "camera=(), microphone=(), geolocation=()",
      },
    ];
    if (process.env.NODE_ENV === "production") {
      securityHeaders.push({
        key: "Strict-Transport-Security",
        value: "max-age=15552000; includeSubDomains",
      });
    }
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;

import type { NextConfig } from "next";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { securityHeaders } from "./src/lib/securityHeaders";

// Wersja Next.js, na której powstaje TA paczka. Trafia do kodu jako
// `process.env.HAU_NEXT_BUILD_VERSION`, a `lib/runtimeCheck.ts` porównuje ją
// z wersją w `node_modules` serwera. Rozjazd (np. nowy build, a na hostingu
// nie kliknięto „Uruchom NPM Install”) daje 500 na favicon, manifeście
// i statycznych trasach /api, choć strony działają.
const nextBuildVersion = (() => {
  try {
    return JSON.parse(readFileSync(join(process.cwd(), "node_modules/next/package.json"), "utf8")).version as string;
  } catch {
    return "";
  }
})();

const isDev = process.env.NODE_ENV !== "production";

const nextConfig: NextConfig = {
  env: {
    HAU_NEXT_BUILD_VERSION: nextBuildVersion,
  },
  experimental: {
    middlewareClientMaxBodySize: '100mb', // lub np. '100mb'
    // Panel admina wysyła przez server actions zdjęcia produktów (do 10 MB)
    // i treść CSV do suchej próby importu — domyślny limit to 1 MB.
    serverActions: {
      bodySizeLimit: '12mb',
    },
  },
  // Lint pilnuje builda: `npm run lint` jest czysty (same ostrzeżenia), więc
  // realny błąd zatrzyma deploy, zamiast wjechać na produkcję.
  eslint: {
    ignoreDuringBuilds: false,
  },
  // Konfiguracja dla dynamic export
  output: 'standalone',
  
  // Pozostałe opcje
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'img.clerk.com' ,
      },
      {
        protocol: 'https',
        hostname: 'cdn.sanity.io' ,
      },
      // Miniatury filmów z YouTube w poradnikach (komponent guides/VideoPlayer).
      // Bez tego wpisu next/image rzuca "hostname is not configured" i kafelek
      // z filmem wywala całą stronę poradnika.
      {
        protocol: 'https',
        hostname: 'i.ytimg.com' ,
      },
    ],
  },
  // Optymalizacja dla produkcji
  poweredByHeader: false,
  compress: true,

  /**
   * Stare (angielskie) adresy → polskie. Stałe przekierowania (308 — dla
   * Google to samo co 301: przenosi pozycję strony na nowy adres). Parametry
   * zapytania (`?variant=`, `?payment=`, `?q=`, `?redirect_url=`) przechodzą
   * dalej same. Potrzebne dla linków w wysłanych mailach, zakładek klientów,
   * linków w treściach Sanity (banery, poradniki, kampanie) i zaindeksowanych
   * adresów. Nowe linki w kodzie pisz od razu po polsku. Lista adresów:
   * CLAUDE.md → „Adresy URL (polskie)”.
   */
  async redirects() {
    const moved: Array<[string, string]> = [
      ["/category/:slug", "/kategoria/:slug"],
      ["/subcategory/:slug", "/podkategoria/:slug"],
      ["/product/:slug", "/produkt/:slug"],
      ["/search", "/szukaj"],
      ["/cart", "/koszyk"],
      ["/checkout", "/kasa"],
      ["/profile/account", "/profil/konto"],
      ["/profile/orders", "/profil/zamowienia"],
      ["/profile/orders/:id", "/profil/zamowienia/:id"],
      ["/profile/wishlist", "/profil/ulubione"],
      ["/profile", "/profil"],
      ["/wishlist", "/profil/ulubione"],
      ["/orders", "/profil/zamowienia"],
      // Wspólny adres powrotu z płatności (/zamowienia/[id] → profil albo zamówienie gościa).
      ["/orders/:id", "/zamowienia/:id"],
      ["/help", "/centrum-pomocy"],
      ["/help/:slug*", "/centrum-pomocy/:slug*"],
      ["/sign-in/:path*", "/logowanie/:path*"],
      ["/sign-up/:path*", "/rejestracja/:path*"],
      ["/reset-password/:path*", "/resetowanie-hasla/:path*"],
      ["/verify-email/:path*", "/weryfikacja-email/:path*"],
      // Adres kontaktu ze starej strony ehau.pl (WordPress).
      ["/contact-us", "/kontakt"],
    ];
    return moved.map(([source, destination]) => ({ source, destination, permanent: true }));
  },

  /**
   * Nagłówki bezpieczeństwa (definicje i tryb CSP: src/lib/securityHeaders.ts).
   * Domyślnie CSP idzie jako Report-Only — nic nie blokuje, tylko raportuje
   * w konsoli. Po weryfikacji ustaw CSP_MODE=enforce w .env.
   */
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders(isDev),
      },
      {
        // Mapa strony i robots — krótki cache po stronie CDN.
        source: "/(sitemap.xml|robots.txt)",
        headers: [{ key: "Cache-Control", value: "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400" }],
      },
    ];
  },
};

export default nextConfig;

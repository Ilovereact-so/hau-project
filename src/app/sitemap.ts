import type { MetadataRoute } from 'next'
import { getSitemapData } from '@/sanity/helpers'
import { absoluteUrl } from '@/lib/site'
import { isProductCategory } from '@/lib/categoryNavigation'
import { WITHDRAWAL_PATH } from '@/lib/withdrawals'
import { CONTACT_PATH } from '@/lib/contact'

/**
 * Mapa strony: sekcje stałe + wszystko, co admin dodaje w Sanity
 * (produkty, kategorie, subkategorie, kolekcje, poradniki, dokumenty pomocy).
 * Renderowana na żądanie (odporna na inną wersję Next.js na serwerze — patrz
 * manifest.ts); dane z Sanity buforowane w procesie przez godzinę, więc nowy
 * produkt trafia do mapy najpóźniej po godzinie.
 */
export const dynamic = 'force-dynamic'

// Bufor procesu na godzinę. `getSitemapData` przy awarii Sanity zwraca PUSTE
// listy zamiast błędu — takiego wyniku nie zapamiętujemy, żeby mapa nie była
// pusta przez godzinę (następne wejście robota spróbuje ponownie).
const SITEMAP_TTL_MS = 60 * 60 * 1000
let sitemapCache: { data: Awaited<ReturnType<typeof getSitemapData>>; until: number } | null = null

async function sitemapData() {
  if (sitemapCache && sitemapCache.until > Date.now()) return sitemapCache.data
  const data = await getSitemapData()
  if (Object.values(data).some((list) => Array.isArray(list) && list.length > 0)) {
    sitemapCache = { data, until: Date.now() + SITEMAP_TTL_MS }
  }
  return data
}

const date = (value?: string | null) => {
  if (!value) return undefined
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? undefined : parsed
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const data = await sitemapData()

  const staticPages: MetadataRoute.Sitemap = [
    { url: absoluteUrl('/'), changeFrequency: 'daily', priority: 1 },
    { url: absoluteUrl('/kolekcje'), changeFrequency: 'weekly', priority: 0.7 },
    { url: absoluteUrl('/poradniki'), changeFrequency: 'weekly', priority: 0.6 },
    { url: absoluteUrl('/centrum-pomocy'), changeFrequency: 'monthly', priority: 0.4 },
    { url: absoluteUrl(CONTACT_PATH), changeFrequency: 'yearly', priority: 0.4 },
    { url: absoluteUrl(WITHDRAWAL_PATH), changeFrequency: 'yearly', priority: 0.3 },
  ]

  const products: MetadataRoute.Sitemap = data.products.map((entry) => ({
    url: absoluteUrl(`/produkt/${entry.slug}`),
    lastModified: date(entry.updatedAt),
    changeFrequency: 'weekly',
    priority: 0.8,
  }))

  // Kategorie główne (bez „Poradników” — to nie kategoria sklepu).
  const categories: MetadataRoute.Sitemap = (data.categories ?? [])
    .filter((entry) => isProductCategory({ slug: entry.slug }))
    .map((entry) => ({
      url: absoluteUrl(`/kategoria/${entry.slug}`),
      lastModified: date(entry.updatedAt),
      changeFrequency: 'daily',
      priority: 0.9,
    }))

  const subcategories: MetadataRoute.Sitemap = data.subcategories.map((entry) => ({
    url: absoluteUrl(`/podkategoria/${entry.slug}`),
    lastModified: date(entry.updatedAt),
    changeFrequency: 'daily',
    priority: 0.9,
  }))

  const collections: MetadataRoute.Sitemap = data.collections.map((entry) => ({
    url: absoluteUrl(`/kolekcje/${entry.slug}`),
    lastModified: date(entry.updatedAt),
    changeFrequency: 'weekly',
    priority: 0.7,
  }))

  const guides: MetadataRoute.Sitemap = data.guides.map((entry) => ({
    url: absoluteUrl(`/poradniki/${entry.slug}`),
    lastModified: date(entry.updatedAt),
    changeFrequency: 'monthly',
    priority: 0.5,
  }))

  const help: MetadataRoute.Sitemap = data.helpDocuments.map((entry) => ({
    url: absoluteUrl(`/centrum-pomocy/${entry.slug}`),
    lastModified: date(entry.updatedAt),
    changeFrequency: 'yearly',
    priority: 0.3,
  }))

  return [...staticPages, ...categories, ...subcategories, ...products, ...collections, ...guides, ...help]
}

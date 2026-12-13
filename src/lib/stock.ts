/*
 * Stany magazynowe — czysta logika wspólna dla sklepu (kafelki, przycisk
 * „Dodaj do koszyka”, koszyk), kasy (walidacja zamówienia) i panelu.
 *
 * Stan wariantu = `variants[].stock`, a gdy wariant go nie ma — `stock`
 * produktu. Brak liczby w obu miejscach (`null`) = stan nieprowadzony:
 * produkt traktujemy jako dostępny (tak działał sklep przed wprowadzeniem
 * kontroli stanów i tak zachowują się produkty dodane bez ilości).
 */

/** Maks. sztuk jednej pozycji w koszyku (to samo co `cartMerge`). */
export const MAX_LINE_QTY = 99

/**
 * Próg „niskiego stanu” w panelu: pokazujemy warianty z 1 sztuką albo bez
 * towaru (stan < 2). W sklepie stany są z natury niskie, więc wyższy próg
 * zaznaczał prawie cały katalog.
 */
export const LOW_STOCK_THRESHOLD = 2

type StockProduct = {
  stock?: number | null
  variants?: Array<{ _key?: string | null; stock?: number | null } | null> | null
}

const isCount = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)

/** Stan wariantu (szt.) albo `null`, gdy stan nie jest prowadzony. */
export function variantStock(product: StockProduct | null | undefined, variantKey?: string | null): number | null {
  if (!product) return null
  if (variantKey) {
    const variant = product.variants?.find((v) => v?._key === variantKey)
    if (variant && isCount(variant.stock)) return Math.max(0, Math.floor(variant.stock))
  }
  return isCount(product.stock) ? Math.max(0, Math.floor(product.stock)) : null
}

export function isVariantAvailable(product: StockProduct | null | undefined, variantKey?: string | null): boolean {
  const stock = variantStock(product, variantKey)
  return stock === null || stock > 0
}

/** Czy da się kupić jakikolwiek wariant produktu. */
export function isProductAvailable(product: StockProduct | null | undefined): boolean {
  if (!product) return false
  const keys = (product.variants ?? []).map((v) => v?._key).filter((key): key is string => Boolean(key))
  if (!keys.length) return isVariantAvailable(product, null)
  return keys.some((key) => isVariantAvailable(product, key))
}

/** Ile sztuk wariantu można mieć w koszyku (0 = niedostępny). */
export function maxOrderQty(product: StockProduct | null | undefined, variantKey?: string | null): number {
  const stock = variantStock(product, variantKey)
  return stock === null ? MAX_LINE_QTY : Math.min(MAX_LINE_QTY, stock)
}

/** Niski stan w panelu (0 albo 1 szt.). `null` (nieprowadzony) nie jest niski. */
export function isLowStock(stock: number | null | undefined): boolean {
  return isCount(stock) && stock < LOW_STOCK_THRESHOLD
}

/*
 * Warianty widoczne dla klienta. Wariant z prowadzonym stanem 0 szt. NIE jest
 * pokazywany: znika z wyboru na karcie produktu, nie jest wariantem domyślnym
 * kafelka ani adresu, nie łapie się na filtry listingów, a jego zdjęcia nie
 * trafiają do galerii. Wyjątek: gdy wyprzedane są WSZYSTKIE warianty, zostają
 * wszystkie — produkt dalej ma kartę z „Chwilowo niedostępny”, zamiast pustej
 * strony bez wariantu.
 */
export function visibleVariants<V extends { _key?: string | null; stock?: number | null } | null>(
  product: { stock?: number | null; variants?: V[] | null } | null | undefined
): V[] {
  const all = (product?.variants ?? []).filter((v): v is V => Boolean(v?._key))
  const available = all.filter((v) => isVariantAvailable(product as StockProduct, v!._key))
  return available.length ? available : all
}

/** Pierwszy widoczny wariant (domyślny na kafelku i w linku) albo `undefined` dla produktu bez wariantów. */
export function firstVisibleVariantKey(
  product: { stock?: number | null; variants?: Array<{ _key?: string | null; stock?: number | null } | null> | null } | null | undefined
): string | undefined {
  return visibleVariants(product)[0]?._key ?? undefined
}

/**
 * Warunek GROQ „produkt da się kupić” — ta sama reguła co `isProductAvailable`
 * (stan wariantu → stan produktu → brak liczby = dostępny; < 1 szt. = brak).
 *
 * Produkt, którego NIE da się kupić (wszystkie warianty wyprzedane albo produkt
 * bez wariantów ze stanem 0), jest dla klienta niewidoczny: nie ma go na
 * listingach, w wyszukiwarce, kolekcjach, karuzelach, „Zobacz też”, mapie
 * strony ani pod swoim adresem (404; admin widzi go z banerem). Decyzja
 * klientki 13.12.2026. Wróci sam, gdy stan w panelu/imporcie będzie > 0.
 * Wstawiaj do filtrów zapytań sklepu: `*[_type == "product" && ${AVAILABLE_PRODUCT_GROQ} && …]`.
 */
export const AVAILABLE_PRODUCT_GROQ =
  '(select(count(variants) > 0 => count(variants[(defined(stock) && stock >= 1) || (!defined(stock) && (!defined(^.stock) || ^.stock >= 1))]) > 0, !defined(stock) || stock >= 1))'

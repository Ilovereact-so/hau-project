'use client'

import { useEffect, useRef, useState } from 'react'

/*
 * Natychmiastowa informacja „klient wybrał wariant X” na stronie produktu.
 *
 * Wybór wariantu (`VariantManage`) zmienia adres przez `router.replace(?variant=)`,
 * a strona produktu jest renderowana na serwerze — nowe propsy (galeria, cena)
 * przychodzą dopiero po odpowiedzi serwera (na stagingu ~1–1,5 s, w `npm run dev`
 * kilka sekund). Do tego czasu zdjęcie stało w miejscu i wyglądało, jakby wybór
 * „nie zadziałał”. Komponenty, które potrafią same przeliczyć widok z wariantu
 * (galeria — `imagesForVariant`), słuchają tego zdarzenia i zmieniają się od razu.
 */

export const VARIANT_SELECT_EVENT = 'hau:variant-select'

/** Ogłasza wybór wariantu (wołane przed `router.replace`). */
export function announceVariantSelection(variantKey: string) {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent<string>(VARIANT_SELECT_EVENT, { detail: variantKey }))
}

/**
 * Bieżący wariant: ogłoszony przez klienta albo — gdy nic nie ogłoszono —
 * ten z serwera (`?variant=` z adresu).
 *
 * Odpowiedź serwera dla starszego kliknięcia (szybkie A → B) nie cofa widoku
 * do A: dopóki serwer nie potwierdzi ostatnio ogłoszonego wariantu, jego
 * wartość jest ignorowana. Wstecz/dalej w przeglądarce (`popstate`) kasuje
 * oczekiwanie, więc wtedy wygrywa adres.
 */
export function useSelectedVariant(serverKey: string | null | undefined): string {
  const normalized = serverKey ?? ''
  const [key, setKey] = useState(normalized)
  const pending = useRef<string | null>(null)

  useEffect(() => {
    if (pending.current === null || pending.current === normalized) {
      pending.current = null
      setKey(normalized)
    }
  }, [normalized])

  useEffect(() => {
    const onSelect = (event: Event) => {
      const detail = (event as CustomEvent<unknown>).detail
      if (typeof detail !== 'string') return
      pending.current = detail
      setKey(detail)
    }
    const onPopState = () => {
      pending.current = null
    }
    window.addEventListener(VARIANT_SELECT_EVENT, onSelect)
    window.addEventListener('popstate', onPopState)
    return () => {
      window.removeEventListener(VARIANT_SELECT_EVENT, onSelect)
      window.removeEventListener('popstate', onPopState)
    }
  }, [])

  return key
}

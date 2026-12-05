'use client'

import * as React from 'react'
import { cn } from './utils'

/**
 * Poziome przewijanie szerokiej tabeli z paskiem PRZYKLEJONYM DO DOŁU WIDOKU.
 *
 * Natywny pasek przewijania jest na samym końcu tabeli, więc przy długiej liście
 * trzeba było zjechać na dół, żeby przesunąć kolumny. Tu natywny pasek jest ukryty,
 * a własny pasek (`position: sticky; bottom: 0`) jest widoczny zawsze, gdy tabela
 * jest na ekranie, w dowolnym miejscu przewijania pionowego.
 *
 * Bez synchronizacji dwóch pasków (to powodowało „lagowanie”): pasek tylko czyta
 * `scrollLeft` tabeli i sam go ustawia przy przeciąganiu. Pozycja suwaka jest
 * aktualizowana bezpośrednio w DOM (bez renderu Reacta) — płynnie przy każdym zdarzeniu.
 *
 * Wymaga, by między tabelą a przewijanym kontenerem strony (`<main>` panelu) nie było
 * `overflow: hidden` — inaczej `sticky` przykleja się do niego, a nie do widoku.
 */
export function StickyHScroll({ children, className }: { children: React.ReactNode; className?: string }) {
  const bodyRef = React.useRef<HTMLDivElement>(null)
  const trackRef = React.useRef<HTMLDivElement>(null)
  const thumbRef = React.useRef<HTMLDivElement>(null)
  const drag = React.useRef<{ pointerId: number; startX: number; startScroll: number } | null>(null)
  const [overflowing, setOverflowing] = React.useState(false)

  /** Geometria suwaka dla bieżącego stanu tabeli. */
  const metrics = React.useCallback(() => {
    const body = bodyRef.current
    const track = trackRef.current
    if (!body || !track) return null
    const viewport = body.clientWidth
    const content = body.scrollWidth
    const trackWidth = track.clientWidth
    const maxScroll = Math.max(0, content - viewport)
    const thumbWidth = maxScroll > 0 ? Math.max(48, Math.round((trackWidth * viewport) / content)) : trackWidth
    const thumbTravel = Math.max(1, trackWidth - thumbWidth)
    return { body, maxScroll, thumbWidth, thumbTravel }
  }, [])

  const paint = React.useCallback(() => {
    const m = metrics()
    const thumb = thumbRef.current
    if (!m || !thumb) return
    const ratio = m.maxScroll > 0 ? m.body.scrollLeft / m.maxScroll : 0
    thumb.style.width = `${m.thumbWidth}px`
    thumb.style.transform = `translateX(${Math.round(ratio * m.thumbTravel)}px)`
  }, [metrics])

  // Rozmiar tabeli i okna: czy jest co przewijać + przerysowanie suwaka.
  React.useEffect(() => {
    const body = bodyRef.current
    if (!body) return
    const measure = () => {
      setOverflowing(body.scrollWidth > body.clientWidth + 1)
      paint()
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(body)
    if (body.firstElementChild) ro.observe(body.firstElementChild)
    if (trackRef.current) ro.observe(trackRef.current)
    return () => ro.disconnect()
  }, [paint])

  // Po pokazaniu paska tor ma już szerokość — dorysuj suwak.
  React.useLayoutEffect(() => {
    if (overflowing) paint()
  }, [overflowing, paint])

  // Kółko myszy nad paskiem przewija tabelę w poziomie (bez przewijania strony).
  React.useEffect(() => {
    const track = trackRef.current
    const body = bodyRef.current
    if (!track || !body) return
    const onWheel = (event: WheelEvent) => {
      const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY
      if (!delta) return
      event.preventDefault()
      body.scrollLeft += delta
    }
    track.addEventListener('wheel', onWheel, { passive: false })
    return () => track.removeEventListener('wheel', onWheel)
  }, [])

  const onThumbPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !bodyRef.current) return
    event.preventDefault()
    event.stopPropagation()
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { pointerId: event.pointerId, startX: event.clientX, startScroll: bodyRef.current.scrollLeft }
  }

  const onThumbPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const state = drag.current
    const m = metrics()
    if (!state || state.pointerId !== event.pointerId || !m) return
    m.body.scrollLeft = state.startScroll + ((event.clientX - state.startX) * m.maxScroll) / m.thumbTravel
  }

  const endDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (drag.current?.pointerId === event.pointerId) drag.current = null
  }

  // Klik w tor (poza suwakiem): przesuń tak, by suwak stanął środkiem w tym miejscu.
  const onTrackPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const m = metrics()
    const track = trackRef.current
    if (event.button !== 0 || !m || !track) return
    const x = event.clientX - track.getBoundingClientRect().left - m.thumbWidth / 2
    const ratio = Math.min(1, Math.max(0, x / m.thumbTravel))
    m.body.scrollTo({ left: ratio * m.maxScroll, behavior: 'smooth' })
  }

  return (
    <>
      <div
        ref={bodyRef}
        onScroll={paint}
        className={cn(
          'overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
          overflowing ? 'rounded-t-md' : 'rounded-md',
          className
        )}
      >
        {children}
      </div>
      <div
        className={cn(
          'sticky bottom-0 z-20 rounded-b-md border-t border-border bg-surface/95 px-2 py-1.5 backdrop-blur-sm',
          !overflowing && 'hidden'
        )}
      >
        <div
          ref={trackRef}
          aria-hidden
          title="Przeciągnij, kliknij albo użyj kółka myszy, aby przewinąć tabelę w poziomie"
          onPointerDown={onTrackPointerDown}
          className="relative h-2.5 cursor-pointer rounded-full bg-surface-muted"
        >
          <div
            ref={thumbRef}
            onPointerDown={onThumbPointerDown}
            onPointerMove={onThumbPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            className="absolute inset-y-0 left-0 cursor-grab touch-none rounded-full bg-border-strong will-change-transform hover:bg-text-2 active:cursor-grabbing"
          />
        </div>
      </div>
    </>
  )
}

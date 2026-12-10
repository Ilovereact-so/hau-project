/*
 * Przełączanie listy (punktowanej / numerowanej) w edytorze bloga — logika jak w Wordzie.
 *
 *  - Lista obejmuje każdy AKAPIT (blok zakończony Enterem), którego dotyka
 *    zaznaczenie; bez zaznaczenia — akapit z kursorem.
 *  - Zaznaczenie kończące się na samym początku następnego akapitu (potrójne
 *    kliknięcie, przeciągnięcie do końca linii) NIE obejmuje tego akapitu.
 *    Wbudowane `list item.toggle` edytora go obejmowało — tekst pod listą
 *    też stawał się punktem. To była cała różnica względem Worda.
 *  - Linie łamane Shift+Enter zostają w jednym punkcie (jak w Wordzie).
 *  - Wszystkie objęte akapity są już tą listą → lista jest zdejmowana;
 *    inaczej jest dodawana (inny typ listy zamienia się na wybrany).
 *  - Obiekty blokowe (zdjęcia, filmy, ramki) są pomijane.
 *
 * Wynik to plan `block.set` / `block.unset`, który wykonuje ArticleEditor
 * (`toggleListSmart`).
 */

export type PtSpan = { _type: 'span'; _key: string; text: string; marks?: string[] }
export type PtChild = PtSpan | { _type: string; _key: string; [prop: string]: unknown }
export type PtTextBlock = {
  _type: 'block'
  _key: string
  children: PtChild[]
  listItem?: string
  level?: number
  [prop: string]: unknown
}
export type PtBlock = PtTextBlock | { _type: string; _key: string; [prop: string]: unknown }

type PathSegment = { _key: string } | string | number
export type PtPoint = { path: PathSegment[]; offset: number }
export type PtSelection = { anchor: PtPoint; focus: PtPoint; backward?: boolean } | null | undefined

export type ListToggleOp =
  | { kind: 'set'; key: string; props: { listItem: string; level: number } }
  | { kind: 'unset'; key: string }

export type ListTogglePlan = {
  ops: ListToggleOp[]
  /** `true` = zdejmujemy listę, `false` = dodajemy. */
  removing: boolean
}

function isTextBlock(block: PtBlock | undefined | null): block is PtTextBlock {
  return Boolean(block) && block!._type === 'block' && Array.isArray((block as PtTextBlock).children)
}

const keyOf = (segment: PathSegment | undefined) =>
  segment && typeof segment === 'object' && '_key' in segment ? segment._key : undefined

const textLength = (block: PtTextBlock) =>
  block.children.reduce((sum, child) => sum + (child._type === 'span' && typeof child.text === 'string' ? child.text.length : 0), 0)

type Pos = { block: number; offset: number }

/** Punkt zaznaczenia → (indeks bloku, offset w tekście całego bloku). */
function toPos(value: PtBlock[], point: PtPoint): Pos | null {
  const blockKey = keyOf(point.path[0])
  const block = value.findIndex((b) => b._key === blockKey)
  if (block < 0) return null
  const node = value[block]
  const childKey = keyOf(point.path[2])
  if (!isTextBlock(node) || !childKey) return { block, offset: 0 }
  let offset = 0
  for (const child of node.children) {
    const length = child._type === 'span' && typeof child.text === 'string' ? child.text.length : 0
    if (child._key === childKey) return { block, offset: offset + Math.min(point.offset, length) }
    offset += length
  }
  return { block, offset: 0 }
}

/** Plan przełączenia listy; `null` = nic do zmiany (brak zaznaczenia / same obiekty blokowe). */
export function planListToggle(value: PtBlock[] | null | undefined, selection: PtSelection, listItem: string): ListTogglePlan | null {
  if (!value?.length || !selection) return null
  const a = toPos(value, selection.anchor)
  const f = toPos(value, selection.focus)
  if (!a || !f) return null
  const forward = a.block < f.block || (a.block === f.block && a.offset <= f.offset)
  const start = forward ? a : f
  let end = forward ? f : a

  // Koniec zaznaczenia na samym początku kolejnego akapitu = tego akapitu nie zaznaczono.
  while (end.block > start.block && end.offset === 0) {
    const prev = value[end.block - 1]
    end = { block: end.block - 1, offset: isTextBlock(prev) ? textLength(prev) : 0 }
  }

  const blocks = value.slice(start.block, end.block + 1).filter(isTextBlock)
  if (!blocks.length) return null

  const removing = blocks.every((block) => block.listItem === listItem)
  return {
    removing,
    ops: blocks.map((block) =>
      removing
        ? { kind: 'unset', key: block._key }
        : { kind: 'set', key: block._key, props: { listItem, level: typeof block.level === 'number' ? block.level : 1 } }
    ),
  }
}

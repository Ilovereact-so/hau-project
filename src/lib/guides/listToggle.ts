/*
 * Listy (punktowana / numerowana) i wklejanie tekstu w edytorze bloga — czysta logika.
 *
 * ZASADA: listą staje się DOKŁADNIE to, co zaznaczono — każda zaznaczona linia
 * jest osobnym punktem, tekst przed i po zaznaczeniu zostaje zwykłym akapitem.
 *
 * Skąd linie w jednym akapicie: edytor (Portable Text Editor) przy wklejaniu
 * zwykłego tekstu zamienia pojedynczy znak nowej linii na łamanie linii WEWNĄTRZ
 * akapitu (`\n`), więc wklejony tekst to jeden akapit. Wbudowane
 * `list item.toggle` robiło z niego jeden punkt — „punktował się cały tekst”.
 * Dlatego:
 *  - `splitLinesIntoBlocks` — wklejany zwykły tekst: każda linia = osobny akapit
 *    (jak w Wordzie); podpięte w ArticleEditor (`pasteLinesAsParagraphs`),
 *  - `planListToggle` — w tekście już wklejonym dzieli akapit na linie tylko
 *    tam, gdzie trzeba, żeby punktami zostały same zaznaczone linie.
 *
 * Oprócz tego: zaznaczenie kończące się na samym początku następnego akapitu
 * (potrójne kliknięcie, przeciągnięcie do końca linii) go nie obejmuje; gdy
 * wszystko, co zaznaczono, jest już tą listą — lista jest zdejmowana; inny typ
 * listy zamienia się na wybrany; obiekty blokowe (zdjęcia, filmy) są pomijane.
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
  /** Akapit z liniami: zastąp go blokami `blocks` (w tej kolejności). */
  | { kind: 'replace'; key: string; blocks: PtTextBlock[] }

export type ListTogglePlan = { ops: ListToggleOp[]; removing: boolean }

export function isTextBlock(block: unknown): block is PtTextBlock {
  const b = block as PtTextBlock | null | undefined
  return Boolean(b) && b!._type === 'block' && Array.isArray(b!.children)
}

const isSpan = (child: PtChild): child is PtSpan => child._type === 'span' && typeof (child as PtSpan).text === 'string'
const textOf = (block: PtTextBlock) => block.children.map((c) => (isSpan(c) ? c.text : '')).join('')
const keyOf = (segment: PathSegment | undefined) =>
  segment && typeof segment === 'object' && '_key' in segment ? segment._key : undefined

/** Zakresy [od, do) linii w tekście akapitu (rozdzielonych `\n`). */
function linesOf(text: string): Array<[number, number]> {
  const lines: Array<[number, number]> = []
  let start = 0
  for (let p = 0; p <= text.length; p++) {
    if (p === text.length || text[p] === '\n') {
      lines.push([start, p])
      start = p + 1
    }
  }
  return lines
}

/** Fragment akapitu [from, to) z zachowanym formatowaniem i linkami. */
function slice(block: PtTextBlock, from: number, to: number, makeKey: () => string): PtTextBlock {
  const children: PtChild[] = []
  let pos = 0
  for (const child of block.children) {
    if (!isSpan(child)) {
      if (pos >= from && pos <= to) children.push({ ...child, _key: makeKey() })
      continue
    }
    const start = pos
    pos += child.text.length
    const a = Math.max(start, from)
    const b = Math.min(pos, to)
    if (b > a) children.push({ ...child, _key: makeKey(), text: child.text.slice(a - start, b - start) })
  }
  if (!children.some(isSpan)) children.push({ _type: 'span', _key: makeKey(), text: '', marks: [] })
  return { ...block, _key: makeKey(), children }
}

function setList(block: PtTextBlock, listItem: string | null): PtTextBlock {
  const next = { ...block }
  if (listItem) {
    next.listItem = listItem
    next.level = typeof block.level === 'number' ? block.level : 1
  } else {
    delete next.listItem
    delete next.level
  }
  return next
}

/** Wklejany tekst: każda linia akapitu staje się osobnym akapitem (puste linie znikają). */
export function splitLinesIntoBlocks<T>(blocks: T[], makeKey: () => string): T[] {
  return blocks.flatMap((block) => {
    if (!isTextBlock(block)) return [block]
    const text = textOf(block)
    if (!text.includes('\n')) return [block]
    const pieces = linesOf(text)
      .filter(([from, to]) => text.slice(from, to).trim() !== '')
      .map(([from, to]) => slice(block, from, to, makeKey) as unknown as T)
    return pieces.length ? pieces : [block]
  })
}

type Pos = { block: number; offset: number }

function toPos(value: PtBlock[], point: PtPoint): Pos | null {
  const block = value.findIndex((b) => b._key === keyOf(point.path[0]))
  if (block < 0) return null
  const node = value[block]
  const childKey = keyOf(point.path[2])
  if (!isTextBlock(node) || !childKey) return { block, offset: 0 }
  let offset = 0
  for (const child of node.children) {
    const length = isSpan(child) ? child.text.length : 0
    if (child._key === childKey) return { block, offset: offset + Math.min(point.offset, length) }
    offset += length
  }
  return { block, offset: 0 }
}

/** Plan przełączenia listy; `null` = nic do zmiany (brak zaznaczenia / same obiekty blokowe). */
export function planListToggle(
  value: PtBlock[] | null | undefined,
  selection: PtSelection,
  listItem: string,
  makeKey: () => string
): ListTogglePlan | null {
  if (!value?.length || !selection) return null
  const a = toPos(value, selection.anchor)
  const f = toPos(value, selection.focus)
  if (!a || !f) return null
  const forward = a.block < f.block || (a.block === f.block && a.offset <= f.offset)
  const start = forward ? a : f
  let end = forward ? f : a
  const collapsed = start.block === end.block && start.offset === end.offset

  // Koniec zaznaczenia na samym początku kolejnego akapitu = tego akapitu nie zaznaczono.
  while (end.block > start.block && end.offset === 0) {
    const prev = value[end.block - 1]
    end = { block: end.block - 1, offset: isTextBlock(prev) ? textOf(prev).length : 0 }
  }

  // Zaznaczone linie w każdym akapicie.
  const targets: Array<{ block: PtTextBlock; lines: Array<[number, number]>; first: number; last: number }> = []
  for (let i = start.block; i <= end.block; i++) {
    const block = value[i]
    if (!isTextBlock(block)) continue
    const lines = linesOf(textOf(block))
    const from = i === start.block ? start.offset : 0
    const to = i === end.block ? end.offset : Infinity
    let first = -1
    let last = -1
    lines.forEach(([ls, le], index) => {
      let hit = ls <= to && le >= from
      // Zaznaczenie kończy się na początku linii albo zaczyna na końcu poprzedniej — ta linia poza nim.
      if (hit && !collapsed && to === ls && index > 0) hit = false
      if (hit && !collapsed && from === le && index < lines.length - 1 && from !== to) hit = false
      if (hit) {
        if (first < 0) first = index
        last = index
      }
    })
    if (first >= 0) targets.push({ block, lines, first, last })
  }
  if (!targets.length) return null

  const removing = targets.every((t) => t.block.listItem === listItem)
  const ops: ListToggleOp[] = targets.map(({ block, lines, first, last }) => {
    if (lines.length === 1) {
      return removing
        ? { kind: 'unset', key: block._key }
        : { kind: 'set', key: block._key, props: { listItem, level: typeof block.level === 'number' ? block.level : 1 } }
    }
    // [linie przed zaznaczeniem] [każda zaznaczona linia osobno] [linie po].
    const blocks: PtTextBlock[] = []
    if (first > 0) blocks.push(slice(block, 0, lines[first - 1][1], makeKey))
    for (let l = first; l <= last; l++) blocks.push(setList(slice(block, lines[l][0], lines[l][1], makeKey), removing ? null : listItem))
    if (last < lines.length - 1) blocks.push(slice(block, lines[last + 1][0], lines[lines.length - 1][1], makeKey))
    return { kind: 'replace', key: block._key, blocks }
  })
  return { ops, removing }
}

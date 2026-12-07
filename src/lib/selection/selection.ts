/**
 * Multi-select state for the library (CLAUDE.md §6.6). Pure functions over an ordered map so
 * the selection survives filter changes: an item stays selected even when it is no longer in
 * the visible results.
 */

export type SelectedImage = { id: string; code: string }
export type Selection = ReadonlyMap<string, SelectedImage>

/** One share link / ZIP holds at most this many photos. */
export const MAX_SELECTION = 200

export const EMPTY_SELECTION: Selection = new Map()

export type SelectionChange = { selection: Selection; /** Items that did not fit under MAX_SELECTION. */ dropped: number }

function add(selection: Selection, items: readonly SelectedImage[]): SelectionChange {
  const next = new Map(selection)
  let dropped = 0
  for (const item of items) {
    if (next.has(item.id)) continue
    if (next.size >= MAX_SELECTION) {
      dropped++
      continue
    }
    next.set(item.id, { id: item.id, code: item.code })
  }
  return { selection: next, dropped }
}

function remove(selection: Selection, ids: Iterable<string>): Selection {
  const next = new Map(selection)
  for (const id of ids) next.delete(id)
  return next
}

export function toggle(selection: Selection, item: SelectedImage): SelectionChange {
  if (selection.has(item.id)) return { selection: remove(selection, [item.id]), dropped: 0 }
  return add(selection, [item])
}

/**
 * Shift+click: applies the target's new state to every visible item between the anchor and
 * the target (inclusive). Without an anchor in view it behaves like a plain toggle.
 */
export function selectRange(
  selection: Selection,
  visible: readonly SelectedImage[],
  anchorId: string | null,
  target: SelectedImage
): SelectionChange {
  const from = anchorId ? visible.findIndex((item) => item.id === anchorId) : -1
  const to = visible.findIndex((item) => item.id === target.id)
  if (from === -1 || to === -1) return toggle(selection, target)
  const range = visible.slice(Math.min(from, to), Math.max(from, to) + 1)
  if (selection.has(target.id)) return { selection: remove(selection, range.map((item) => item.id)), dropped: 0 }
  return add(selection, range)
}

export function selectAll(selection: Selection, visible: readonly SelectedImage[]): SelectionChange {
  return add(selection, visible)
}

export function deselectAll(selection: Selection, visible: readonly SelectedImage[]): Selection {
  return remove(selection, visible.map((item) => item.id))
}

/** Header checkbox state for the visible items. */
export function visibleState(selection: Selection, visible: readonly SelectedImage[]): "none" | "some" | "all" {
  if (visible.length === 0) return "none"
  const count = visible.reduce((total, item) => total + (selection.has(item.id) ? 1 : 0), 0)
  return count === 0 ? "none" : count === visible.length ? "all" : "some"
}

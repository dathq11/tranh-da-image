import { describe, expect, it } from "vitest"

import {
  EMPTY_SELECTION,
  MAX_SELECTION,
  deselectAll,
  selectAll,
  selectRange,
  toggle,
  visibleState,
  type SelectedImage,
} from "@/lib/selection/selection"

const items: SelectedImage[] = Array.from({ length: 6 }, (_, i) => ({ id: `id-${i}`, code: `TD-00000${i}` }))
const ids = (selection: ReadonlyMap<string, SelectedImage>) => [...selection.keys()]

describe("toggle", () => {
  it("adds and removes an item", () => {
    const once = toggle(EMPTY_SELECTION, items[0]!).selection
    expect(ids(once)).toEqual(["id-0"])
    expect(ids(toggle(once, items[0]!).selection)).toEqual([])
  })

  it("does not mutate the previous selection", () => {
    const before = toggle(EMPTY_SELECTION, items[0]!).selection
    toggle(before, items[1]!)
    expect(ids(before)).toEqual(["id-0"])
  })

  it("refuses items beyond the limit", () => {
    const many = Array.from({ length: MAX_SELECTION }, (_, i) => ({ id: `m-${i}`, code: `TD-${i}` }))
    const full = selectAll(EMPTY_SELECTION, many).selection
    const result = toggle(full, items[0]!)
    expect(result.dropped).toBe(1)
    expect(result.selection.size).toBe(MAX_SELECTION)
  })
})

describe("selectRange", () => {
  it("selects everything between anchor and target, in both directions", () => {
    const anchored = toggle(EMPTY_SELECTION, items[1]!).selection
    expect(ids(selectRange(anchored, items, "id-1", items[4]!).selection)).toEqual(["id-1", "id-2", "id-3", "id-4"])
    const reversed = toggle(EMPTY_SELECTION, items[4]!).selection
    expect(ids(selectRange(reversed, items, "id-4", items[2]!).selection).sort()).toEqual(["id-2", "id-3", "id-4"])
  })

  it("deselects the range when the target was already selected", () => {
    const all = selectAll(EMPTY_SELECTION, items).selection
    expect(ids(selectRange(all, items, "id-1", items[3]!).selection)).toEqual(["id-0", "id-4", "id-5"])
  })

  it("falls back to a toggle without a visible anchor", () => {
    expect(ids(selectRange(EMPTY_SELECTION, items, null, items[2]!).selection)).toEqual(["id-2"])
    expect(ids(selectRange(EMPTY_SELECTION, items, "gone", items[2]!).selection)).toEqual(["id-2"])
  })

  it("keeps selected items that are outside the current results", () => {
    const hidden = toggle(EMPTY_SELECTION, { id: "other", code: "TD-999999" }).selection
    expect(ids(selectRange(hidden, items, null, items[0]!).selection)).toEqual(["other", "id-0"])
  })
})

describe("selectAll / deselectAll / visibleState", () => {
  it("reports none, some and all for the visible items", () => {
    expect(visibleState(EMPTY_SELECTION, items)).toBe("none")
    expect(visibleState(toggle(EMPTY_SELECTION, items[0]!).selection, items)).toBe("some")
    const all = selectAll(EMPTY_SELECTION, items).selection
    expect(visibleState(all, items)).toBe("all")
    expect(visibleState(all, [])).toBe("none")
  })

  it("deselects only the visible items", () => {
    const selection = selectAll(toggle(EMPTY_SELECTION, { id: "other", code: "TD-9" }).selection, items).selection
    expect(ids(deselectAll(selection, items))).toEqual(["other"])
  })

  it("caps select-all at the limit and counts what was dropped", () => {
    const many = Array.from({ length: MAX_SELECTION + 5 }, (_, i) => ({ id: `m-${i}`, code: `TD-${i}` }))
    const result = selectAll(EMPTY_SELECTION, many)
    expect(result.selection.size).toBe(MAX_SELECTION)
    expect(result.dropped).toBe(5)
  })
})

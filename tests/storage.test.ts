import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { clear, defaults, load, save } from "../src/lib/storage"

const key = "devrecall.workspace"

describe("Versioned browser storage", () => {
  let records: Map<string, string>
  let setItem: (name: string, value: string) => void

  beforeEach(() => {
    records = new Map()
    setItem = (name, value) => { records.set(name, value) }
    vi.stubGlobal("localStorage", {
      getItem: (name: string) => records.get(name) ?? null,
      setItem: (name: string, value: string) => setItem(name, value),
      removeItem: (name: string) => records.delete(name),
    })
    vi.stubGlobal("navigator", {})
  })

  afterEach(() => vi.unstubAllGlobals())

  it("round-trips an updated version-one snapshot and rejects a stale writer", async () => {
    const original = load()
    const stored = await save({ ...original, theme: "dark", weekStart: "Sunday" })
    expect(stored.revision).not.toBe(original.revision)
    expect(load()).toEqual(stored)
    await expect(save({ ...original, theme: "light" })).rejects.toThrow("changed in another tab")
    expect(load()).toEqual(stored)
  })

  it.each(["{", JSON.stringify({ ...defaults(), version: 24 })])(
    "preserves an unreadable snapshot until explicit clearing", async value => {
      records.set(key, value)
      expect(() => load()).toThrow()
      await expect(save(defaults())).rejects.toThrow()
      expect(records.get(key)).toBe(value)
      records.set("unrelated", "keep")
      await expect(clear()).resolves.toMatchObject({ mode: "demo" })
      expect(records.has(key)).toBe(false)
      expect(records.get("unrelated")).toBe("keep")
    },
  )

  it("propagates quota errors and keeps persisted data", async () => {
    const stored = await save(defaults())
    setItem = () => { throw new DOMException("Fixture quota", "QuotaExceededError") }
    await expect(save({ ...stored, theme: "dark" })).rejects.toMatchObject({ name: "QuotaExceededError" })
    expect(load()).toEqual(stored)
  })
})

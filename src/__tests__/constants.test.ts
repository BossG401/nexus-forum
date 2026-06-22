import { describe, it, expect } from "vitest"
import { PAGE_SIZE } from "@/lib/constants"

describe("constants", () => {
  it("PAGE_SIZE 为正整数", () => {
    expect(PAGE_SIZE).toBeGreaterThan(0)
    expect(Number.isInteger(PAGE_SIZE)).toBe(true)
  })

  it("PAGE_SIZE 为 10", () => {
    expect(PAGE_SIZE).toBe(10)
  })
})

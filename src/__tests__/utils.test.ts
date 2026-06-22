import { describe, it, expect } from "vitest"
import { cn } from "@/lib/utils"

describe("cn (className 合并工具)", () => {
  it("合并多个 class 名", () => {
    const result = cn("foo", "bar")
    expect(result).toContain("foo")
    expect(result).toContain("bar")
  })

  it("空输入返回空字符串", () => {
    expect(cn()).toBe("")
  })

  it("单个 class 返回自身", () => {
    expect(cn("text-red-500")).toBe("text-red-500")
  })

  it("条件 class：truthy 值生效", () => {
    const result = cn("base", true && "active")
    expect(result).toContain("base")
    expect(result).toContain("active")
  })

  it("条件 class：falsy 值忽略", () => {
    const result = cn("base", false && "hidden", null, undefined, 0, "")
    expect(result).toContain("base")
    expect(result).not.toContain("hidden")
  })

  it("处理对象语法", () => {
    const result = cn({ "text-red-500": true, "text-blue-500": false })
    expect(result).toContain("text-red-500")
    expect(result).not.toContain("text-blue-500")
  })

  it("tailwind-merge：冲突时后者覆盖前者", () => {
    // "p-4 p-2" → tailwind-merge 应合并为 "p-2"
    const result = cn("p-4", "p-2")
    expect(result).toBe("p-2")
  })

  it("tailwind-merge：不冲突的 class 保留两者", () => {
    const result = cn("p-4", "m-2")
    expect(result).toContain("p-4")
    expect(result).toContain("m-2")
  })

  it("tailwind-merge：dark: 变体不冲突", () => {
    const result = cn("text-black", "dark:text-white")
    expect(result).toContain("text-black")
    expect(result).toContain("dark:text-white")
  })

  it("处理 undefined 和 null 参数", () => {
    expect(cn(undefined, null, "valid")).toContain("valid")
  })
})

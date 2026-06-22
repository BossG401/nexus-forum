import { describe, it, expect } from "vitest"
import { hashPassword, verifyPassword } from "@/lib/password"

describe("password", () => {
  describe("hashPassword", () => {
    it("返回一个 bcrypt 哈希字符串", async () => {
      const hash = await hashPassword("mypassword123")
      // bcrypt 哈希以 $2b$ 开头，cost factor 12 → $2b$12$
      expect(hash).toMatch(/^\$2b\$12\$/)
    })

    it("同一密码每次产生不同哈希（随机盐）", async () => {
      const hash1 = await hashPassword("samepassword")
      const hash2 = await hashPassword("samepassword")
      expect(hash1).not.toBe(hash2)
    })

    it("空密码也能哈希（不推荐但不应崩溃）", async () => {
      const hash = await hashPassword("")
      expect(hash).toMatch(/^\$2b\$/)
    })
  })

  describe("verifyPassword", () => {
    it("正确密码返回 true", async () => {
      const hash = await hashPassword("correcthorse")
      const result = await verifyPassword("correcthorse", hash)
      expect(result).toBe(true)
    })

    it("错误密码返回 false", async () => {
      const hash = await hashPassword("correcthorse")
      const result = await verifyPassword("wrongpassword", hash)
      expect(result).toBe(false)
    })

    it("空密码验证", async () => {
      const hash = await hashPassword("")
      const result = await verifyPassword("", hash)
      expect(result).toBe(true)
    })

    it("区分大小写", async () => {
      const hash = await hashPassword("Password")
      const result = await verifyPassword("password", hash)
      expect(result).toBe(false)
    })

    it("长密码验证", async () => {
      const longPassword = "a".repeat(1000)
      const hash = await hashPassword(longPassword)
      const result = await verifyPassword(longPassword, hash)
      expect(result).toBe(true)
    })

    it("round-trip：hash 后 verify 一定成功", async () => {
      const passwords = ["test", "中文密码", "特殊字符!@#$%", "with spaces"]
      for (const pwd of passwords) {
        const hash = await hashPassword(pwd)
        expect(await verifyPassword(pwd, hash)).toBe(true)
      }
    })
  })
})

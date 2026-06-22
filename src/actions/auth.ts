"use server"

import { prisma } from "@/lib/prisma"
import { hashPassword } from "@/lib/password"
import { registerLimiter, checkRateLimit } from "@/lib/rate-limit"

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MAX_NAME_LENGTH = 30
const MAX_PASSWORD_LENGTH = 128

// 注册新账号。面向未登录用户，故不做 getServerSession 守卫。
// 错误以 throw new Error(中文消息) 抛出，供前端 catch 后展示在错误横幅。
export async function registerUser(formData: FormData) {
  const name = (formData.get("name") as string)?.trim()
  const email = (formData.get("email") as string)?.trim().toLowerCase()
  const password = formData.get("password") as string

  if (!name) throw new Error("召唤师名称不能为空")
  if (name.length > MAX_NAME_LENGTH) throw new Error(`召唤师名称不能超过 ${MAX_NAME_LENGTH} 个字符`)
  if (!email || !EMAIL_RE.test(email)) throw new Error("请输入有效的邮箱")
  if (!password || password.length < 6) throw new Error("密码至少 6 位")
  if (password.length > MAX_PASSWORD_LENGTH) throw new Error("密码不能超过 128 位")

  // 速率限制：每小时最多 5 次注册
  await checkRateLimit(registerLimiter, email, "注册")

  const hashed = await hashPassword(password)

  try {
    await prisma.user.create({
      data: {
        name,
        email,
        password: hashed,
        // seed 与原体验登录一致的默认值，保证导航栏/资料页 UI 不空白；后续可在设置页修改。
        image: "/avatars/faker.png",
        lolRank: "Challenger",
        lp: 1234,
        server: "IONIA",
      },
    })
  } catch (e: unknown) {
    // Prisma P2002 = 唯一约束冲突（并发注册同邮箱）
    if (e && typeof e === "object" && "code" in e && e.code === "P2002") {
      throw new Error("该邮箱已被注册")
    }
    throw e
  }

  return { success: true }
}

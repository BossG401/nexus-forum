"use server"

import { prisma } from "@/lib/prisma"
import { hashPassword } from "@/lib/password"

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// 注册新账号。面向未登录用户，故不做 getServerSession 守卫。
// 错误以 throw new Error(中文消息) 抛出，供前端 catch 后展示在错误横幅。
export async function registerUser(formData: FormData) {
  const name = (formData.get("name") as string)?.trim()
  const email = (formData.get("email") as string)?.trim().toLowerCase()
  const password = formData.get("password") as string

  if (!name) throw new Error("召唤师名称不能为空")
  if (!email || !EMAIL_RE.test(email)) throw new Error("请输入有效的邮箱")
  if (!password || password.length < 6) throw new Error("密码至少 6 位")

  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) throw new Error("该邮箱已被注册")

  const hashed = await hashPassword(password)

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

  return { success: true }
}

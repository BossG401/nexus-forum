import bcrypt from "bcryptjs"

// bcrypt 哈希工具 — 仅在服务端（Server Action / NextAuth authorize）使用。
// cost factor 12：安全与性能的平衡，Neon/Vercel serverless 下耗时可接受。
export const hashPassword = (plain: string) => bcrypt.hash(plain, 12)

export const verifyPassword = (plain: string, hash: string) => bcrypt.compare(plain, hash)

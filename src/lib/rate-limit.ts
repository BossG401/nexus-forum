import { Ratelimit } from "@upstash/ratelimit"
import { Redis } from "@upstash/redis"

// ── Upstash Redis 客户端 ──
// 仅当两个环境变量都齐全时才构造客户端：
//   UPSTASH_REDIS_REST_URL   — 从 Upstash 控制台复制
//   UPSTASH_REDIS_REST_TOKEN — 从 Upstash 控制台复制
// 缺失时（本地开发 / CI / 未配密钥的预览环境）降级为放行所有请求，
// 避免限流依赖把 register / 发帖 / 评论 / 投票 全部打挂。
// 生产环境务必配置这两个变量，否则站点将完全没有速率保护。
const UPSTASH_URL = process.env.UPSTASH_REDIS_REST_URL
const UPSTASH_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN

const redis = UPSTASH_URL && UPSTASH_TOKEN
  ? new Redis({ url: UPSTASH_URL, token: UPSTASH_TOKEN })
  : null

if (!redis) {
  console.warn(
    "[rate-limit] UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN 未配置，" +
    "速率限制已降级为放行（fail-open）。生产环境请务必配置 Upstash 密钥。",
  )
}

// ── 预定义的速率限制规则 ──
// 每个规则 = 滑动窗口内的最大请求数 + 窗口时长。
// redis 为 null 时对应限流器也为 null，checkRateLimit 会直接放行。

/** 注册：每小时最多 5 次（防止批量注册假账号） */
export const registerLimiter = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(5, "1 h"),
      analytics: true,
      prefix: "ratelimit:register",
    })
  : null

/** 发帖：每小时最多 10 篇（防止刷帖） */
export const createPostLimiter = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(10, "1 h"),
      analytics: true,
      prefix: "ratelimit:create-post",
    })
  : null

/** 评论：每分钟最多 5 条（防止刷评论） */
export const createCommentLimiter = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(5, "1 m"),
      analytics: true,
      prefix: "ratelimit:create-comment",
    })
  : null

/** 投票：每分钟最多 20 次（防止刷票） */
export const voteLimiter = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(20, "1 m"),
      analytics: true,
      prefix: "ratelimit:vote",
    })
  : null

// ── 通用检查函数 ──
// 在 server action 中调用。limiter 为 null（未配置 Upstash）时直接放行；
// 触发限流时抛出中文错误供前端 catch 展示。
export async function checkRateLimit(
  limiter: Ratelimit | null,
  identifier: string,
  actionName: string,
): Promise<void> {
  // 未启用限流（Upstash 缺失）→ 放行
  if (!limiter) return

  const { success, limit, remaining, reset } = await limiter.limit(identifier)

  if (!success) {
    const resetInSeconds = Math.ceil((reset - Date.now()) / 1000)
    const resetMinutes = Math.ceil(resetInSeconds / 60)
    throw new Error(
      `${actionName}操作太频繁，请 ${resetMinutes} 分钟后再试（限制：${limit} 次/窗口）`,
    )
  }

  // 开发环境下日志查看限流状态
  if (process.env.NODE_ENV === "development") {
    console.log(
      `[rate-limit] ${actionName}: ${remaining}/${limit} remaining, resets in ${Math.ceil((reset - Date.now()) / 1000)}s`,
    )
  }
}

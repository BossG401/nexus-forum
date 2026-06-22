import { describe, it, expect, vi, afterEach } from "vitest"
import {
  mapPrismaPost,
  mapPrismaComment,
  mapPrismaNotification,
} from "@/lib/mappers"

// ── timeAgo() 是模块内部函数，通过 mapPrisma* 间接测试 ──
// 我们用 vi.useFakeTimers 控制 "现在" 时间来精确测试相对时间

afterEach(() => {
  vi.useRealTimers()
})

function makePost(overrides: Record<string, unknown> = {}) {
  return {
    id: "post-1",
    title: "测试帖子",
    content: "内容摘要",
    fullContent: null,
    imageUrl: null,
    tag: "#Gameplay",
    tagAccent: "neon-blue",
    upvotes: 10,
    downvotes: 2,
    commentCount: 5,
    createdAt: new Date("2025-01-15T12:00:00Z"),
    author: {
      name: "测试玩家",
      image: null,
      lolRank: "Diamond",
    },
    ...overrides,
  }
}

function makeComment(overrides: Record<string, unknown> = {}) {
  return {
    id: "comment-1",
    content: "好帖子！",
    createdAt: new Date("2025-01-15T12:00:00Z"),
    postId: "post-1",
    author: {
      name: "评论者",
      image: "/avatars/user1.svg",
      lolRank: "Gold",
    },
    ...overrides,
  }
}

function makeNotification(overrides: Record<string, unknown> = {}) {
  return {
    id: "notif-1",
    type: "COMMENT",
    message: "张三评论了你的帖子",
    read: false,
    createdAt: new Date("2025-01-15T12:00:00Z"),
    postId: "post-1",
    actor: {
      name: "张三",
      image: "/avatars/user2.svg",
      lolRank: "Platinum",
    },
    ...overrides,
  }
}

// ── mapPrismaPost() ──
describe("mapPrismaPost", () => {
  it("正确映射基本字段", () => {
    const post = makePost()
    const mapped = mapPrismaPost(post)

    expect(mapped.id).toBe("post-1")
    expect(mapped.title).toBe("测试帖子")
    expect(mapped.content).toBe("内容摘要")
    expect(mapped.tag).toBe("#Gameplay")
    expect(mapped.tagAccent).toBe("neon-blue")
    expect(mapped.upvotes).toBe(10)
    expect(mapped.downvotes).toBe(2)
    expect(mapped.commentCount).toBe(5)
  })

  it("fullContent 为 null 时返回 undefined", () => {
    const mapped = mapPrismaPost(makePost({ fullContent: null }))
    expect(mapped.fullContent).toBeUndefined()
  })

  it("fullContent 有值时正确传递", () => {
    const mapped = mapPrismaPost(makePost({ fullContent: "完整内容" }))
    expect(mapped.fullContent).toBe("完整内容")
  })

  it("imageUrl 为 null 时返回 null", () => {
    const mapped = mapPrismaPost(makePost({ imageUrl: null }))
    expect(mapped.imageUrl).toBeNull()
  })

  it("imageUrl 有值时正确传递", () => {
    const url = "https://example.com/image.png"
    const mapped = mapPrismaPost(makePost({ imageUrl: url }))
    expect(mapped.imageUrl).toBe(url)
  })

  it("作者信息映射正确（null 字段使用默认值）", () => {
    const mapped = mapPrismaPost(makePost())
    expect(mapped.author.name).toBe("测试玩家")
    expect(mapped.author.avatarUrl).toBe("/avatars/default.svg")
    expect(mapped.author.rank).toBe("Diamond")
  })

  it("作者 name 为 null 时使用默认名", () => {
    const mapped = mapPrismaPost(
      makePost({
        author: { name: null, image: null, lolRank: "Gold" },
      })
    )
    expect(mapped.author.name).toBe("未知召唤师")
  })

  it("userVote 默认为 null", () => {
    const mapped = mapPrismaPost(makePost())
    expect(mapped.userVote).toBeNull()
  })

  it("userVote 为 'upvote' 时正确传递", () => {
    const mapped = mapPrismaPost(makePost({ userVote: "upvote" }))
    expect(mapped.userVote).toBe("upvote")
  })

  it("userVote 为 'downvote' 时正确传递", () => {
    const mapped = mapPrismaPost(makePost({ userVote: "downvote" }))
    expect(mapped.userVote).toBe("downvote")
  })

  // ── timeAgo 相对时间测试 ──
  describe("createdAt 时间格式化 (timeAgo)", () => {
    it("刚刚（< 60 秒）", () => {
      vi.useFakeTimers()
      vi.setSystemTime(new Date("2025-01-15T12:00:50Z"))
      const mapped = mapPrismaPost(makePost())
      expect(mapped.createdAt).toBe("刚刚")
    })

    it("X 分钟前（60 秒 ~ 59 分钟）", () => {
      vi.useFakeTimers()
      vi.setSystemTime(new Date("2025-01-15T12:05:00Z"))
      const mapped = mapPrismaPost(makePost())
      expect(mapped.createdAt).toBe("5 分钟前")
    })

    it("X 小时前（1 ~ 23 小时）", () => {
      vi.useFakeTimers()
      vi.setSystemTime(new Date("2025-01-15T15:00:00Z"))
      const mapped = mapPrismaPost(makePost())
      expect(mapped.createdAt).toBe("3 小时前")
    })

    it("X 天前（1 ~ 6 天）", () => {
      vi.useFakeTimers()
      vi.setSystemTime(new Date("2025-01-18T12:00:00Z"))
      const mapped = mapPrismaPost(makePost())
      expect(mapped.createdAt).toBe("3 天前")
    })

    it("X 周前（1 ~ 3 周）", () => {
      vi.useFakeTimers()
      vi.setSystemTime(new Date("2025-01-29T12:00:00Z"))
      const mapped = mapPrismaPost(makePost())
      expect(mapped.createdAt).toBe("2 周前")
    })

    it("X 个月前（≥ 4 周）", () => {
      vi.useFakeTimers()
      vi.setSystemTime(new Date("2025-02-15T12:00:00Z"))
      const mapped = mapPrismaPost(makePost())
      expect(mapped.createdAt).toBe("1 个月前")
    })
  })
})

// ── mapPrismaComment() ──
describe("mapPrismaComment", () => {
  it("正确映射基本字段", () => {
    const comment = makeComment()
    const mapped = mapPrismaComment(comment)

    expect(mapped.id).toBe("comment-1")
    expect(mapped.postId).toBe("post-1")
    expect(mapped.content).toBe("好帖子！")
    expect(mapped.upvotes).toBe(0) // 评论暂无投票系统
  })

  it("作者映射正确", () => {
    const mapped = mapPrismaComment(makeComment())
    expect(mapped.author.name).toBe("评论者")
    expect(mapped.author.avatarUrl).toBe("/avatars/user1.svg")
    expect(mapped.author.rank).toBe("Gold")
  })

  it("作者信息缺失时使用默认值", () => {
    const mapped = mapPrismaComment(
      makeComment({
        author: { name: null, image: null, lolRank: null },
      })
    )
    expect(mapped.author.name).toBe("未知召唤师")
    expect(mapped.author.avatarUrl).toBe("/avatars/default.svg")
    expect(mapped.author.rank).toBe("Gold")
  })

  it("createdAt 格式化为相对时间", () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date("2025-01-15T12:05:00Z"))
    const mapped = mapPrismaComment(makeComment())
    expect(mapped.createdAt).toBe("5 分钟前")
  })
})

// ── mapPrismaNotification() ──
describe("mapPrismaNotification", () => {
  it("正确映射基本字段", () => {
    const notif = makeNotification()
    const mapped = mapPrismaNotification(notif)

    expect(mapped.id).toBe("notif-1")
    expect(mapped.message).toBe("张三评论了你的帖子")
    expect(mapped.read).toBe(false)
    expect(mapped.postId).toBe("post-1")
  })

  it("type 转换为小写", () => {
    const mapped = mapPrismaNotification(makeNotification({ type: "COMMENT" }))
    expect(mapped.type).toBe("comment")
  })

  it("type 为 VOTE 时转换正确", () => {
    const mapped = mapPrismaNotification(makeNotification({ type: "VOTE" }))
    expect(mapped.type).toBe("vote")
  })

  it("postId 为 null 时返回 null", () => {
    const mapped = mapPrismaNotification(makeNotification({ postId: null }))
    expect(mapped.postId).toBeNull()
  })

  it("actor 映射正确", () => {
    const mapped = mapPrismaNotification(makeNotification())
    expect(mapped.actor.name).toBe("张三")
    expect(mapped.actor.avatarUrl).toBe("/avatars/user2.svg")
  })

  it("createdAt 格式化为相对时间", () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date("2025-01-15T12:30:00Z"))
    const mapped = mapPrismaNotification(makeNotification())
    expect(mapped.createdAt).toBe("30 分钟前")
  })
})

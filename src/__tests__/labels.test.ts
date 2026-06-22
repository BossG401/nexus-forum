import { describe, it, expect } from "vitest"
import { tagLabel, rankLabel, TAG_LABELS, RANK_LABELS } from "@/lib/labels"

// ── TAG_LABELS 映射表完整性 ──
describe("TAG_LABELS", () => {
  it("包含所有 7 个标签", () => {
    expect(Object.keys(TAG_LABELS)).toHaveLength(7)
  })

  it("每个值都是中文", () => {
    for (const value of Object.values(TAG_LABELS)) {
      expect(value).not.toContain("#")
      expect(value.length).toBeGreaterThanOrEqual(2)
    }
  })
})

// ── tagLabel() ──
describe("tagLabel", () => {
  it("将已知标签映射为中文", () => {
    expect(tagLabel("#PatchNotes")).toBe("版本公告")
    expect(tagLabel("#Esports")).toBe("电子竞技")
    expect(tagLabel("#LookingForGroup")).toBe("组队招募")
    expect(tagLabel("#Gameplay")).toBe("玩法攻略")
    expect(tagLabel("#Memes")).toBe("娱乐玩梗")
    expect(tagLabel("#Champions")).toBe("英雄讨论")
    expect(tagLabel("#Strategy")).toBe("战术策略")
  })

  it("未知标签去掉 # 作为兜底", () => {
    expect(tagLabel("#Unknown")).toBe("Unknown")
    expect(tagLabel("#BugReports")).toBe("BugReports")
  })

  it("不带 # 的字符串原样返回", () => {
    expect(tagLabel("PlainTag")).toBe("PlainTag")
  })

  it("空字符串返回空字符串", () => {
    expect(tagLabel("")).toBe("")
  })
})

// ── RANK_LABELS 映射表完整性 ──
describe("RANK_LABELS", () => {
  it("包含所有 10 个段位", () => {
    expect(Object.keys(RANK_LABELS)).toHaveLength(10)
  })

  it("包含从低到高的完整段位序列", () => {
    const expectedRanks = [
      "Iron",
      "Bronze",
      "Silver",
      "Gold",
      "Platinum",
      "Emerald",
      "Diamond",
      "Master",
      "Grandmaster",
      "Challenger",
    ]
    for (const rank of expectedRanks) {
      expect(RANK_LABELS).toHaveProperty(rank)
    }
  })
})

// ── rankLabel() ──
describe("rankLabel", () => {
  it("将所有 10 个段位映射为中文", () => {
    expect(rankLabel("Iron")).toBe("黑铁")
    expect(rankLabel("Bronze")).toBe("青铜")
    expect(rankLabel("Silver")).toBe("白银")
    expect(rankLabel("Gold")).toBe("黄金")
    expect(rankLabel("Platinum")).toBe("铂金")
    expect(rankLabel("Emerald")).toBe("翡翠")
    expect(rankLabel("Diamond")).toBe("钻石")
    expect(rankLabel("Master")).toBe("大师")
    expect(rankLabel("Grandmaster")).toBe("宗师")
    expect(rankLabel("Challenger")).toBe("最强王者")
  })

  it("未知段位原样返回", () => {
    expect(rankLabel("Unknown")).toBe("Unknown")
    expect(rankLabel("")).toBe("")
  })
})

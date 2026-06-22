"use client"

import { useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { signIn } from "next-auth/react"
import { AlertCircle, Loader2, Lock, LogIn, Mail, User, UserPlus, Zap } from "lucide-react"
import { registerUser } from "@/actions/auth"
import { cn } from "@/lib/utils"

type Mode = "login" | "register"

const fieldCls =
  "w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary/45 focus:ring-3 focus:ring-primary/15"

const labelCls = "mb-2 flex items-center gap-2 text-sm font-medium text-muted-foreground"

function GithubIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12 .5C5.37.5 0 5.78 0 12.29c0 5.2 3.44 9.6 8.21 11.16.6.11.82-.25.82-.56 0-.28-.01-1.02-.02-2-3.34.71-4.04-1.59-4.04-1.59-.55-1.37-1.34-1.74-1.34-1.74-1.09-.73.08-.72.08-.72 1.21.08 1.84 1.22 1.84 1.22 1.07 1.8 2.81 1.28 3.5.98.11-.76.42-1.28.76-1.57-2.67-.3-5.47-1.31-5.47-5.81 0-1.28.47-2.33 1.24-3.15-.12-.3-.54-1.51.12-3.15 0 0 1.01-.32 3.3 1.2.96-.26 1.98-.39 3-.4 1.02 0 2.04.14 3 .4 2.28-1.52 3.29-1.2 3.29-1.2.66 1.64.24 2.85.12 3.15.77.82 1.24 1.87 1.24 3.15 0 4.51-2.81 5.5-5.49 5.79.43.36.81 1.09.81 2.2 0 1.59-.01 2.87-.01 3.26 0 .31.22.68.83.56C20.57 21.88 24 17.49 24 12.29 24 5.78 18.63.5 12 .5z" />
    </svg>
  )
}

export function AuthForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const callbackUrl = searchParams.get("callbackUrl") || "/"

  const [mode, setMode] = useState<Mode>("login")
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function switchMode(next: Mode) {
    setMode(next)
    setError(null)
  }

  // 凭据登录 — 成功后整页刷新以触发 layout 重新拉取用户
  async function doCredentialsLogin(loginEmail: string, loginPassword: string) {
    const result = await signIn("credentials", {
      email: loginEmail,
      password: loginPassword,
      redirect: false,
    })
    if (result?.error) {
      throw new Error("邮箱或密码错误")
    }
    router.push(callbackUrl)
    router.refresh()
  }

  async function handleLogin() {
    await doCredentialsLogin(email, password)
  }

  async function handleRegister() {
    if (password !== confirm) {
      throw new Error("两次输入的密码不一致")
    }
    const fd = new FormData()
    fd.set("name", name)
    fd.set("email", email)
    fd.set("password", password)
    await registerUser(fd) // 失败时抛出中文错误
    // 注册成功，立即用同一凭据登录并跳转
    await doCredentialsLogin(email, password)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      if (mode === "login") await handleLogin()
      else await handleRegister()
      // 成功路径会 router.push 跳走，无需复位 loading
    } catch (err) {
      setError(err instanceof Error ? err.message : mode === "login" ? "登录失败" : "注册失败")
      setLoading(false)
    }
  }

  const isLogin = mode === "login"

  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8 animate-fade-in-up">
      {/* ── 头部 ── */}
      <div className="mb-6 flex flex-col items-center text-center">
        <span className="mb-3 grid size-11 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm">
          <Zap size={22} strokeWidth={2.4} />
        </span>
        <h1 className="text-xl font-bold tracking-tight text-foreground">
          {isLogin ? "登录 NEXUS" : "加入 NEXUS"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {isLogin ? "欢迎回来，召唤师。" : "创建账号，加入社区讨论。"}
        </p>
      </div>

      {/* ── 登录 / 注册 切换 ── */}
      <div className="mb-6 grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
        {(["login", "register"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => switchMode(m)}
            className={cn(
              "rounded-lg px-3 py-2 text-sm font-semibold transition-colors",
              mode === m
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {m === "login" ? "登录" : "注册"}
          </button>
        ))}
      </div>

      {/* ── 错误横幅 ── */}
      {error && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-2.5 animate-fade-in">
          <AlertCircle size={15} className="shrink-0 text-destructive" />
          <p className="text-sm text-destructive">{error}</p>
        </div>
      )}

      {/* ── 表单 ── */}
      <form onSubmit={handleSubmit} className="space-y-4">
        {!isLogin && (
          <div>
            <label htmlFor="reg-name" className={labelCls}>
              <User size={14} className="text-muted-foreground" />
              召唤师名称
            </label>
            <input
              id="reg-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Hide on bush"
              maxLength={50}
              required
              autoComplete="username"
              className={fieldCls}
            />
          </div>
        )}

        <div>
          <label htmlFor="auth-email" className={labelCls}>
            <Mail size={14} className="text-muted-foreground" />
            邮箱
          </label>
          <input
            id="auth-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
            autoComplete="email"
            className={fieldCls}
          />
        </div>

        <div>
          <label htmlFor="auth-password" className={labelCls}>
            <Lock size={14} className="text-muted-foreground" />
            密码
          </label>
          <input
            id="auth-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={isLogin ? "输入密码" : "至少 6 位"}
            minLength={isLogin ? undefined : 6}
            required
            autoComplete={isLogin ? "current-password" : "new-password"}
            className={fieldCls}
          />
        </div>

        {!isLogin && (
          <div>
            <label htmlFor="auth-confirm" className={labelCls}>
              <Lock size={14} className="text-muted-foreground" />
              确认密码
            </label>
            <input
              id="auth-confirm"
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="再次输入密码"
              required
              autoComplete="new-password"
              className={fieldCls}
            />
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? (
            <>
              <Loader2 size={15} className="animate-spin" />
              {isLogin ? "登录中…" : "注册中…"}
            </>
          ) : isLogin ? (
            <>
              <LogIn size={15} />
              登录
            </>
          ) : (
            <>
              <UserPlus size={15} />
              注册
            </>
          )}
        </button>
      </form>

      {/* ── 分隔线 ── */}
      <div className="my-5 flex items-center gap-3">
        <span className="h-px flex-1 bg-border" />
        <span className="text-xs text-muted-foreground">或</span>
        <span className="h-px flex-1 bg-border" />
      </div>

      {/* ── GitHub 登录 ── */}
      <button
        type="button"
        disabled={loading}
        onClick={() => signIn("github", { callbackUrl })}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-card px-6 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
      >
        <GithubIcon size={16} />
        使用 GitHub 继续
      </button>
    </div>
  )
}

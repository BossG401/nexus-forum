import { Suspense } from "react"
import { getServerSession } from "next-auth"
import { redirect } from "next/navigation"
import { authOptions } from "@/lib/auth"
import { AuthForm } from "@/components/auth/AuthForm"

export default async function LoginPage() {
  const session = await getServerSession(authOptions)
  if (session?.user?.id) redirect("/")

  return (
    <div className="mx-auto w-full max-w-md py-6">
      <Suspense>
        <AuthForm />
      </Suspense>
    </div>
  )
}

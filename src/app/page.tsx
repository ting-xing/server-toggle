"use client"

import { AuthGuard } from "@/components/auth-guard"
import { MainContent } from "@/components/main-content"

export default function Home() {
  return (
    <AuthGuard>
      <MainContent />
    </AuthGuard>
  )
}

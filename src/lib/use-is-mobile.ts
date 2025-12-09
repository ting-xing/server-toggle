"use client"

import { useEffect, useState } from "react"

export function useIsMobile() {
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    // 使用 matchMedia API，更可靠且避免 SSR 问题
    const mediaQuery = window.matchMedia("(max-width: 639px)") // sm breakpoint
    
    const updateIsMobile = () => {
      setIsMobile(mediaQuery.matches)
    }

    // 初始检查
    updateIsMobile()

    // 使用 addEventListener 而不是 addListener（更现代）
    // 注意：matchMedia 返回的 MediaQueryList 在较新浏览器支持 addEventListener
    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener("change", updateIsMobile)
      return () => {
        mediaQuery.removeEventListener("change", updateIsMobile)
      }
    } else {
      // 兼容旧浏览器
      mediaQuery.addListener(updateIsMobile)
      return () => {
        mediaQuery.removeListener(updateIsMobile)
      }
    }
  }, [])

  return isMobile
}


'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { ensureCsrfToken } from '@/lib/api'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'

export function Providers({ children }: { children: ReactNode }) {
  // App Router の画面遷移を跨いで同じ QueryClient を使います。
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { refetchOnWindowFocus: false } },
      }),
  )

  useEffect(() => {
    // React版と同様に初回表示時にもCSRFトークンを取得します。
    // APIが停止中でも画面自体は表示し、操作時に再取得を試みます。
    void ensureCsrfToken().catch(() => {})
  }, [])

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      {process.env.NODE_ENV === 'development' && (
        <ReactQueryDevtools initialIsOpen={false} />
      )}
    </QueryClientProvider>
  )
}

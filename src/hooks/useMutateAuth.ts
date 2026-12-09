'use client'
/* ーーー
 */

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import useStore from '@/store'
import type { Credential } from '@/types'
import { api, ensureCsrfToken } from '@/lib/api'
import { useError } from './useError'

// useMutateAuthは、認証関連の操作（ログイン、ログアウト、ユーザー登録など）を行うためのカスタムフックです。

export const useMutateAuth = () => {
  const router = useRouter()
  const queryClient = useQueryClient()
  const resetEditedTask = useStore((state) => state.resetEditedTask)
  const { switchErrorHandling } = useError()
}

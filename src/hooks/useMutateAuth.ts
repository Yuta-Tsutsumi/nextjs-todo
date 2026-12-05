'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import useStore from '@/store'
import type { Credential } from '@/types'
import { api, ensureCsrfToken } from '@/lib/api'
import { useError } from './useError'

export const useMutateAuth = () => {
  const router = useRouter()
  const queryClient = useQueryClient()
  const resetEditedTask = useStore((state) => state.resetEditedTask)
  const { switchErrorHandling } = useError()
}

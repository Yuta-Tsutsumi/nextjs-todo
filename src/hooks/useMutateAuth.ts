'use client'

/* ---------------------------------------------------
このファイルの主な役割：
・ユーザーのログイン、ユーザー登録、ログアウトの認証処理を管理する。
・TanStack QueryのuseMutation()を使用して、認証APIへのHTTPリクエストを実行する。
・認証APIへのリクエスト送信前にCSRFトークンを取得する。
・ログイン成功後はタスクのキャッシュと編集状態をリセットし、Todo画面に遷移する。
・ユーザー登録時はバックエンドにユーザー情報を送信する。
・ログアウト成功後はタスクのキャッシュと編集状態をリセットし、ログイン画面に遷移する。
・認証処理でエラーが発生した場合は、共通のエラーハンドリングを実行する。

useMutateAuth()：ログイン・ユーザー登録・ログアウトの処理を提供するカスタムフック。
useMutation()：データの登録・更新・削除などの非同期処理を管理するTanStack Queryのフック。
useQueryClient()：TanStack Queryのキャッシュを管理するQueryClientを取得するフック。
useRouter()：Next.jsで画面遷移を行うためのフック。
useStore()：アプリケーションの共有状態を取得・更新するカスタムフック。
useError()：エラーの種類に応じた共通処理を提供するカスタムフック。
ensureCsrfToken()：CSRFトークンが未設定の場合に取得する非同期関数。
api.post()：バックエンドAPIにPOSTリクエストを送信するメソッド。
mutationFn：useMutation()が実行する非同期処理を定義するプロパティ。
onSuccess：非同期処理が成功した場合に実行するコールバック関数。
onError：非同期処理が失敗した場合に実行するコールバック関数。
removeQueries()：指定したクエリキーに一致するキャッシュを削除するメソッド。
--------------------------------------------------- */

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import useStore from '@/store'
import type { Credential } from '@/types'
import { api, ensureCsrfToken } from '@/lib/api'
import { useError } from './useError'

// 「useMutateAuth()」は、ログイン・ユーザー登録・ログアウトを管理するカスタムフック。
// 「useRouter()」で画面遷移用の機能を取得し、「useQueryClient()」でAPIデータのキャッシュ管理機能を取得する。
// 「useStore()」から編集中のタスクをリセットする関数を取得する。
// 「useError()」から、認証処理でエラーが発生した場合に使用する共通のエラー処理関数を取得する。
export const useMutateAuth = () => {
  const router = useRouter()
  const queryClient = useQueryClient()
  const resetEditedTask = useStore((state) => state.resetEditedTask)
  const { switchErrorHandling } = useError()

  // 「loginMutation」は、ログインAPIへのリクエストと実行結果を管理するMutationオブジェクト。
  // 「useMutation()」は、データの変更を伴う非同期処理を管理するTanStack Queryのフック。
  // 「mutationFn」はログイン時に実行する関数で、引数の「user: Credential」にはメールアドレスやパスワードなどの認証情報が格納される。
  // 「await ensureCsrfToken()」でCSRFトークンの準備を完了してから、「api.post()」でログイン情報を送信する。
  const loginMutation = useMutation({
    mutationFn: async (user: Credential) => {
      await ensureCsrfToken()
      return api.post('/login', user)
    },

    // 「onSuccess」は、ログインAPIへのリクエストが正常に完了した場合に実行する処理。
    // 「removeQueries()」で「tasks」に一致するクエリキャッシュを削除し、別ユーザーのタスクが表示されることを防ぐ。
    // 「resetEditedTask()」で編集中のTodoタスクの状態をリセットする。
    // 「router.push('/todo')」でTodo画面に遷移し、ブラウザーの履歴に遷移先を追加する。
    onSuccess: () => {
      // 別ユーザーのタスクをキャッシュから表示しないようにします。
      queryClient.removeQueries({ queryKey: ['tasks'] })
      resetEditedTask()
      router.push('/todo')
    },

    // 「onError」は、ログインAPIへのリクエストが失敗した場合に実行する処理。
    // 「switchErrorHandling」に発生したエラーを渡し、エラーの種類に応じた共通処理を実行する。
    onError: switchErrorHandling,
  })

  // 「registerMutation」は、ユーザー登録APIへのリクエストと実行結果を管理するMutationオブジェクト。
  // 「mutationFn」はユーザー登録時に実行する関数で、引数の「user: Credential」に登録する認証情報が格納される。
  // 「await ensureCsrfToken()」でCSRFトークンの準備を完了してから、「api.post('/signup', user)」で登録情報を送信する。
  // 登録処理でエラーが発生した場合は、「switchErrorHandling」で共通のエラー処理を実行する。
  const registerMutation = useMutation({
    mutationFn: async (user: Credential) => {
      await ensureCsrfToken()
      return api.post('/signup', user)
    },
    onError: switchErrorHandling,
  })

  // 「logoutMutation」は、ログアウトAPIへのリクエストと実行結果を管理するMutationオブジェクト。
  // 「mutationFn」はログアウト時に実行する非同期関数。
  // 「await ensureCsrfToken()」でCSRFトークンの準備を完了してから、「api.post('/logout')」でログアウトを要求する。
  // ログアウト処理でエラーが発生した場合は、「switchErrorHandling」で共通のエラー処理を実行する。
  const logoutMutation = useMutation({
    mutationFn: async () => {
      await ensureCsrfToken()
      return api.post('/logout')
    },

    // 「onSuccess」は、ログアウトAPIへのリクエストが正常に完了した場合に実行する処理。
    // 「removeQueries()」で「tasks」に一致するクエリキャッシュを削除し、ログアウト後にタスク情報が残ることを防ぐ。
    // 「resetEditedTask()」で編集中のTodoタスクの状態をリセットする。
    // 「router.replace('/')」でログイン画面に遷移し、現在の履歴を置き換える。
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: ['tasks'] })
      resetEditedTask()
      router.replace('/')
    },

    onError: switchErrorHandling,
  })

  // 「return」は、カスタムフックから呼び出し元に値を返すためのキーワード。
  // 「loginMutation」「registerMutation」「logoutMutation」の3つのMutationオブジェクトを返す。
  // 他のコンポーネントからuseMutateAuth()を呼び出すことで、各認証処理の実行や実行状態の取得が可能になる。
  return { loginMutation, registerMutation, logoutMutation }
}

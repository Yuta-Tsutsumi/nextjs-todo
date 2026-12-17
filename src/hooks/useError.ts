'use client'

/* ---------------------------------------------------
このファイルの主な役割：
・バックエンドAPIで発生したエラーのメッセージを取得する。
・Axiosのエラーと通常のJavaScriptのエラーを判別する。
・エラーメッセージの内容に応じて処理を切り替える。
・CSRFトークンが無効な場合は、トークンを再取得する。
・JWTが無効または期限切れの場合は、編集状態をリセットしてログイン画面に遷移する。
・メールアドレスの重複やログイン認証失敗などのエラーを画面に表示する。
・開発環境ではHTTPステータスなどのエラー情報を出力する。

extractErrorMessage()：エラー情報からメッセージを取り出す関数。
useError()：エラー処理をまとめたカスタムフック。
switchErrorHandling()：エラーの種類に応じて処理を切り替える関数。
axios.isAxiosError()：Axiosによるエラーかどうかを判定する関数。
useRouter()：Next.jsで画面遷移を行うためのフック。
useStore()：アプリケーションの共有状態を取得・更新するカスタムフック。
useCallback()：関数の参照を依存配列に基づいて保持するReactのフック。
refreshCsrfToken()：CSRFトークンを再取得する関数。
router.replace()：現在の履歴を置き換えて別のページに遷移するメソッド。
--------------------------------------------------- */

import { useCallback } from 'react'
import axios from 'axios'
import { useRouter } from 'next/navigation'
import { refreshCsrfToken } from '@/lib/api'
import useStore from '@/store'

// 「extractErrorMessage()」は、発生したエラーからメッセージを取得する関数。
// 「err: unknown」は、受け取るエラー情報のデータ型が不明であることを表す。
// 「axios.isAxiosError()」を使用して、AxiosによるHTTP通信のエラーかどうかを判定する。
function extractErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const data: unknown = err.response?.data

    // レスポンスデータがオブジェクトであることを確認する。
    // 「message」プロパティが文字列の場合は、その値を返す。
    // バックエンドが返したエラーメッセージを正しく取得する。
    if (data && typeof data === 'object' && 'message' in data) {
      const message = (data as { message: unknown }).message

      if (typeof message === 'string') return message
    }

    // バックエンドが「error」というプロパティを返す場合にも対応する。
    if (data && typeof data === 'object' && 'error' in data) {
      const message = (data as { error: unknown }).error

      if (typeof message === 'string') return message
    }

    // レスポンスデータ自体が文字列の場合は、その値を返す。
    // メッセージを取得できなかった場合はAxiosのエラーメッセージを返す。
    if (typeof data === 'string') return data

    return err.message
  }

  // Axios以外のエラーの場合は、JavaScriptの標準Errorオブジェクトかどうかを判定する。
  // Errorオブジェクトであればmessageを返す。
  return err instanceof Error ? err.message : 'An unexpected error occurred'
}

// 「useError()」は、エラーの種類に応じた処理を提供するカスタムフック。
// 「useRouter()」で画面遷移用の機能を取得する。
// 「useStore()」から編集中のTodoタスクをリセットする関数を取得する。
export const useError = () => {
  const router = useRouter()
  const resetEditedTask = useStore((state) => state.resetEditedTask)

  // 「switchErrorHandling」は、受け取ったエラーの種類に応じて処理を切り替える関数。
  // 「useCallback()」によって関数の参照を維持する。
  const switchErrorHandling = useCallback(
    (err: unknown) => {
      // 発生したエラーからメッセージを取得する。
      const msg = extractErrorMessage(err)

      // 開発環境の場合のみ、API通信エラーの詳細をコンソールに出力する。
      // HTTPステータス・URL・エラーメッセージを確認できる。
      // Cookieや認証ヘッダーなどの機密情報は出力しない。
      if (process.env.NODE_ENV === 'development' && axios.isAxiosError(err)) {
        console.error('API通信エラー:', {
          status: err.response?.status,
          url: err.config?.url,
          message: msg,
        })
      }

      // 取得したエラーメッセージに応じて処理を切り替える。
      switch (msg) {
        // CSRFトークンが無効な場合に実行する処理。
        // 新しいCSRFトークンの取得を試みる。
        // 再取得後、ユーザーに操作のやり直しを促す。
        case 'invalid csrf token':
          void refreshCsrfToken().catch(() => {
            // 再取得失敗時は次の操作で再試行する。
          })

          alert('CSRF token is invalid, please try again')
          break

        // JWTの有効期限が切れているか、無効な場合の処理。
        // 編集状態をリセットし、ログイン画面に遷移する。
        case 'invalid or expired jwt':
          alert('access token expired, please login')
          resetEditedTask()
          router.replace('/')
          break

        // JWTが存在しない、または形式が正しくない場合の処理。
        // 編集状態をリセットし、ログイン画面に遷移する。
        case 'missing or malformed jwt':
          alert('access token is not valid, please login')
          resetEditedTask()
          router.replace('/')
          break

        // ユーザー登録時にメールアドレスが重複している場合の処理。
        case 'duplicated key not allowed':
          alert('email already exist, please use another one')
          break

        // パスワードのハッシュ照合に失敗した場合の処理。
        case 'crypto/bcrypt: hashedPassword is not the hash of the given password':
          alert('password is not correct')
          break

        // データベースから該当するレコードが見つからなかった場合の処理。
        case 'record not found':
          alert('email is not correct')
          break

        // 上記のいずれにも一致しない場合の共通処理。
        default:
          alert(msg)
      }
    },

    // useCallback()の依存配列。
    // 依存する値が変化した場合に関数を再生成する。
    [resetEditedTask, router],
  )

  // 他のコンポーネントから利用できるように関数を返す。
  return { switchErrorHandling }
}

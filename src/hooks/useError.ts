'use client'

/* ---------------------------------------------------
このファイルの主な役割：
・バックエンドAPIで発生したエラーのメッセージを取得する。
・Axiosのエラーと通常のJavaScriptのエラーを判別する。
・エラーメッセージの内容に応じて処理を切り替える。
・CSRFトークンが無効な場合は、トークンを再取得する。
・JWTが無効または期限切れの場合は、編集状態をリセットしてログイン画面に遷移する。
・メールアドレスの重複やログイン認証失敗などのエラーを画面に表示する。
・エラー処理を他のコンポーネントから利用できるカスタムフックとして提供する。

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

// 「extractErrorMessage()」は、発生したエラーからメッセージを文字列として取得する関数。
// 「err: unknown」は、受け取るエラー情報のデータ型が不明であることを表す。
// 「axios.isAxiosError()」を使用して、AxiosによるHTTP通信のエラーかどうかを判定する。
// Axiosのエラーの場合は、バックエンドから返されたレスポンスデータを取得する。
function extractErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const data: unknown = err.response?.data

    // レスポンスデータがオブジェクトであり、指定したプロパティを持つか確認する。
    // 「typeof」は値のデータ型を判定し、「in」はオブジェクト内に指定したプロパティが存在するか確認する演算子。
    // メッセージが文字列であればその値を返し、文字列でなければ次の判定に進む。
    if (data && typeof data === 'object' && 'massage' in data) {
      const message = (data as { massage: unknown }).massage
      if (typeof message === 'string') return message
    }

    // レスポンスデータ自体が文字列の場合は、その文字列をエラーメッセージとして返す。
    // オブジェクトからメッセージを取得できず、文字列でもない場合はAxiosのエラーメッセージを返す。
    if (typeof data === 'string') return data
    return err.message
  }

  // Axios以外のエラーの場合は、JavaScriptの標準Errorオブジェクトかどうかを判定する。
  // 「instanceof Error」は、errがErrorクラスのインスタンスかどうかを確認する演算子。
  // Errorオブジェクトであればmessageを返し、それ以外の場合は共通のエラーメッセージを返す。
  return err instanceof Error ? err.message : 'An unexpected error occurred'
}

// 「useError()」は、エラーの種類に応じた処理を提供するカスタムフック。
// 「useRouter()」は、Next.jsのApp Routerで画面遷移を行うための機能を取得する。
// 「useStore()」は、アプリケーションの共有状態から必要な関数を取得する。
// 「resetEditedTask」は、編集中のTodoタスクの状態をリセットするための関数。
export const useError = () => {
  const router = useRouter()
  const resetEditedTask = useStore((state) => state.resetEditedTask)

  // 「switchErrorHandling」は、受け取ったエラーの種類に応じて処理を切り替える関数。
  // 「useCallback()」は、依存する値が変わらない限り、前回と同じ関数の参照を保持するReactのフック。
  // 「extractErrorMessage()」でエラーメッセージを取得し、「switch文」で処理を振り分ける。
  // 「switch文」は、msgの値と一致するcaseを探し、該当する処理を実行する構文。
  const switchErrorHandling = useCallback(
    (err: unknown) => {
      const msg = extractErrorMessage(err)

      switch (msg) {
        // CSRFトークンが無効な場合に実行する処理。
        // 「refreshCsrfToken()」を呼び出して、新しいCSRFトークンの取得を試みる。
        // 「void」はPromiseの戻り値を使用しないことを示し、「.catch()」で再取得失敗時のエラーを処理する。
        // 最後にalert()でエラー内容を表示し、ユーザーに再操作を促す。
        case 'invalid csrf token':
          void refreshCsrfToken().catch(() => {
            // CSRFトークンの再取得は、次の操作時にも再試行されます。
          })
          alert('CSRF token is invalid, please try again')
          break

        // JWTの有効期限が切れているか、無効になっている場合に実行する処理。
        // 「alert()」で再ログインが必要であることをユーザーに通知する。
        // 「resetEditedTask()」で編集中のTodoタスクの状態をリセットする。
        // 「router.replace('/')」でログイン画面に遷移し、現在の履歴を置き換える。
        case 'invalid or expired jwt':
          alert('access token expired, please login')
          resetEditedTask()
          router.replace('/')
          break

        // JWTが存在しない、または形式が正しくない場合に実行する処理。
        // JWTが不正であることをalert()でユーザーに通知する。
        // 編集中のTodoタスクの状態をリセットし、ログイン画面に遷移する。
        // 「break」は、該当するcaseの処理を終了してswitch文から抜けるためのキーワード。
        case 'missing or malformed jwt':
          alert('access token is not valid, please login')
          resetEditedTask()
          router.replace('/')
          break

        // ユーザー登録時に、メールアドレスなどの一意制約に違反した場合の処理。
        // 「duplicated key not allowed」は、重複した値が許可されていないことを表すエラー。
        // このコードではメールアドレスの重複として扱い、別のメールアドレスの使用を促す。
        case 'duplicated key not allowed':
          alert('email already exist, please use another one')
          break

        // ログイン時に入力したパスワードが、保存されたハッシュ値と一致しない場合の処理。
        // 「bcrypt」はパスワードのハッシュ化や照合に使用されるライブラリ。
        // パスワードの照合に失敗したことをalert()でユーザーに通知する。
        case 'crypto/bcrypt: hashedPassword is not the hash of the given password':
          alert('password is not correct')
          break

        // データベースから該当するレコードが見つからなかった場合の処理。
        // 「record not found」は、検索条件に一致するデータが存在しないことを表すエラー。
        // このコードではメールアドレスが正しくないものとして扱い、ユーザーに通知する。
        case 'record not found':
          alert('email is not correct')
          break

        // 上記のいずれのcaseにも一致しない場合に実行する共通のエラー処理。
        // 「default」は、switch文に一致するcaseが存在しない場合に実行される。
        // 取得したエラーメッセージをそのままalert()でユーザーに表示する。
        default:
          alert(msg)
      }
    },

    // 「[resetEditedTask, router]」は、useCallback()の依存配列。
    // 配列内の値が前回のレンダリング時から変化した場合、関数が新しく生成される。
    // 依存する値が変化しない場合は、前回の関数の参照が再利用される。
    [resetEditedTask, router],
  )

  // 「return」は、カスタムフックから呼び出し元に値を返すためのキーワード。
  // 「{ switchErrorHandling }」は、エラー処理関数をプロパティに持つオブジェクト。
  // 他のコンポーネントからuseError()を呼び出すことで、この関数を利用できる。
  return { switchErrorHandling }
}

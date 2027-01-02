/* -------------------------------------------------------------------
このファイルの主な役割：
・Axiosを使用してバックエンドAPIとのHTTP通信を管理する。
・環境変数からAPIの接続先URLを取得する。
・Cookieを使用する認証付きHTTPリクエストを可能にする。
・CSRFトークンを取得し、形式を確認してHTTPヘッダーに設定する。
・複数のリクエストが同時に発生した場合、CSRFトークンの取得処理を共有する。

axios.create()：共通設定を持つAxiosインスタンスを生成するメソッド。
api：バックエンドAPIとの通信に使用するAxiosインスタンス。
csrfPromise：CSRFトークン取得処理のPromiseを保持する変数。
ensureCsrfToken()：CSRFトークンの取得・確認・設定を行う非同期関数。
refreshCsrfToken()：設定済みのCSRFトークンを破棄し、再取得する非同期関数。
forceRefresh：CSRFトークンを強制的に再取得するかを指定する引数。
api.get()：GETリクエストを送信するメソッド。
.then()：非同期処理が成功した場合に実行するメソッド。
.finally()：非同期処理の成功・失敗にかかわらず実行するメソッド。
---------------------------------------------------------------------- */

import axios from 'axios'
import type { CsrfToken } from '@/types'

// axios.create()を使用して、バックエンドAPIとのHTTP通信に使用するAxiosインスタンスを生成する。
// 「baseURL」はAPIの接続先URLを指定し、環境変数が未設定の場合は「http://localhost:8080」を使用する。
// 「withCredentials: true」は、Cookieなどの認証情報を送受信できるようにする設定。
// 「export const api」によって、生成したAxiosインスタンスを他のファイルから利用できるようにする。
export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080',
  withCredentials: true,
})

// 「csrfPromise」は、CSRFトークンを取得する非同期処理を保持する変数。
// 「Promise<void> | null」は、戻り値のない非同期処理のPromise、またはnullを格納できる型。
// 初期値をnullにすることで、CSRFトークンの取得処理が実行中ではない状態を表す。
let csrfPromise: Promise<void> | null = null

// 「ensureCsrfToken()」は、CSRFトークンを取得してAxiosの共通HTTPヘッダーに設定する非同期関数。
// 「forceRefresh」は、CSRFトークンを強制的に再取得するかを指定する引数。
// デフォルト値をfalseにすることで、通常は設定済みのCSRFトークンを再利用する。
export async function ensureCsrfToken(forceRefresh = false): Promise<void> {
  // CSRFトークンの取得処理が実行中の場合は、既存のPromiseを共有する。
  // 複数のリクエストによってCSRFトークンが重複取得されることを防止する。
  if (csrfPromise) {
    return csrfPromise
  }

  // 強制的な再取得が指定されておらず、共通ヘッダーにCSRFトークンが
  // 既に設定されている場合は、取得処理を省略する。
  if (!forceRefresh && api.defaults.headers.common['X-CSRF-Token']) {
    return
  }

  // 強制的な再取得が指定されている場合は、古いCSRFトークンを削除する。
  if (forceRefresh) {
    delete api.defaults.headers.common['X-CSRF-Token']
  }

  // バックエンドAPIにGETリクエストを送信し、CSRFトークンを取得する。
  // 「.then()」で取得したトークンの形式を確認し、共通HTTPヘッダーに設定する。
  // 「.finally()」でPromiseをnullに戻し、次回の取得処理を実行できる状態にする。
  csrfPromise = api
    .get<CsrfToken>('/csrf')
    .then(({ data }) => {
      // CSRFトークンが文字列であり、空文字や空白だけの文字列ではないことを確認する。
      // 不正な場合はErrorを発生させ、呼び出し元に取得失敗を通知する。
      if (
        typeof data?.csrf_token !== 'string' ||
        data.csrf_token.trim() === ''
      ) {
        throw new Error('CSRFトークンの取得に失敗しました')
      }

      // 取得したCSRFトークンをAxiosの共通HTTPヘッダーに設定する。
      api.defaults.headers.common['X-CSRF-Token'] = data.csrf_token
    })
    .finally(() => {
      csrfPromise = null
    })

  // CSRFトークンの取得処理が完了するまで待機する。
  // 取得に失敗した場合は、エラーが呼び出し元に伝わる。
  await csrfPromise
}

// 「refreshCsrfToken()」は、設定済みのCSRFトークンを破棄して再取得する非同期関数。
// ensureCsrfToken()にtrueを渡すことで、強制的に再取得を実行する。
export async function refreshCsrfToken(): Promise<void> {
  await ensureCsrfToken(true)
}

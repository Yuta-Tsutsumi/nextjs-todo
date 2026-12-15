'use client'

/* -------------------------------------------------------
このファイルの主な役割：
・ログイン画面と新規ユーザー登録画面を表示する。
・メールアドレスとパスワードの入力状態を管理する。
・ログイン画面と新規登録画面を切り替える。
・入力された認証情報をGoバックエンドに送信する。
・新規登録に成功した場合は、そのままログイン処理を実行する。
・APIへの送信中は、フォームの二重送信を防止する。
・Tailwind CSSを使用して認証画面のデザインを設定する。

Auth()：
  ログイン・新規登録画面を表示するReactコンポーネント。
useState()：
  コンポーネント内の状態を管理するReact Hook。
useMutateAuth()：
  ログイン・新規登録・ログアウトのAPI処理を提供するカスタムフック。
submitAuthHandler()：
  フォーム送信時にログインまたは新規登録を実行する非同期関数。
loginMutation.mutate()：
  ログインAPIへのリクエストを開始するメソッド。
registerMutation.mutateAsync()：
  新規登録APIへのリクエストを開始し、処理結果をPromiseで返すメソッド。
CheckBadgeIcon：
  認証画面のタイトル横に表示するアイコン。
ArrowPathIcon：
  ログイン画面と新規登録画面を切り替えるアイコン。
------------------------------------------------------- */

import { useState, type SubmitEvent } from 'react'
import { CheckBadgeIcon, ArrowPathIcon } from '@heroicons/react/24/solid'
import { useMutateAuth } from '@/hooks/useMutateAuth'

// 「Auth()」は、ログイン画面と新規登録画面を表示するReactコンポーネント。
// 「useState()」を使用して、メールアドレス・パスワード・画面の表示モードを管理する。
// 「email」と「pw」は入力フォームの値を保持し、「setEmail」「setPw」はそれぞれの値を更新する関数。
// 「isLogin」はログイン画面かどうかを表し、trueの場合はログイン画面、falseの場合は新規登録画面を表示する。
export const Auth = () => {
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [isLogin, setIsLogin] = useState(true)

  // 「useMutateAuth()」からログイン処理と新規登録処理を取得する。
  // 「loginMutation」「registerMutation」は、API通信の実行や実行状態を管理するMutationオブジェクト。
  // 「isPending」は、Mutationによる非同期処理が実行中かどうかを表すboolean型のプロパティ。
  // いずれかのAPI通信が実行中の場合は「isSubmitting」がtrueとなり、フォームの二重送信を防ぐ。
  const { loginMutation, registerMutation } = useMutateAuth()
  const isSubmitting = loginMutation.isPending || registerMutation.isPending

  // 「submitAuthHandler()」は、フォームの送信時に実行される非同期関数。
  // 「e: SubmitEvent<HTMLFormElement>」は、HTMLのform要素で発生した送信イベントを表す型。
  // 「e.preventDefault()」でフォーム送信時のブラウザー標準動作を停止する。
  // 「isSubmitting」がtrueの場合は、returnで処理を終了して重複したリクエストを防ぐ。
  const submitAuthHandler = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (isSubmitting) return

    // 入力フォームのメールアドレスとパスワードを、バックエンドに送信するオブジェクトにまとめる。
    // 「credentials」は「email」と「password」の2つのプロパティを持つオブジェクト。
    // 「password: pw」は、pw変数の値をpasswordプロパティに設定する。
    // 「isLogin」がtrueの場合はログインAPIを実行し、新規登録処理には進まず関数を終了する。
    const credentials = { email, password: pw }
    if (isLogin) {
      loginMutation.mutate(credentials)
      return
    }

    // 「isLogin」がfalseの場合は、新規ユーザー登録処理を実行する。
    // 「mutateAsync()」はPromiseを返すため、awaitで新規登録の完了を待機する。
    // 登録が成功した場合は、続けて同じ認証情報を使用してログイン処理を実行する。
    // 登録に失敗した場合はcatchに進み、ログイン処理は実行されない。
    try {
      await registerMutation.mutateAsync(credentials)
      loginMutation.mutate(credentials)
    } catch {
      // 登録エラーは useMutateAuth.onError で表示済みです。
    }
  }

  // 「return」は、Authコンポーネントが画面に表示するJSXを返す。
  // 「main」は認証画面全体を囲むHTML要素。
  // 「className」はTailwind CSSによるデザインを指定する属性。
  // 「flex」「items-center」「justify-center」で、画面内の要素を中央に配置する。
  return (
    <main className="flex min-h-screen flex-col items-center justify-center font-mono text-gray-600">
      {/* 認証画面のタイトルとアイコンを表示する。
          「CheckBadgeIcon」はHeroiconsのアイコンを表示するReactコンポーネント。
          「h1」は画面のメインタイトルを表すHTML要素。
          「text-3xl」「font-extrabold」などで文字の大きさや太さを設定する。 */}
      <div className="flex items-center">
        <CheckBadgeIcon className="mr-2 h-8 w-8 text-blue-500" />
        <h1 className="text-center text-3xl font-extrabold">
          Todo app by Next.js/Go(Echo)
        </h1>
      </div>

      {/* 「isLogin」の値に応じてログイン画面または新規登録画面の見出しを表示する。
          「条件 ? 値1 : 値2」は三項演算子で、条件がtrueの場合は値1、falseの場合は値2を返す。
          ログイン画面では「Login」、新規登録画面では「Create a new account」を表示する。 */}
      <h2 className="my-6">{isLogin ? 'Login' : 'Create a new account'}</h2>

      {/* 「form」はメールアドレスとパスワードを入力するためのフォーム。
          「onSubmit」はフォーム送信時に実行するイベントハンドラーを指定する属性。
          ボタンを押してフォームを送信すると「submitAuthHandler()」が呼び出される。 */}
      <form onSubmit={submitAuthHandler}>
        {/* メールアドレスを入力するためのテキストボックス。
            「type="email"」でメールアドレス形式の入力欄を指定する。
            「value={email}」でuseStateの値を表示し、入力が変わると「setEmail()」で状態を更新する。
            「required」は必須入力、「autoFocus」は画面表示時に入力欄へフォーカスするための属性。 */}
        <div>
          <input
            className="mb-3 border border-gray-300 px-3 py-2 text-sm"
            name="email"
            type="email"
            aria-label="Email address"
            autoComplete="email"
            autoFocus
            required
            placeholder="Email address"
            onChange={(e) => setEmail(e.target.value)}
            value={email}
          />
        </div>

        {/* パスワードを入力するためのテキストボックス。
            「type="password"」で入力された文字を伏せて表示する。
            「value={pw}」でuseStateの値を表示し、入力が変わると「setPw()」で状態を更新する。
            「autoComplete」はログイン時と新規登録時で切り替え、ブラウザーの自動入力を補助する。 */}
        <div>
          <input
            className="mb-3 border border-gray-300 px-3 py-2 text-sm"
            name="password"
            type="password"
            aria-label="Password"
            autoComplete={isLogin ? 'current-password' : 'new-password'}
            required
            placeholder="Password"
            onChange={(e) => setPw(e.target.value)}
            value={pw}
          />
        </div>

        {/* ログインまたは新規登録を実行する送信ボタン。
            「type="submit"」により、クリック時にformのonSubmitイベントが発生する。
            「disabled」はメールアドレス・パスワードが未入力、またはAPI通信中の場合にボタンを無効にする。
            「isLogin」の値に応じて、ボタンの表示文字を「Login」と「Sign Up」で切り替える。 */}
        <div className="my-2 flex justify-center">
          <button
            className="rounded bg-indigo-600 px-4 py-2 text-white disabled:opacity-40"
            disabled={!email || !pw || isSubmitting}
            type="submit"
          >
            {isLogin ? 'Login' : 'Sign Up'}
          </button>
        </div>
      </form>

      {/* ログイン画面と新規登録画面を切り替えるボタン。
          「type="button"」は、フォームの送信を行わない通常のボタンを表す。
          「onClick」は、クリック時に「setIsLogin()」を実行して表示モードを変更する。
          「!previous」は現在のboolean値を反転させ、ログイン画面と新規登録画面を交互に切り替える。 */}
      <button
        type="button"
        aria-label={isLogin ? 'Switch to sign up' : 'Switch to login'}
        onClick={() => setIsLogin((previous) => !previous)}
        className="my-2 cursor-pointer text-blue-500"
      >
        <ArrowPathIcon className="h-6 w-6" />
      </button>
    </main>
  )
}

import { type NextRequest, NextResponse } from "next/server";
import {
  DIFFICULTY_COOKIE_NAME,
  DIFFICULTY_COOKIE_OPTIONS,
  type DifficultyLevelEnum,
} from "./features/bill-difficulty/shared/types";
import { resolveBillDetailRedirect } from "./features/bill-difficulty/shared/utils/bill-detail-path";
import { isDifficultyLevel } from "./features/bill-difficulty/shared/utils/is-difficulty-level";
import {
  createUnauthorizedResponse,
  getBasicAuthConfig,
  validateBasicAuth,
} from "./lib/basic-auth";
import { updateSupabaseSession } from "./lib/supabase/middleware";

/**
 * 開発用プレビュー（/dev 配下）のルートか判定する。
 * 単純な startsWith("/dev") だと /developers 等の通常ページまで
 * 巻き込むため、完全一致か "/dev/" 配下のみを対象にする。
 */
export function isDevRoute(pathname: string): boolean {
  return pathname === "/dev" || pathname.startsWith("/dev/");
}

export async function middleware(request: NextRequest) {
  // /dev routes: 本番では404、開発ではauthスキップ
  if (isDevRoute(request.nextUrl.pathname)) {
    if (process.env.NODE_ENV !== "development") {
      return NextResponse.rewrite(new URL("/not-found", request.url));
    }
    return NextResponse.next();
  }

  // 議案詳細は版（やさしい版・詳しい版）ごとに URL が分かれている。
  // ?difficulty= 付きの古いURLや、詳しい版を選んでいる人をその版の URL へ送る
  const billDetailRedirect = _redirectBillDetail(request);
  if (billDetailRedirect) return billDetailRedirect;

  // Supabaseセッションをリフレッシュ（トークン期限切れ時に自動更新）
  const response = await updateSupabaseSession(request);

  // URLパラメータからdifficulty Cookieをセット
  _applyDifficultyCookie(request, response);

  const authConfig = getBasicAuthConfig();

  // Basic認証の設定がない場合はスキップ
  if (!authConfig) {
    return response;
  }

  // HTML ナビゲーションだけ認証（画像やJSON, css/js, fetch等は通す）
  if (!_isHtmlRequest(request)) return response;

  // Basic認証の検証
  if (validateBasicAuth(request, authConfig)) {
    return response;
  }

  return createUnauthorizedResponse();
}

/**
 * 有効な難易度レベルかチェック
 */
export function isValidDifficultyLevel(
  value: string | null
): value is DifficultyLevelEnum {
  return isDifficultyLevel(value);
}

/**
 * difficulty Cookie の付与対象パスか判定する。
 * オープンデータAPI等も difficulty クエリを受け取るため、APIレスポンスに
 * Set-Cookie が乗ってUIの表示設定を書き換えてしまわないよう除外する
 */
export function shouldApplyDifficultyCookie(pathname: string): boolean {
  return !pathname.startsWith("/api/");
}

/**
 * URLパラメータからdifficultyを取得し、レスポンスのCookieにセット
 */
function _applyDifficultyCookie(
  request: NextRequest,
  response: NextResponse
): void {
  if (!shouldApplyDifficultyCookie(request.nextUrl.pathname)) return;

  const { searchParams } = new URL(request.url);
  const difficulty = searchParams.get("difficulty");

  if (isValidDifficultyLevel(difficulty)) {
    response.cookies.set(
      DIFFICULTY_COOKIE_NAME,
      difficulty,
      DIFFICULTY_COOKIE_OPTIONS
    );
  }
}

function _redirectBillDetail(request: NextRequest): NextResponse | null {
  const redirect = resolveBillDetailRedirect({
    pathname: request.nextUrl.pathname,
    difficultyParam: request.nextUrl.searchParams.get("difficulty"),
    preferredLevel: request.cookies.get(DIFFICULTY_COOKIE_NAME)?.value,
  });
  if (!redirect) return null;

  const url = request.nextUrl.clone();
  url.pathname = redirect.pathname;
  url.searchParams.delete("difficulty");
  const response = NextResponse.redirect(url, redirect.permanent ? 308 : 307);
  // ?difficulty= で版を選んだときは、これまでどおり設定としても保存する
  _applyDifficultyCookie(request, response);
  return response;
}

export function isHtmlAcceptHeader(accept: string): boolean {
  return accept.includes("text/html");
}

function _isHtmlRequest(request: NextRequest) {
  const accept = request.headers.get("accept") || "";
  return isHtmlAcceptHeader(accept);
}

export const config = {
  matcher: [
    /*
     * _next/static, _next/image, favicon.ico, 画像ファイル等の
     * 静的アセットを除外し、ページリクエストのみでミドルウェアを実行する
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};

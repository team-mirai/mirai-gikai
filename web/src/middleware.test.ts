import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { DIFFICULTY_COOKIE_NAME } from "./features/bill-difficulty/shared/types";
import {
  isDevRoute,
  isHtmlAcceptHeader,
  isValidDifficultyLevel,
  middleware,
  shouldApplyDifficultyCookie,
} from "./middleware";

describe("shouldApplyDifficultyCookie", () => {
  it("通常のページパスではtrueを返す", () => {
    expect(shouldApplyDifficultyCookie("/")).toBe(true);
    expect(shouldApplyDifficultyCookie("/bills/abc")).toBe(true);
  });

  it("APIパスではfalseを返す（レスポンスにSet-Cookieを乗せない）", () => {
    expect(shouldApplyDifficultyCookie("/api/open-data/bills")).toBe(false);
    expect(shouldApplyDifficultyCookie("/api/chat")).toBe(false);
  });
});

describe("isValidDifficultyLevel", () => {
  it("should return true for 'normal'", () => {
    expect(isValidDifficultyLevel("normal")).toBe(true);
  });

  it("should return true for 'hard'", () => {
    expect(isValidDifficultyLevel("hard")).toBe(true);
  });

  it("should return false for invalid value", () => {
    expect(isValidDifficultyLevel("easy")).toBe(false);
  });

  it("should return false for empty string", () => {
    expect(isValidDifficultyLevel("")).toBe(false);
  });

  it("should return false for null", () => {
    expect(isValidDifficultyLevel(null)).toBe(false);
  });
});

describe("isHtmlAcceptHeader", () => {
  it("should return true for text/html", () => {
    expect(isHtmlAcceptHeader("text/html")).toBe(true);
  });

  it("should return true for accept header with text/html among others", () => {
    expect(
      isHtmlAcceptHeader(
        "text/html,application/xhtml+xml,application/xml;q=0.9"
      )
    ).toBe(true);
  });

  it("should return false for application/json", () => {
    expect(isHtmlAcceptHeader("application/json")).toBe(false);
  });

  it("should return false for image/png", () => {
    expect(isHtmlAcceptHeader("image/png")).toBe(false);
  });

  it("should return false for empty string", () => {
    expect(isHtmlAcceptHeader("")).toBe(false);
  });
});

describe("isDevRoute", () => {
  it("/dev と /dev/ 配下は開発用ルートと判定する", () => {
    expect(isDevRoute("/dev")).toBe(true);
    expect(isDevRoute("/dev/preview")).toBe(true);
  });

  it("/developers など /dev で始まる通常ページは対象外", () => {
    expect(isDevRoute("/developers")).toBe(false);
    expect(isDevRoute("/developers/open-data-api")).toBe(false);
  });

  it("その他のパスは対象外", () => {
    expect(isDevRoute("/")).toBe(false);
    expect(isDevRoute("/terms")).toBe(false);
  });
});

describe("middleware（議案詳細の版の振り分け）", () => {
  it("?difficulty= 付きの古い URL は、その版の URL へ恒久的に移す", async () => {
    const res = await middleware(
      new NextRequest("http://localhost/bills/b1?difficulty=hard")
    );

    expect(res.status).toBe(308);
    expect(new URL(res.headers.get("location") ?? "").pathname).toBe(
      "/bills/b1/detailed"
    );
    expect(new URL(res.headers.get("location") ?? "").search).toBe("");
    // 版を選んだことは設定としても保存する
    expect(res.headers.get("set-cookie")).toContain(
      `${DIFFICULTY_COOKIE_NAME}=hard`
    );
  });

  it("詳しい版を選んでいる人がやさしい版の URL に来たら、一時的に詳しい版へ送る", async () => {
    const req = new NextRequest("http://localhost/bills/b1");
    req.cookies.set(DIFFICULTY_COOKIE_NAME, "hard");

    const res = await middleware(req);

    expect(res.status).toBe(307);
    expect(new URL(res.headers.get("location") ?? "").pathname).toBe(
      "/bills/b1/detailed"
    );
  });
});

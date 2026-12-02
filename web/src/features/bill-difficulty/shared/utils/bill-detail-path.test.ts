import { describe, expect, it } from "vitest";
import {
  billDetailPathFor,
  parseBillDetailPath,
  resolveBillDetailRedirect,
} from "./bill-detail-path";

describe("parseBillDetailPath", () => {
  it("やさしい版のパスを読む", () => {
    expect(parseBillDetailPath("/bills/abc")).toEqual({
      billId: "abc",
      level: "normal",
    });
  });

  it("詳しい版のパスを読む", () => {
    expect(parseBillDetailPath("/bills/abc/detailed")).toEqual({
      billId: "abc",
      level: "hard",
    });
  });

  it("議案詳細以外のパスは null", () => {
    expect(parseBillDetailPath("/bills")).toBeNull();
    expect(parseBillDetailPath("/bills/abc/topics")).toBeNull();
    expect(parseBillDetailPath("/bills/abc/interview")).toBeNull();
    expect(parseBillDetailPath("/preview/bills/abc")).toBeNull();
  });
});

describe("billDetailPathFor", () => {
  it("版に対応するパスを返す", () => {
    expect(billDetailPathFor("abc", "normal")).toBe("/bills/abc");
    expect(billDetailPathFor("abc", "hard")).toBe("/bills/abc/detailed");
  });
});

describe("resolveBillDetailRedirect", () => {
  const resolve = (
    pathname: string,
    difficultyParam: string | null = null,
    preferredLevel: string | undefined = undefined
  ) => resolveBillDetailRedirect({ pathname, difficultyParam, preferredLevel });

  it("?difficulty=hard は詳しい版へ恒久的に移す", () => {
    expect(resolve("/bills/abc", "hard")).toEqual({
      pathname: "/bills/abc/detailed",
      permanent: true,
    });
  });

  it("?difficulty=normal はやさしい版へ恒久的に移す", () => {
    expect(resolve("/bills/abc/detailed", "normal")).toEqual({
      pathname: "/bills/abc",
      permanent: true,
    });
  });

  // パラメータを外すため、同じ版でも振り分ける
  it("同じ版の ?difficulty= でもパラメータを外すため移す", () => {
    expect(resolve("/bills/abc", "normal")).toEqual({
      pathname: "/bills/abc",
      permanent: true,
    });
  });

  it("不正な ?difficulty= は無視する", () => {
    expect(resolve("/bills/abc", "expert")).toBeNull();
  });

  it("詳しい版を選んでいる人がやさしい版に来たら、詳しい版へ一時的に送る", () => {
    expect(resolve("/bills/abc", null, "hard")).toEqual({
      pathname: "/bills/abc/detailed",
      permanent: false,
    });
  });

  it("設定が無い（検索エンジンなど）ならやさしい版のまま", () => {
    expect(resolve("/bills/abc")).toBeNull();
  });

  it("詳しい版の URL は設定がやさしい版でも振り分けない", () => {
    expect(resolve("/bills/abc/detailed", null, "normal")).toBeNull();
  });

  it("議案詳細以外のパスは振り分けない", () => {
    expect(resolve("/bills", "hard")).toBeNull();
    expect(resolve("/bills/abc/topics", null, "hard")).toBeNull();
  });
});

import { describe, expect, it } from "vitest";
import { normalizeHeadingText } from "./heading-text";

describe("normalizeHeadingText", () => {
  it("前後の空白と、先頭の絵文字や記号を除く", () => {
    expect(normalizeHeadingText("  📝 法律のポイント  ")).toBe("法律のポイント");
    expect(normalizeHeadingText("① 許可が必要です")).toBe("① 許可が必要です");
    expect(normalizeHeadingText("・許可が必要です")).toBe("許可が必要です");
  });

  it("途中や末尾の記号は残す", () => {
    expect(normalizeHeadingText("Q. 調べられるの？")).toBe("Q. 調べられるの？");
  });
});

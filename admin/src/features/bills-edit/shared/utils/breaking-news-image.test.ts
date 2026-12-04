import { describe, expect, it } from "vitest";
import {
  breakingNewsTitleLayout,
  buildBreakingNewsImagePath,
  buildBreakingNewsStepLabels,
  buildBreakingNewsSteps,
  defaultReachedStep,
  isPositiveBreakingNewsResult,
  isReachedStepAllowed,
  parseBreakingNewsImageInput,
  suggestBreakingNewsTitleLines,
  toBreakingNewsStance,
} from "./breaking-news-image";

const VALID_PARAMS = {
  originatingHouse: "HR" as const,
  proposalType: "cabinet" as const,
  result: "可決",
  reachedStep: "1",
  place: "衆議院 本会議",
  title: "飲食料品の消費税を2年間1%にし、\n中低所得の働く人に支援金を配る法案",
  includeStance: false,
  publishedStance: null,
};

const NOW = new Date("2026-11-06T09:00:00+09:00");

describe("buildBreakingNewsStepLabels", () => {
  it("衆議院先議なら 提出→衆議院→参議院→成立", () => {
    expect(buildBreakingNewsStepLabels("HR")).toEqual([
      "提出",
      "衆議院",
      "参議院",
      "成立",
    ]);
  });

  it("参議院先議なら 提出→参議院→衆議院→成立", () => {
    expect(buildBreakingNewsStepLabels("HC")).toEqual([
      "提出",
      "参議院",
      "衆議院",
      "成立",
    ]);
  });
});

describe("defaultReachedStep", () => {
  it("成立は最後の段、それ以外は先議院", () => {
    expect(defaultReachedStep("成立")).toBe(3);
    expect(defaultReachedStep("可決")).toBe(1);
    expect(defaultReachedStep("否決")).toBe(1);
    expect(defaultReachedStep("廃案")).toBe(1);
  });
});

describe("buildBreakingNewsSteps", () => {
  it("可決なら到達した段までを done にする", () => {
    expect(
      buildBreakingNewsSteps({
        originatingHouse: "HR",
        result: "可決",
        reachedStep: 1,
      }).map((step) => step.state)
    ).toEqual(["done", "done", "todo", "todo"]);
  });

  it("否決・廃案なら止まった段を stopped にする", () => {
    expect(
      buildBreakingNewsSteps({
        originatingHouse: "HR",
        result: "廃案",
        reachedStep: 2,
      }).map((step) => step.state)
    ).toEqual(["done", "done", "stopped", "todo"]);
  });
});

describe("isPositiveBreakingNewsResult", () => {
  it("成立・可決は true、否決・廃案は false", () => {
    expect(isPositiveBreakingNewsResult("成立")).toBe(true);
    expect(isPositiveBreakingNewsResult("可決")).toBe(true);
    expect(isPositiveBreakingNewsResult("否決")).toBe(false);
    expect(isPositiveBreakingNewsResult("廃案")).toBe(false);
  });
});

describe("isReachedStepAllowed", () => {
  it("成立は最後の段だけ、それ以外は最後の段より手前だけ", () => {
    expect(isReachedStepAllowed("成立", 3, 4)).toBe(true);
    expect(isReachedStepAllowed("成立", 1, 4)).toBe(false);
    expect(isReachedStepAllowed("可決", 2, 4)).toBe(true);
    expect(isReachedStepAllowed("否決", 3, 4)).toBe(false);
    expect(isReachedStepAllowed("廃案", 0, 4)).toBe(true);
  });
});

describe("suggestBreakingNewsTitleLines", () => {
  it("幅を超える位置より前の読点で折り返す", () => {
    expect(
      suggestBreakingNewsTitleLines(
        "飲食料品の消費税を2年間1%にし、中低所得の働く人に支援金を配る法案"
      )
    ).toBe(
      "飲食料品の消費税を2年間1%にし、\n中低所得の働く人に支援金を配る法案"
    );
  });

  it("2行に収まらなければ3行用の小さい文字の幅で折り返す", () => {
    const title =
      "防災庁設置法案及び災害対策基本法等の一部を改正する法律案、ならびに関連する復興施策の推進に関する法律案";
    const lines = suggestBreakingNewsTitleLines(title).split("\n");
    expect(lines).toHaveLength(3);
    expect(lines.join("")).toBe(title);
    const parsed = parseBreakingNewsImageInput({
      ...VALID_PARAMS,
      title: lines.join("\n"),
    });
    expect(parsed.ok).toBe(true);
  });

  it("小さい文字で2行に収まってしまう長さでも、画像に入る折り返しにする", () => {
    const title = "あ".repeat(35);
    const lines = suggestBreakingNewsTitleLines(title);
    expect(lines.split("\n")).toHaveLength(3);
    expect(lines.replaceAll("\n", "")).toBe(title);
    expect(
      parseBreakingNewsImageInput({ ...VALID_PARAMS, title: lines }).ok
    ).toBe(true);
  });

  it("読点で切ると4行になるときは、読点を使わずに3行へ折り返す", () => {
    const title = `${"あ".repeat(11)}、${"い".repeat(51)}`;
    const lines = suggestBreakingNewsTitleLines(title);
    expect(lines.split("\n")).toHaveLength(3);
    expect(lines.replaceAll("\n", "")).toBe(title);
    expect(
      parseBreakingNewsImageInput({ ...VALID_PARAMS, title: lines }).ok
    ).toBe(true);
  });

  it("短いタイトルはそのまま", () => {
    expect(suggestBreakingNewsTitleLines("  短い法案 ")).toBe("短い法案");
  });

  it("すでに改行があれば手を加えない", () => {
    expect(suggestBreakingNewsTitleLines("一行目\n二行目")).toBe(
      "一行目\n二行目"
    );
  });
});

describe("parseBreakingNewsImageInput", () => {
  it("正しい入力なら描画用の値を返す", () => {
    expect(parseBreakingNewsImageInput(VALID_PARAMS)).toEqual({
      ok: true,
      result: "可決",
      steps: [
        { label: "提出", state: "done" },
        { label: "衆議院", state: "done" },
        { label: "参議院", state: "todo" },
        { label: "成立", state: "todo" },
      ],
      proposalTypeLabel: "閣法",
      place: "衆議院 本会議",
      titleLines: [
        "飲食料品の消費税を2年間1%にし、",
        "中低所得の働く人に支援金を配る法案",
      ],
      stance: null,
    });
  });

  it("議員立法なら種類のラベルを議員立法にする", () => {
    const parsed = parseBreakingNewsImageInput({
      ...VALID_PARAMS,
      proposalType: "member",
    });
    expect(parsed.ok && parsed.proposalTypeLabel).toBe("議員立法");
  });

  it("種類が未設定なら種類のラベルを null にする", () => {
    const parsed = parseBreakingNewsImageInput({
      ...VALID_PARAMS,
      proposalType: null,
    });
    expect(parsed.ok && parsed.proposalTypeLabel).toBeNull();
  });

  it("賛否を入れるなら公開中の賛否を返す", () => {
    const parsed = parseBreakingNewsImageInput({
      ...VALID_PARAMS,
      includeStance: true,
      publishedStance: { label: "反対", tone: "against" },
    });
    expect(parsed.ok && parsed.stance).toEqual({
      label: "反対",
      tone: "against",
    });
  });

  it("賛否を入れない設定なら公開中でも入れない", () => {
    const parsed = parseBreakingNewsImageInput({
      ...VALID_PARAMS,
      publishedStance: { label: "反対", tone: "against" },
    });
    expect(parsed.ok && parsed.stance).toBeNull();
  });

  it("公開中の賛否が無いのに入れようとするとエラー", () => {
    expect(
      parseBreakingNewsImageInput({ ...VALID_PARAMS, includeStance: true })
    ).toEqual({
      ok: false,
      error: "公開中の賛否が無いので、賛否は入れられません",
    });
  });

  it("場所は空でもよい", () => {
    const parsed = parseBreakingNewsImageInput({
      ...VALID_PARAMS,
      place: " ",
    });
    expect(parsed.ok && parsed.place).toBe("");
  });

  it("想定外の結果はエラー", () => {
    expect(
      parseBreakingNewsImageInput({ ...VALID_PARAMS, result: "継続審議" })
    ).toEqual({ ok: false, error: "結果を選んでください" });
  });

  it("進み具合が範囲外ならエラー", () => {
    for (const reachedStep of ["4", "-1", "1.5", null]) {
      expect(
        parseBreakingNewsImageInput({ ...VALID_PARAMS, reachedStep }).ok
      ).toBe(false);
    }
  });

  it("結果と進み具合が合わなければエラー", () => {
    expect(
      parseBreakingNewsImageInput({
        ...VALID_PARAMS,
        result: "成立",
        reachedStep: "1",
      })
    ).toEqual({
      ok: false,
      error: "結果と進み具合の組み合わせが合っていません",
    });
  });

  it("場所が長すぎるとエラー", () => {
    expect(
      parseBreakingNewsImageInput({ ...VALID_PARAMS, place: "あ".repeat(31) })
        .ok
    ).toBe(false);
  });

  it("タイトルは3行まで入り、3行なら1行に入る文字が増える", () => {
    const line = "あ".repeat(21);
    const parsed = parseBreakingNewsImageInput({
      ...VALID_PARAMS,
      title: `${line}\n${line}\n${line}`,
    });
    expect(parsed.ok && parsed.titleLines).toEqual([line, line, line]);
    expect(
      parseBreakingNewsImageInput({
        ...VALID_PARAMS,
        title: `${line}\n${line}`,
      }).ok
    ).toBe(false);
  });

  it("タイトルが空・4行以上・幅超えならエラー", () => {
    expect(parseBreakingNewsImageInput({ ...VALID_PARAMS, title: "" })).toEqual(
      { ok: false, error: "タイトルを入力してください" }
    );
    expect(
      parseBreakingNewsImageInput({ ...VALID_PARAMS, title: "あ\nい\nう\nえ" })
    ).toEqual({ ok: false, error: "タイトルは3行以内にしてください" });
    expect(
      parseBreakingNewsImageInput({
        ...VALID_PARAMS,
        title: `あ\nい\n${"う".repeat(22)}`,
      })
    ).toEqual({
      ok: false,
      error:
        "タイトルの3行目が長すぎて画像に収まりません。改行を入れてください",
    });
    expect(
      parseBreakingNewsImageInput({ ...VALID_PARAMS, title: "あ".repeat(18) })
    ).toEqual({
      ok: false,
      error:
        "タイトルの1行目が長すぎて画像に収まりません。改行を入れてください",
    });
  });
});

describe("breakingNewsTitleLayout", () => {
  it("3行のときは2行までより文字を小さく、行間を詰める", () => {
    const regular = breakingNewsTitleLayout(2);
    const compact = breakingNewsTitleLayout(3);
    expect(breakingNewsTitleLayout(1)).toEqual(regular);
    expect(compact.fontSize).toBeLessThan(regular.fontSize);
    expect(compact.lineHeight).toBeLessThan(regular.lineHeight);
  });

  it("3行にしても2行のときより下にはみ出さない", () => {
    const bottom = (lineCount: number) => {
      const layout = breakingNewsTitleLayout(lineCount);
      return layout.top + layout.lineHeight * lineCount;
    };
    expect(bottom(3)).toBeLessThanOrEqual(bottom(2) + 40);
  });
});

describe("toBreakingNewsStance", () => {
  const published = { is_published: true, publish_at: null };

  it("賛成系・反対系・それ以外で色分けし、ラベルを付ける", () => {
    expect(
      toBreakingNewsStance({ ...published, type: "conditional_for" }, NOW)
    ).toEqual({ label: "条件付き賛成", tone: "for" });
    expect(
      toBreakingNewsStance({ ...published, type: "against" }, NOW)
    ).toEqual({ label: "反対", tone: "against" });
    expect(
      toBreakingNewsStance({ ...published, type: "free_vote" }, NOW)
    ).toEqual({ label: "自由投票", tone: "other" });
  });

  it("賛否が無い・非公開・公開予約中なら null", () => {
    expect(toBreakingNewsStance(null, NOW)).toBeNull();
    expect(
      toBreakingNewsStance(
        { type: "for", is_published: false, publish_at: null },
        NOW
      )
    ).toBeNull();
    expect(
      toBreakingNewsStance(
        {
          type: "for",
          is_published: true,
          publish_at: "2026-11-07T00:00:00+09:00",
        },
        NOW
      )
    ).toBeNull();
  });
});

describe("buildBreakingNewsImagePath", () => {
  it("入力をクエリに載せた画像 API のパスを返す", () => {
    const path = buildBreakingNewsImagePath({
      billId: "bill-1",
      result: "成立",
      reachedStep: 3,
      place: "参議院 本会議",
      title: "一行目\n二行目",
      includeStance: true,
    });
    const url = new URL(path, "http://localhost");
    expect(url.pathname).toBe("/api/bill-breaking-news-image");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      billId: "bill-1",
      result: "成立",
      reachedStep: "3",
      place: "参議院 本会議",
      title: "一行目\n二行目",
      stance: "1",
    });
  });
});

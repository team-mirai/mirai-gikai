import { describe, expect, it } from "vitest";
import {
  countExchanges,
  dietQuestionAnchorId,
  formatMeetingDate,
  formatMeetingLabel,
  listQuestioners,
  splitSummaryLines,
} from "./diet-question-utils";

function exchange(name: string, party: string | null = null) {
  return {
    questioner_name: name,
    questioner_party: party,
    questioner_image_url: null,
  };
}

describe("listQuestioners", () => {
  it("質問した議員を重複なく、チームみらいの議員を先頭に、あとは質問の多い順に並べる", () => {
    const result = listQuestioners([
      exchange("議員A", "自由民主党"),
      exchange("議員B", "立憲民主党"),
      exchange("議員B", "立憲民主党"),
      exchange("議員C", "チームみらい"),
      exchange("議員A", "自由民主党"),
      exchange("議員B", "立憲民主党"),
    ]);

    expect(result.map((q) => q.name)).toEqual(["議員C", "議員B", "議員A"]);
  });

  it("質問の数が同じなら、先に出てきた順に並べる", () => {
    const result = listQuestioners([exchange("議員B"), exchange("議員A")]);

    expect(result.map((q) => q.name)).toEqual(["議員B", "議員A"]);
  });
});

describe("splitSummaryLines", () => {
  it("箇条書きの要約を行ごとに分け、先頭の記号と空行を除く", () => {
    expect(splitSummaryLines("- 1つ目\n- 2つ目\n\n・3つ目")).toEqual([
      "1つ目",
      "2つ目",
      "3つ目",
    ]);
  });

  it("箇条書きでない要約は1行のまま返す", () => {
    expect(splitSummaryLines("ひとつの文です。")).toEqual(["ひとつの文です。"]);
  });
});

describe("dietQuestionAnchorId", () => {
  it("問題の ID からページ内リンクの ID を作る", () => {
    expect(dietQuestionAnchorId("abc")).toBe("diet-question-abc");
  });
});

describe("formatMeetingDate", () => {
  it("会議の日付を「11月6日」の形にする", () => {
    expect(formatMeetingDate("2026-11-06")).toBe("11月6日");
  });
});

describe("formatMeetingLabel", () => {
  it("日付・院・会議名を「11月6日 衆議院内閣委員会」の形にする", () => {
    expect(
      formatMeetingLabel({
        meeting_date: "2026-11-06",
        house: "HR",
        meeting_name: "内閣委員会",
      })
    ).toBe("11月6日 衆議院内閣委員会");
  });
});

describe("countExchanges", () => {
  it("論点ごとのやり取りの件数を足し合わせる", () => {
    expect(
      countExchanges([
        { exchange_questioners: [exchange("a"), exchange("b")] },
        { exchange_questioners: [exchange("c")] },
      ])
    ).toBe(3);
  });

  it("論点がなければ0を返す", () => {
    expect(countExchanges([])).toBe(0);
  });
});

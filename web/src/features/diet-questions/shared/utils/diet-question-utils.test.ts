import { describe, expect, it } from "vitest";
import {
  countExchanges,
  dietQuestionAnchorId,
  formatMeetingDate,
  formatMeetingLabel,
  listQuestioners,
  pickShownExchanges,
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

describe("pickShownExchanges", () => {
  const ids = (xs: { id: string }[]) => xs.map((x) => x.id);

  it("チームみらいの議員のやり取りを先に置き、残りを表示順の先頭から埋める", () => {
    const head = [{ id: "1" }, { id: "2" }, { id: "3" }];
    const mirai = [{ id: "7" }];

    expect(ids(pickShownExchanges(head, mirai))).toEqual(["7", "1", "2"]);
  });

  it("先頭の数件にチームみらいの議員が含まれていても、同じやり取りを二度出さない", () => {
    const head = [{ id: "1" }, { id: "2" }, { id: "3" }];
    const mirai = [{ id: "2" }];

    expect(ids(pickShownExchanges(head, mirai))).toEqual(["2", "1", "3"]);
  });

  it("チームみらいの議員のやり取りが多くても、見せる件数を超えない", () => {
    const head = [{ id: "1" }, { id: "2" }, { id: "3" }];
    const mirai = [{ id: "5" }, { id: "6" }, { id: "7" }];

    expect(ids(pickShownExchanges(head, mirai))).toEqual(["5", "6", "7"]);
  });

  it("チームみらいの議員がいなければ、表示順の先頭のまま", () => {
    const head = [{ id: "1" }, { id: "2" }];

    expect(ids(pickShownExchanges(head, []))).toEqual(["1", "2"]);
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

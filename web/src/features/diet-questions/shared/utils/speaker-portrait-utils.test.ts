import { describe, expect, it } from "vitest";
import {
  listPortraitCredits,
  portraitSource,
  SPEAKER_COLOR_COUNT,
  speakerColorIndex,
} from "./speaker-portrait-utils";

const KANTEI = "https://chosokuho.team-mir.ai/speakers/kantei/105-a.png";
const TEAM = "https://chosokuho.team-mir.ai/speakers/team-mirai/mirai-b.png";

describe("speakerColorIndex", () => {
  it("同じ名前には同じ色を返し、色の数の範囲に収める", () => {
    const names = ["議員A", "議員B", "議員C", "長い名前の議員", ""];
    for (const name of names) {
      const index = speakerColorIndex(name);
      expect(index).toBe(speakerColorIndex(name));
      expect(index).toBeGreaterThanOrEqual(0);
      expect(index).toBeLessThan(SPEAKER_COLOR_COUNT);
    }
  });

  it("名前が違えば別の色に分かれる", () => {
    const indexes = new Set(
      ["議員A", "議員B", "議員C", "議員D", "議員E", "議員F"].map(
        speakerColorIndex
      )
    );
    expect(indexes.size).toBeGreaterThan(1);
  });
});

describe("portraitSource", () => {
  it("国会超速報の写真の URL から、官邸かチームみらいかを判定する", () => {
    expect(portraitSource(KANTEI)).toBe("kantei");
    expect(portraitSource(TEAM)).toBe("team-mirai");
    expect(portraitSource("https://example.org/a.png")).toBeNull();
  });
});

describe("listPortraitCredits", () => {
  it("写真のある発言者を1人1回、出てきた順に返し、写真なしと出どころ不明は除く", () => {
    const result = listPortraitCredits([
      { name: "議員A", imageUrl: null },
      { name: "大臣B", imageUrl: KANTEI },
      { name: "議員C", imageUrl: TEAM },
      { name: "大臣B", imageUrl: KANTEI },
      { name: "議員D", imageUrl: "https://example.org/d.png" },
    ]);

    expect(result).toEqual([
      { name: "大臣B", source: "kantei" },
      { name: "議員C", source: "team-mirai" },
    ]);
  });
});

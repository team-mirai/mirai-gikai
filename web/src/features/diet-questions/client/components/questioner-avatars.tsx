import type { Questioner } from "../../shared/utils/diet-question-utils";
import { SpeakerAvatar } from "./speaker-avatar";

const MAX_AVATARS = 7;

interface QuestionerAvatarsProps {
  questioners: Questioner[];
}

/** 質問した議員のアイコンを重ねて並べ、人数を添える */
export function QuestionerAvatars({ questioners }: QuestionerAvatarsProps) {
  const shown = questioners.slice(0, MAX_AVATARS);
  const rest = questioners.length - shown.length;

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-mirai-text-note">
      <span
        role="img"
        aria-label={shown.map((q) => q.name).join("、")}
        className="flex"
      >
        {shown.map((q) => (
          <SpeakerAvatar
            key={q.name}
            name={q.name}
            imageUrl={q.imageUrl}
            side="question"
            className="-ml-1.5 size-6 ring-2 ring-white first:ml-0"
          />
        ))}
        {rest > 0 && (
          <span className="-ml-1.5 flex size-6 items-center justify-center rounded-full bg-mirai-surface-tag text-[10px] font-bold ring-2 ring-white">
            +{rest}
          </span>
        )}
      </span>
      <span>
        質問した議員 <b className="text-mirai-text">{questioners.length}人</b>
      </span>
    </div>
  );
}

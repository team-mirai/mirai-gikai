import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { speakerColorIndex } from "../../shared/utils/speaker-portrait-utils";

/** 写真のない質問者のアイコンの色。並びは speakerColorIndex の返す値に対応する */
const QUESTIONER_COLORS = [
  "bg-diet-speaker-1",
  "bg-diet-speaker-2",
  "bg-diet-speaker-3",
  "bg-diet-speaker-4",
  "bg-diet-speaker-5",
  "bg-diet-speaker-6",
];

interface SpeakerAvatarProps {
  name: string;
  imageUrl: string | null;
  /** 質問者は議員ごとに色を変え、答弁者は1色にそろえる */
  side: "question" | "answer";
  className?: string;
}

export function SpeakerAvatar({
  name,
  imageUrl,
  side,
  className,
}: SpeakerAvatarProps) {
  return (
    <Avatar
      className={cn("size-9 border border-mirai-border bg-white", className)}
    >
      {imageUrl && (
        <AvatarImage src={imageUrl} alt="" className="object-cover" />
      )}
      <AvatarFallback
        className={cn(
          "text-[10px] font-bold text-white",
          side === "answer"
            ? "bg-primary-accent"
            : QUESTIONER_COLORS[speakerColorIndex(name)]
        )}
      >
        {name.slice(0, 2)}
      </AvatarFallback>
    </Avatar>
  );
}

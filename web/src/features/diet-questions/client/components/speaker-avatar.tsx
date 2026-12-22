import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

interface SpeakerAvatarProps {
  name: string;
  imageUrl: string | null;
  className?: string;
}

export function SpeakerAvatar({
  name,
  imageUrl,
  className,
}: SpeakerAvatarProps) {
  return (
    <Avatar
      className={cn("size-9 border border-mirai-border bg-white", className)}
    >
      {imageUrl && (
        <AvatarImage src={imageUrl} alt="" className="object-cover" />
      )}
      <AvatarFallback className="bg-mirai-surface-tag text-[10px] font-bold text-mirai-text-note">
        {name.slice(0, 2)}
      </AvatarFallback>
    </Avatar>
  );
}

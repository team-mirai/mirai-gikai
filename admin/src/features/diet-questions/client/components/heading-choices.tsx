"use client";

import { TriangleAlert, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

interface HeadingChoicesProps {
  idPrefix: string;
  label: string;
  headings: string[];
  selected: string[];
  missing: string[];
  disabled: boolean;
  onToggle: (heading: string, checked: boolean) => void;
  onRemoveMissing: (text: string) => void;
}

export function HeadingChoices({
  idPrefix,
  label,
  headings,
  selected,
  missing,
  disabled,
  onToggle,
  onRemoveMissing,
}: HeadingChoicesProps) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">{label}</legend>
      {headings.length === 0 ? (
        <p className="text-sm text-gray-500">記事に選べる見出しがありません</p>
      ) : (
        <ul className="space-y-1">
          {headings.map((heading, i) => {
            const id = `${idPrefix}-${i}`;
            return (
              <li key={heading} className="flex items-center gap-2">
                <Checkbox
                  id={id}
                  checked={selected.includes(heading)}
                  onCheckedChange={(checked) =>
                    onToggle(heading, checked === true)
                  }
                  disabled={disabled}
                />
                <Label htmlFor={id} className="font-normal">
                  {heading}
                </Label>
              </li>
            );
          })}
        </ul>
      )}
      {missing.length > 0 && (
        <div className="space-y-1 rounded border border-orange-200 bg-orange-50 p-2">
          <p className="flex items-center gap-1 text-sm text-orange-600">
            <TriangleAlert className="h-4 w-4" />
            記事にない見出しが保存されています。公開サイトではリンクが出ません
          </p>
          <ul className="space-y-1">
            {missing.map((text) => (
              <li key={text} className="flex items-center gap-2 text-sm">
                <span>{text}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onRemoveMissing(text)}
                  disabled={disabled}
                >
                  <X className="h-4 w-4" />
                  外す
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </fieldset>
  );
}

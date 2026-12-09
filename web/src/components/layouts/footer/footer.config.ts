import { EXTERNAL_LINKS } from "@/config/external-links";
import { BILLS_FEED_PATH } from "@/features/bills/shared/utils/bill-rss-feed";
import { routes } from "@/lib/routes";

export type FooterLink = {
  label: string;
  href: string;
  external?: boolean;
};

export type FooterPolicyLink = {
  label: string;
  href: string;
  external?: boolean;
  /**
   * ページではないファイル（RSS フィードなど）へのリンク。
   * next/link だとプリフェッチやクライアント遷移でページとして取りに行くので、通常の <a> で開く
   */
  file?: boolean;
};

export const primaryLinks: FooterLink[] = [
  {
    label: "TOP",
    href: routes.home(),
  },
  {
    label: "みらい議会とは",
    href: EXTERNAL_LINKS.ABOUT_NOTE,
    external: true,
  },
  {
    label: "チームみらいについて",
    href: EXTERNAL_LINKS.TEAM_MIRAI_ABOUT,
    external: true,
  },
  {
    label: "ソースコード",
    href: EXTERNAL_LINKS.GITHUB,
    external: true,
  },
  {
    label: "寄附で応援する",
    href: EXTERNAL_LINKS.DONATION,
    external: true,
  },
];

export const policyLinks: FooterPolicyLink[] = [
  {
    label: "よくあるご質問",
    href: EXTERNAL_LINKS.FAQ,
    external: true,
  },
  {
    label: "利用規約",
    href: routes.terms(),
  },
  {
    label: "プライバシーポリシー",
    href: routes.privacy(),
  },
  {
    label: "開発者向け",
    href: routes.developers(),
  },
  {
    label: "RSS",
    href: BILLS_FEED_PATH,
    file: true,
  },
];

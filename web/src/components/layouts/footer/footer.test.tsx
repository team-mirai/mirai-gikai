// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { BILLS_FEED_PATH } from "@/features/bills/shared/utils/bill-rss-feed";
import { routes } from "@/lib/routes";
import { Footer } from "./footer";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
}));

describe("Footer", () => {
  it("RSS へのリンクをフィードの URL で表示する", () => {
    render(<Footer />);

    const rss = screen.getByRole("link", { name: "RSS" });
    expect(rss).toHaveAttribute("href", BILLS_FEED_PATH);
    expect(rss).not.toHaveAttribute("target");
  });

  it("規約ページなどのリンクも表示する", () => {
    render(<Footer />);

    expect(screen.getByRole("link", { name: "利用規約" })).toHaveAttribute(
      "href",
      routes.terms()
    );
  });
});

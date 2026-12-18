import { DesktopTheme } from "@/components/desktop-theme";
import type { Metadata } from "next";
import "./fonts/fonts.css";
import "./globals.css";
import "./anvil-ui.css";
import { SITE_ORIGIN } from "@/lib/site-config";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: {
    default: "SearchAnvil — Forge Better Search Performance",
    template: "%s · SearchAnvil",
  },
  description:
    "SearchAnvil crawls your website and reveals the hidden structure beneath it — what's broken, what matters most, and what to fix first.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}): React.ReactElement {
  const desktop = process.env.NEXT_PUBLIC_SEARCHANVIL_DESKTOP === "1" ? " searchanvil-desktop" : "";
  return (
    <html
      lang="en"
      className={`dark${desktop}`}
    >
      <body>{desktop && <DesktopTheme />}{children}</body>
    </html>
  );
}

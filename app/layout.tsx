import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Team Brain · Engineering workspace",
  description: "Search your team’s decisions, guides, incidents and code references.",
  icons: { icon: "/favicon.svg" },
};
export default function RootLayout({children}: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>
}

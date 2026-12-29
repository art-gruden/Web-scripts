import type { Metadata } from "next";
import Script from "next/script";
import "./forum.css";

export const metadata: Metadata = {
  title: "Forumsbeitrag B2 Beruf",
  description:
    "Themen, Musterlösungen und Redemittel für den Forumsbeitrag im Deutsch-Test für den Beruf B2",
};

export default function ForumLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Script src="/menu.js" strategy="afterInteractive" />
    </>
  );
}

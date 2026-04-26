import type { Metadata, Viewport } from "next";
import TabNav from "@/components/mobile/TabNav";
import DataInitializer from "@/components/DataInitializer";
import "./globals.css";

export const metadata: Metadata = {
  title: "English Trainer",
  description: "国际物流英语学习App",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#0070f3",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>
        <DataInitializer>
          <div className="app-container">{children}</div>
          <TabNav />
        </DataInitializer>
      </body>
    </html>
  );
}
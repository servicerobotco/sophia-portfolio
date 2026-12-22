import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://phiazen.com"),
  title: "Sophia Coon — Model Portfolio",
  description: "The modeling portfolio of Sophia Coon.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Sophia Coon — Model Portfolio",
    description: "The modeling portfolio of Sophia Coon.",
    url: "/",
    siteName: "Sophia Coon",
    type: "website",
    images: [
      {
        url: "/photos/headshot-01.webp",
        width: 1600,
        height: 2399,
        alt: "Sophia Coon",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Sophia Coon — Model Portfolio",
    description: "The modeling portfolio of Sophia Coon.",
    images: ["/photos/headshot-01.webp"],
  },
  icons: {
    icon: "/favicon.png",
    shortcut: "/favicon.png",
    apple: "/favicon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

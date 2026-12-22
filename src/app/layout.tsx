import type { Metadata } from "next"
import "./globals.css"

export const metadata: Metadata = {
  title: "DevRecall · Work journal",
  description: "Turn commit history and personal notes into traceable work updates.",
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>
}

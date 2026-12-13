import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Panel · Felicitación",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-dvh bg-cream font-sans text-ink">{children}</div>;
}

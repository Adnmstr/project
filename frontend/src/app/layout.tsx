import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Jena Climate RNN — Temperature Forecasting",
  description:
    "PyTorch RNN temperature forecasting on the Jena Climate 2009-2016 dataset. " +
    "Compares a baseline vanilla RNN against an improved GRU architecture.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}

import { ResultsData } from "@/lib/types";
import DashboardClient from "@/components/DashboardClient";
import { promises as fs } from "fs";
import path from "path";

/**
 * Root page — Server component that loads results.json at build time
 * and passes it to the client-side dashboard for interactive rendering.
 *
 * In production on Vercel, this is statically generated at build time,
 * so results.json must be placed in /public before `next build`.
 */
export default async function Home() {
  // Load the PyTorch training results from the public directory
  const filePath = path.join(process.cwd(), "public", "results.json");
  const raw = await fs.readFile(filePath, "utf-8");
  const data: ResultsData = JSON.parse(raw);

  return <DashboardClient data={data} />;
}

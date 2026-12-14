import { loadPublicGreeting } from "@/lib/data";
import { Preparing } from "@/components/greeting/Preparing";
import { Experience } from "@/components/greeting/Experience";

// Siempre datos frescos: lo que se guarde en el panel se ve al momento.
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const result = await loadPublicGreeting();
  if (result.kind !== "ok") return <Preparing />;
  return <Experience greeting={result.greeting} photos={result.photos} musicUrl={result.musicUrl} preview={result.preview} />;
}

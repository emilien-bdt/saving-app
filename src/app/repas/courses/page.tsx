import { redirect } from "next/navigation";

/** Old address: the shopping list now sits under the meals on /repas. */
export default async function Page({ searchParams }: PageProps<"/repas/courses">) {
  const { semaine } = await searchParams;
  redirect(typeof semaine === "string" ? `/repas?semaine=${encodeURIComponent(semaine)}#courses` : "/repas#courses");
}

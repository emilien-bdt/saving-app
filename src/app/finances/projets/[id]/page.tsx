import type { Metadata } from "next";
import { ProjectPage } from "@/modules/finances/components/projects/project-page";

export const metadata: Metadata = { title: "Projet – Save" };

export default function Page({ params }: PageProps<"/finances/projets/[id]">) {
  return <ProjectPage params={params} />;
}

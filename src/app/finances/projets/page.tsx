import type { Metadata } from "next";
import { ProjectsPage } from "@/modules/finances/components/projects/projects-page";

export const metadata: Metadata = { title: "Projets – Save" };

export default function Page() {
  return <ProjectsPage />;
}

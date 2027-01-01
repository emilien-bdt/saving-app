"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/shared/ui/button";
import { ProjectEditor } from "./project-editor";

/** Opens the new project's page once created, ready to be filled. */
export function NewProjectButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" variant="outline" size="sm" className="bg-card" onClick={() => setOpen(true)}>
        <Plus aria-hidden />
        Nouveau projet
      </Button>
      {open ? <ProjectEditor project={null} onClose={() => setOpen(false)} onCreated={(id) => router.push(`/finances/projets/${id}`)} /> : null}
    </>
  );
}

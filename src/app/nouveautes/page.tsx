import type { Metadata } from "next";
import { fridgeViewport } from "@/modules/hub/fridge-shell";
import { WhatsNewPage } from "@/modules/hub/whats-new-page";

export const metadata: Metadata = { title: "Nouveautés – Save" };

export const viewport = fridgeViewport;

export default WhatsNewPage;

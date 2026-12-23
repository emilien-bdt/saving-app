import type { Metadata } from "next";
import { fridgeViewport } from "@/modules/hub/fridge-shell";
import { SettingsPage } from "@/modules/accounts/components/settings-page";

export const metadata: Metadata = { title: "Réglages – Save" };

export const viewport = fridgeViewport;

export default SettingsPage;

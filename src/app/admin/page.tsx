import type { Metadata } from "next";
import { fridgeViewport } from "@/modules/hub/fridge-shell";
import { AdminPage } from "@/modules/accounts/components/admin-page";

export const metadata: Metadata = { title: "Administration – Save" };

export const viewport = fridgeViewport;

export default AdminPage;

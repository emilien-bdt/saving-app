import { redirect } from "next/navigation";

/** Old address (before 20/12/2026): lists are now in the To do sidebar. */
export default function Page() {
  redirect("/todo");
}

import type { Viewport } from "next";
import { TodoShell } from "@/modules/todo/components/todo-shell";

// Status bar and browser chrome follow the Post-it palette (components/postit.css).
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#e7dccb" },
    { media: "(prefers-color-scheme: dark)", color: "#241f19" },
  ],
};

export default function TodoLayout({ children }: LayoutProps<"/todo">) {
  return <TodoShell>{children}</TodoShell>;
}

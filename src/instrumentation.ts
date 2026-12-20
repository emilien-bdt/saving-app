/** Server start (Next.js): background jobs of the Node.js server. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || !process.env["VAPID_PRIVATE_KEY"]) return;
  const { sendDueReminders } = await import("@/modules/todo/reminders");
  const tick = () => {
    sendDueReminders().catch((error: unknown) => console.error("Rappels To do :", error));
  };
  // Every minute, aligned on the minute (a reminder at 09:00 leaves at 09:00).
  setTimeout(
    () => {
      tick();
      setInterval(tick, 60_000);
    },
    60_000 - (Date.now() % 60_000),
  );
}

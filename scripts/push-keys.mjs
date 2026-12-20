#!/usr/bin/env node
// Generates the VAPID keys of the To do reminders (Web Push), writes them into .env (when it exists)
// and prints them for the server .env. Usage: npm run push:keys -- [mailto:you@example.com]
// Changing the keys means every device has to re-enable notifications.
import { createECDH } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const ecdh = createECDH("prime256v1");
ecdh.generateKeys();
const values = {
  VAPID_PUBLIC_KEY: ecdh.getPublicKey().toString("base64url"),
  VAPID_PRIVATE_KEY: ecdh.getPrivateKey().toString("base64url"),
  VAPID_SUBJECT: process.argv[2] || "mailto:admin@localhost",
};
const lines = Object.entries(values).map(([key, value]) => `${key}="${value}"`);

if (existsSync(".env")) {
  let text = readFileSync(".env", "utf8");
  for (const [key, value] of Object.entries(values)) {
    const line = `${key}="${value}"`;
    const pattern = new RegExp(`^${key}=.*$`, "m");
    text = pattern.test(text) ? text.replace(pattern, line) : `${text.replace(/\n?$/, "\n")}${line}\n`;
  }
  writeFileSync(".env", text);
  console.log(".env mis à jour (redémarre le serveur).");
}
console.log("\nPour le .env du serveur :");
console.log(lines.join("\n"));

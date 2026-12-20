/**
 * Web Push without a dependency (node:crypto): message encryption (RFC 8291, aes128gcm)
 * and VAPID authentication (RFC 8292). Server only.
 */
import { createECDH, createHmac, createPrivateKey, createCipheriv, randomBytes, sign } from "node:crypto";

export type PushSubscriptionKeys = { endpoint: string; p256dh: string; auth: string };
export type VapidKeys = { publicKey: string; privateKey: string; subject: string };

const b64 = (data: Buffer) => data.toString("base64url");
const unb64 = (text: string) => Buffer.from(text, "base64url");

function hkdf(salt: Buffer, ikm: Buffer, info: Buffer, length: number): Buffer {
  const prk = createHmac("sha256", salt).update(ikm).digest();
  return createHmac("sha256", prk).update(Buffer.concat([info, Buffer.from([1])])).digest().subarray(0, length);
}

/**
 * Encrypted body of a push message for one subscription. `salt` and `serverKey` (private EC key, 32 bytes)
 * are random unless given (tests).
 */
export function encryptPayload(payload: string, keys: { p256dh: string; auth: string }, options: { salt?: Buffer; serverKey?: Buffer } = {}): Buffer {
  const uaPublic = unb64(keys.p256dh);
  const authSecret = unb64(keys.auth);
  const ecdh = createECDH("prime256v1");
  if (options.serverKey) ecdh.setPrivateKey(options.serverKey);
  else ecdh.generateKeys();
  const asPublic = ecdh.getPublicKey();
  const sharedSecret = ecdh.computeSecret(uaPublic);
  const salt = options.salt ?? randomBytes(16);

  const keyInfo = Buffer.concat([Buffer.from("WebPush: info\0"), uaPublic, asPublic]);
  const ikm = hkdf(authSecret, sharedSecret, keyInfo, 32);
  const cek = hkdf(salt, ikm, Buffer.from("Content-Encoding: aes128gcm\0"), 16);
  const nonce = hkdf(salt, ikm, Buffer.from("Content-Encoding: nonce\0"), 12);

  const cipher = createCipheriv("aes-128-gcm", cek, nonce);
  // Single record: the payload, then the last-record delimiter (0x02).
  const encrypted = Buffer.concat([cipher.update(Buffer.concat([Buffer.from(payload, "utf8"), Buffer.from([2])])), cipher.final(), cipher.getAuthTag()]);

  const recordSize = Buffer.alloc(4);
  recordSize.writeUInt32BE(4096);
  return Buffer.concat([salt, recordSize, Buffer.from([asPublic.length]), asPublic, encrypted]);
}

/** "vapid t=<JWT>, k=<public key>" for the push service of `endpoint`. */
export function vapidAuthorization(endpoint: string, vapid: VapidKeys, nowSeconds = Math.floor(Date.now() / 1000)): string {
  const publicKey = unb64(vapid.publicKey);
  const key = createPrivateKey({
    key: { kty: "EC", crv: "P-256", d: vapid.privateKey, x: b64(publicKey.subarray(1, 33)), y: b64(publicKey.subarray(33, 65)) },
    format: "jwk",
  });
  const header = b64(Buffer.from(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const claims = b64(Buffer.from(JSON.stringify({ aud: new URL(endpoint).origin, exp: nowSeconds + 12 * 3600, sub: vapid.subject })));
  const signature = sign("sha256", Buffer.from(`${header}.${claims}`), { key, dsaEncoding: "ieee-p1363" });
  return `vapid t=${header}.${claims}.${b64(signature)}, k=${vapid.publicKey}`;
}

/** New VAPID key pair (base64url: public = 65-byte point, private = 32-byte scalar). */
export function generateVapidKeys(): { publicKey: string; privateKey: string } {
  const ecdh = createECDH("prime256v1");
  ecdh.generateKeys();
  return { publicKey: b64(ecdh.getPublicKey()), privateKey: b64(ecdh.getPrivateKey()) };
}

export type PushResult = "sent" | "gone" | "failed";

/** Sends one message. "gone" = the subscription no longer exists (to delete). */
export async function sendPush(subscription: PushSubscriptionKeys, payload: object, vapid: VapidKeys, ttlSeconds = 86_400): Promise<PushResult> {
  try {
    const response = await fetch(subscription.endpoint, {
      method: "POST",
      headers: {
        "Content-Encoding": "aes128gcm",
        "Content-Type": "application/octet-stream",
        TTL: String(ttlSeconds),
        Urgency: "high",
        Authorization: vapidAuthorization(subscription.endpoint, vapid),
      },
      body: new Uint8Array(encryptPayload(JSON.stringify(payload), subscription)),
      signal: AbortSignal.timeout(10_000),
    });
    if (response.status === 404 || response.status === 410) return "gone";
    return response.ok ? "sent" : "failed";
  } catch {
    return "failed";
  }
}

/** VAPID keys from the environment, or null (notifications not set up: the feature stays hidden). */
export function vapidFromEnv(): VapidKeys | null {
  const publicKey = process.env["VAPID_PUBLIC_KEY"];
  const privateKey = process.env["VAPID_PRIVATE_KEY"];
  if (!publicKey || !privateKey) return null;
  return { publicKey, privateKey, subject: process.env["VAPID_SUBJECT"] || "mailto:admin@localhost" };
}

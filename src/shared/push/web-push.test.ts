import { createDecipheriv, createECDH, createHmac, createPublicKey, randomBytes, verify } from "node:crypto";
import { describe, expect, it } from "vitest";
import { encryptPayload, generateVapidKeys, vapidAuthorization } from "./web-push";

function hkdf(salt: Buffer, ikm: Buffer, info: Buffer, length: number): Buffer {
  const prk = createHmac("sha256", salt).update(ikm).digest();
  return createHmac("sha256", prk).update(Buffer.concat([info, Buffer.from([1])])).digest().subarray(0, length);
}

/** What the browser does (RFC 8291), written independently to check the server side. */
function decrypt(body: Buffer, uaPrivate: Buffer, uaPublic: Buffer, authSecret: Buffer): string {
  const salt = body.subarray(0, 16);
  expect(body.readUInt32BE(16)).toBe(4096);
  const idLength = body[20] ?? 0;
  const asPublic = body.subarray(21, 21 + idLength);
  const ciphertext = body.subarray(21 + idLength);
  const ecdh = createECDH("prime256v1");
  ecdh.setPrivateKey(uaPrivate);
  const secret = ecdh.computeSecret(asPublic);
  const ikm = hkdf(authSecret, secret, Buffer.concat([Buffer.from("WebPush: info\0"), uaPublic, asPublic]), 32);
  const cek = hkdf(salt, ikm, Buffer.from("Content-Encoding: aes128gcm\0"), 16);
  const nonce = hkdf(salt, ikm, Buffer.from("Content-Encoding: nonce\0"), 12);
  const decipher = createDecipheriv("aes-128-gcm", cek, nonce);
  decipher.setAuthTag(ciphertext.subarray(ciphertext.length - 16));
  const plain = Buffer.concat([decipher.update(ciphertext.subarray(0, ciphertext.length - 16)), decipher.final()]);
  expect(plain[plain.length - 1]).toBe(2);
  return plain.subarray(0, plain.length - 1).toString("utf8");
}

describe("encryptPayload (RFC 8291)", () => {
  it("is readable by the subscription's owner only", () => {
    const ua = createECDH("prime256v1");
    ua.generateKeys();
    const auth = randomBytes(16);
    const body = encryptPayload('{"title":"Appeler le garagiste"}', { p256dh: ua.getPublicKey().toString("base64url"), auth: auth.toString("base64url") });
    expect(decrypt(body, ua.getPrivateKey(), ua.getPublicKey(), auth)).toBe('{"title":"Appeler le garagiste"}');
    expect(() => decrypt(body, ua.getPrivateKey(), ua.getPublicKey(), randomBytes(16))).toThrow();
  });

  it("is deterministic with a given salt and server key", () => {
    const ua = createECDH("prime256v1");
    ua.generateKeys();
    const keys = { p256dh: ua.getPublicKey().toString("base64url"), auth: randomBytes(16).toString("base64url") };
    const options = { salt: randomBytes(16), serverKey: randomBytes(32) };
    expect(encryptPayload("x", keys, options).equals(encryptPayload("x", keys, options))).toBe(true);
  });
});

describe("vapidAuthorization (RFC 8292)", () => {
  it("signs a JWT for the push service's origin", () => {
    const keys = generateVapidKeys();
    const header = vapidAuthorization("https://web.push.apple.com/abc", { ...keys, subject: "mailto:a@b.c" }, 1_000_000);
    const match = /^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=(.+)$/.exec(header);
    expect(match).not.toBeNull();
    const [, head = "", claims = "", signature = "", k = ""] = match ?? [];
    expect(k).toBe(keys.publicKey);
    expect(JSON.parse(Buffer.from(claims, "base64url").toString())).toEqual({ aud: "https://web.push.apple.com", exp: 1_043_200, sub: "mailto:a@b.c" });
    const publicKey = Buffer.from(keys.publicKey, "base64url");
    const key = createPublicKey({
      key: { kty: "EC", crv: "P-256", x: publicKey.subarray(1, 33).toString("base64url"), y: publicKey.subarray(33).toString("base64url") },
      format: "jwk",
    });
    expect(verify("sha256", Buffer.from(`${head}.${claims}`), { key, dsaEncoding: "ieee-p1363" }, Buffer.from(signature, "base64url"))).toBe(true);
  });
});

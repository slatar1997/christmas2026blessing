import { createHash, createHmac } from "node:crypto";
import { isIP } from "node:net";
import { getSupabaseServerConfig } from "./supabase";

const MAX_BODY_BYTES = 4096;
const shorteners = new Set(["bit.ly", "tinyurl.com", "t.co", "cutt.ly", "shorturl.at", "is.gd", "rb.gy"]);
const thaiOffensive = new Set(["เหี้ย", "ควย", "เย็ด", "เยสแม่", "ไอ้เหี้ย", "สัส", "เย็ดแม่", "เย็ดมึง", "ไอ้สัส"]);
const thaiSegmenter = new Intl.Segmenter("th", { granularity: "word" });

export const REPORT_REASONS = ["spam", "abuse", "privacy", "other"] as const;

export function isReportReason(value: unknown): value is (typeof REPORT_REASONS)[number] {
  return REPORT_REASONS.some(reason => reason === value);
}

export async function readWishPayload(request: Request): Promise<Record<string, unknown> | null> {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let body = "";
  let bytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_BODY_BYTES) {
        await reader.cancel();
        return null;
      }
      body += decoder.decode(value, { stream: true });
    }
    const data: unknown = JSON.parse(body + decoder.decode());
    return data && typeof data === "object" && !Array.isArray(data) ? data as Record<string, unknown> : null;
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

function normalize(text: string) {
  return text.normalize("NFKC").toLowerCase()
    .replace(/[\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/gu, "")
    .replace(/[๐-๙]/gu, digit => String(digit.codePointAt(0)! - 0x0e50));
}

function clientNetwork(headers: Headers) {
  const value = process.env.VERCEL === "1" ? headers.get("x-vercel-forwarded-for")?.trim() : undefined;
  if (!value) return "unknown";
  const version = isIP(value);
  if (version === 4) return value;
  if (version !== 6) return "unknown";

  const normalized = new URL("http://[" + value + "]/").hostname.slice(1, -1);
  const mapped = normalized.match(/^::ffff:([a-f0-9]+):([a-f0-9]+)$/u);
  if (mapped) {
    return mapped.slice(1).flatMap(word => {
      const number = Number.parseInt(word, 16);
      return [number >> 8, number & 255];
    }).join(".");
  }
  const [left = "", right = ""] = normalized.split("::");
  const prefix = left.split(":").filter(Boolean);
  const tail = right.split(":").filter(Boolean);
  const groups = [...prefix, ...Array<string>(8 - prefix.length - tail.length).fill("0"), ...tail];
  return groups.slice(0, 4).join(":") + "::/64";
}

export function wishActor(headers: Headers) {
  const secret = getSupabaseServerConfig()?.secretKey;
  if (!secret) return null;
  return createHmac("sha256", secret).update("wish-network-v1:" + clientNetwork(headers)).digest("hex");
}

export function wishFingerprint(message: string) {
  const normalized = normalize(message).replace(/[^\p{L}\p{M}\p{N}\p{S}]/gu, "");
  return createHash("sha256").update(normalized || normalize(message).trim()).digest("hex");
}

function hasSuspiciousLink(text: string) {
  if (/(?:javascript|vbscript|data|file)\s*:/iu.test(text)) return true;
  const links = text.match(/(?:https?:\/\/|www\.)[^\s<>"']+|\b(?:bit\.ly|tinyurl\.com|t\.co|cutt\.ly|shorturl\.at|is\.gd|rb\.gy)\/[^\s<>"']+/giu) ?? [];
  if (links.length > 2) return true;
  return links.some(link => {
    try {
      const url = new URL(/^https?:\/\//iu.test(link) ? link : "https://" + link);
      const hostname = url.hostname.toLowerCase().replace(/^www\./u, "").replace(/\.$/u, "");
      return Boolean(url.username || url.password) || Boolean(isIP(hostname.replace(/^\[|\]$/gu, ""))) ||
        hostname === "localhost" || hostname.endsWith(".local") || shorteners.has(hostname) ||
        /\.(?:exe|msi|apk|scr|bat|cmd|ps1|hta|vbs)(?:[).,]*)$/iu.test(url.pathname) ||
        /(?:รหัสผ่าน|ยืนยันบัญชี|\bverify your account\b|\benter your password\b|\bclaim your prize\b)/iu.test(text);
    } catch {
      return true;
    }
  });
}

export function wishContentIssue(value: string): "markup" | "privacy" | "link" | "abuse" | null {
  const text = normalize(value);
  if (/<\s*\/?\s*[a-z][^>]*>|<\s*[!?]|(?:&lt;|&#0*60;|&#x0*3c;)\s*\/?\s*[a-z]/iu.test(text) ||
      /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(value)) return "markup";
  if (hasSuspiciousLink(text)) return "link";

  const digitGroups = text.match(/(?<!\d)\+?\d(?:[ .()\-]*\d){8,18}(?!\d)/gu) ?? [];
  if (/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/iu.test(text) ||
      digitGroups.some(group => /^(?:0[689]\d{8}|(?:\+66|0066|66)[689]\d{8}|\+[1-9]\d{9,14}|\d{13}|\d{16})$/u.test(group.replace(/[ .()\-]+/gu, ""))) ||
      /(?:เลข(?:บัตรประชาชน|บัญชี|บัตรเครดิต)|\b(?:passport|credit card|bank account|social security)\b)[^\n]{0,18}\d(?:[ -]*\d){5,}/iu.test(text)) return "privacy";

  if (/\b(?:fuck(?:ing|er)?|motherfucker|cunt|bitch|kill yourself|go die)\b/iu.test(text) ||
      /(?:ไอ้เหี้ย|ไอ้สัส|เย็ดแม่|ไปตายซะ|กูจะฆ่ามึง)/u.test(text) ||
      Array.from(thaiSegmenter.segment(text)).some(({ segment }) => thaiOffensive.has(segment))) return "abuse";
  return null;
}

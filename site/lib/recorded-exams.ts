import { createDecipheriv } from "node:crypto";
import { RECORDED_EXAMS } from "@/content/recorded-exams.enc";
import type { Exam } from "./exam";

/** Opens the encrypted exams (12-byte IV, 16-byte tag, then the data). Null when the key is missing or wrong. */
export function decryptExams(payload: string, key: string | undefined): Record<string, Exam> | null {
  if (!key || !/^[0-9a-f]{64}$/i.test(key)) return null;
  try {
    const raw = Buffer.from(payload, "base64");
    const decipher = createDecipheriv("aes-256-gcm", Buffer.from(key, "hex"), raw.subarray(0, 12));
    decipher.setAuthTag(raw.subarray(12, 28));
    return JSON.parse(Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8")) as Record<string, Exam>;
  } catch {
    return null;
  }
}

export const recordedExams = () => decryptExams(RECORDED_EXAMS, process.env.EXAMS_KEY);

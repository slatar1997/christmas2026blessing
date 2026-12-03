"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { MailOpen } from "lucide-react";

const PAPER_CLASS: Record<string, string> = {
  cream: "bg-[#fff3de] text-[#30221b] border-[#dfc9a4]",
  parchment: "bg-[#f6e5c6] text-[#352315] border-[#cfb082]",
  snow: "bg-[#f8faf9] text-[#1c2b26] border-[#c8d6cf]",
};

const ENV_CLASS: Record<string, { bg: string; flap: string }> = {
  cranberry: { bg: "from-[#b43147] to-[#7d1b2c]", flap: "bg-[#c84358]" },
  fir: { bg: "from-[#2c5c43] to-[#173626]", flap: "bg-[#397355]" },
  gold: { bg: "from-[#d4a553] to-[#9b7028]", flap: "bg-[#e5ba6a]" },
};

export function LetterReader({
  paperStyle,
  envelopeStyle,
  senderName,
  recipientName,
  message,
  photoUrl,
}: {
  paperStyle: string;
  envelopeStyle: string;
  senderName: string | null;
  recipientName: string | null;
  message: string;
  photoUrl: string | null;
}) {
  const [opened, setOpened] = useState(false);
  const env = ENV_CLASS[envelopeStyle] ?? ENV_CLASS.cranberry;
  const paper = PAPER_CLASS[paperStyle] ?? PAPER_CLASS.cream;

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col items-center gap-6">
      <div className="relative w-full max-w-xs">
        <div
          className={`relative aspect-[1.6/1] w-full overflow-hidden rounded-xl bg-gradient-to-br ${env.bg} shadow-2xl`}
        >
          <div
            className={`absolute inset-x-0 top-0 h-[62%] origin-top transition-transform duration-300 ${env.flap} ${
              opened ? "scale-y-0 opacity-35" : "scale-y-100 opacity-100"
            }`}
            style={{ clipPath: "polygon(0 0, 100% 0, 50% 100%)" }}
          />
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="rounded-full border border-[#fff3de66] bg-[#10251f66] px-3 py-1 text-xs font-bold text-[#fff3de]">
              ✦ จดหมายจากซานต้า 2027
            </span>
          </div>
        </div>
      </div>

      {!opened ? (
        <button
          type="button"
          onClick={() => setOpened(true)}
          className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[var(--action)] px-6 text-base font-bold text-[var(--action-ink)] shadow-lg hover:bg-[var(--action-hover)]"
        >
          <MailOpen className="h-5 w-5" aria-hidden="true" />
          <span>เปิดซองจดหมาย</span>
        </button>
      ) : (
        <article className={`w-full rounded-2xl border p-6 shadow-2xl ${paper}`}>
          <p className="font-display text-2xl font-bold text-[#9b2639]">
            Dear {recipientName || "คนพิเศษ"},
          </p>
          <p className="mt-3 whitespace-pre-wrap text-base leading-relaxed">
            {message}
          </p>
          {photoUrl && (
            <div className="mt-4 overflow-hidden rounded-xl border border-black/15">
              <Image
                src={photoUrl}
                alt="รูปภาพแนบในจดหมาย"
                width={0}
                height={0}
                unoptimized
                className="h-auto max-h-96 w-full object-contain"
              />
            </div>
          )}
          <p className="mt-5 text-right text-sm font-bold opacity-80">
            ด้วยรักและปรารถนาดี · {senderName || "จากเพื่อนคนหนึ่ง"}
          </p>
        </article>
      )}

      <Link
        href="/letters/new"
        className="inline-flex min-h-11 items-center rounded-xl border border-[var(--border)] bg-[var(--raised)] px-5 text-sm font-semibold text-[var(--text)] hover:border-[var(--action)]"
      >
        เขียนจดหมายซานต้าส่งกลับ
      </Link>
    </div>
  );
}

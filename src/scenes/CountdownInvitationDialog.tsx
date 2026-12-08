"use client";

import { X } from "lucide-react";
import { useId } from "react";
import { ShareButton } from "@/components/ui/ShareButton";
import { ModalDialog } from "@/components/ui/ModalDialog";
import type { WishConnectionState } from "@/lib/client/realtime";

const title = "ชวนเพื่อนเคานต์ดาวน์ด้วยกัน · Countdown Together";

const connectionLabels = {
  connecting: "กำลังเชื่อมต่อ · Connecting",
  connected: "เชื่อมต่อแล้ว · Connected",
  offline: "ออฟไลน์ · Disconnected",
  reconnecting: "กำลังเชื่อมต่อใหม่ · Reconnecting",
  unavailable: "ห้องยังใช้งานไม่ได้ · Realtime unavailable",
};

type RoomStatus = { connectionState: WishConnectionState; count: number };

export function CountdownRoomStatus({ connectionState, count }: RoomStatus) {
  return <p role="status" data-room-state={connectionState} className="mt-1 text-xs text-[var(--action)]">
    {connectionLabels[connectionState]}{connectionState === "connected" && ` · ${count} คนออนไลน์ / online`}
  </p>;
}

export function CountdownInvitationDialog({ invitationUrl, onCreate, onClose, connectionState, count }: RoomStatus & {
  invitationUrl?: string;
  onCreate: () => void;
  onClose: () => void;
}) {
  const titleId = useId();
  return <ModalDialog aria-labelledby={titleId} onDismiss={onClose} dismissOnBackdrop
    className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-4 text-[var(--text)] shadow-2xl backdrop:bg-black/70 sm:p-5">
    <div className="flex items-start justify-between gap-3">
      <h2 id={titleId} className="font-display text-lg font-bold">{title}</h2>
      <button type="button" onClick={onClose} aria-label="ปิด · Close"
        className="festival-button festival-button-secondary size-11 shrink-0 justify-center p-0">
        <X aria-hidden size={18} />
      </button>
    </div>
    <p className="mt-2 text-sm text-[var(--muted)]">
      ส่งลิงก์ให้เพื่อนเพื่อเข้าห้องเดียวกัน · Invite friends to join the same countdown room.
    </p>
    {invitationUrl ? <div className="mt-4 grid gap-2">
      <CountdownRoomStatus connectionState={connectionState} count={count} />
      <ShareButton key={invitationUrl} title={title} url={invitationUrl} showLink />
    </div> : <button type="button" onClick={onCreate} autoFocus
      className="festival-button festival-button-primary mt-4 min-h-11 w-full justify-center px-3 text-sm">
      สร้างลิงก์เชิญ · Generate Link
    </button>}
  </ModalDialog>;
}

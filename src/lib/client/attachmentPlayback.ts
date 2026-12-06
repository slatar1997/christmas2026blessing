export const ATTACHMENT_AUDIO_CHANGE = "festival:attachment-audio-change";

let active: { source: HTMLElement; pause: () => void } | undefined;

export function isAttachmentPlaying() {
  return active !== undefined;
}

export function setAttachmentPlayback(source: HTMLElement, pause?: () => void) {
  if (pause) {
    if (active?.source === source) return;
    const previous = active;
    active = { source, pause };
    previous?.pause();
  } else {
    if (active?.source !== source) return;
    active = undefined;
  }
  window.dispatchEvent(new Event(ATTACHMENT_AUDIO_CHANGE));
}


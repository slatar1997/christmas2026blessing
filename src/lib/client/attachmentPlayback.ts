export const ATTACHMENT_AUDIO_CHANGE = "festival:attachment-audio-change";
const AUDIO_OWNER_KEY = "festival.audio.owner.v1";
let tabId: string | undefined;
let active: { source: HTMLElement; pause: () => void } | undefined;

export function isAttachmentPlaying() {
  return active !== undefined;
}

export function claimAudioTab() {
  try {
    tabId ??= crypto.randomUUID();
    localStorage.setItem(AUDIO_OWNER_KEY, tabId);
  } catch {
    // Audio priority within this tab still works without storage.
  }
}

export function watchAudioTab(onLost: () => void) {
  function ownershipChanged(event: StorageEvent) {
    if (event.key !== AUDIO_OWNER_KEY || !event.newValue || event.newValue === tabId) return;
    try {
      if (localStorage.getItem(AUDIO_OWNER_KEY) !== event.newValue) return;
    } catch { return; }
    onLost();
    stopAttachmentPlayback();
  }
  window.addEventListener("storage", ownershipChanged);
  return () => window.removeEventListener("storage", ownershipChanged);
}

export function stopAttachmentPlayback() {
  const previous = active;
  if (!previous) return;
  active = undefined;
  previous.pause();
  window.dispatchEvent(new Event(ATTACHMENT_AUDIO_CHANGE));
}

export function setAttachmentPlayback(source: HTMLElement, pause?: () => void) {
  if (pause) {
    if (active?.source === source) return;
    claimAudioTab();
    const previous = active;
    active = { source, pause };
    previous?.pause();
  } else {
    if (active?.source !== source) return;
    active = undefined;
  }
  window.dispatchEvent(new Event(ATTACHMENT_AUDIO_CHANGE));
}

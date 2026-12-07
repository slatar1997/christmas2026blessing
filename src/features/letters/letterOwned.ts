export type OwnedLetter = {
  token: string;
  paperStyle: string;
  envelopeStyle: string;
  senderName: string | null;
  recipientName: string | null;
  message: string;
  photoPath: string | null;
  secondPhotoPath: string | null;
  sticker: string | null;
  songUrl: string | null;
  visibility: string;
  customization: unknown;
};

export type OwnedLetterSummary = {
  token: string;
  recipient: string | null;
  visibility: string;
  created: string;
};

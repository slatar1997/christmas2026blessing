export type GiftSummary = {
  share_token: string;
  sky_name: string | null;
  sender_name: string | null;
  open_day: string | null;
  visibility: "link" | "private";
  revision: number;
};

export type GiftOwned = GiftSummary & {
  box_shape: string;
  paper_color: string;
  ribbon_color: string;
  wish_text: string | null;
  song_url: string | null;
  photos: string[];
  letterToken?: string;
  globeToken?: string;
};

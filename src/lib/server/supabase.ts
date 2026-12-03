export interface SupabaseServerConfig {
  url: string;
  secretKey: string;
}

export function getSupabaseServerConfig(): SupabaseServerConfig | null {
  const url = process.env.SUPABASE_URL?.trim();
  const secretKey = process.env.SUPABASE_SECRET_KEY?.trim();
  if (!url || !secretKey) return null;
  return { url, secretKey };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseServerConfig() !== null;
}

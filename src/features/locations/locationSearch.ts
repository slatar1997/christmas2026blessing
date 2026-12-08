import { LOCATIONS, type FestivalLocation } from "@/config/locations";

export const regions = {
  north: ["ภาคเหนือ", "North"],
  northeast: ["ภาคตะวันออกเฉียงเหนือ", "Northeast"],
  central: ["ภาคกลาง", "Central"],
  east: ["ภาคตะวันออก", "East"],
  west: ["ภาคตะวันตก", "West"],
  south: ["ภาคใต้", "South"],
} as const;
export type Region = keyof typeof regions;

// Six geographical regions used by the Royal Society of Thailand's gazetteer.
const provinceGroups: Record<Region, string> = {
  north: "chiang-rai nan phayao chiang-mai mae-hong-son phrae lampang lamphun uttaradit",
  northeast: "bueng-kan nong-khai nakhon-phanom sakon-nakhon udon-thani nong-bua-lam-phu loei loei-phu-ruea mukdahan kalasin khon-kaen amnat-charoen yasothon roi-et maha-sarakham chaiyaphum nakhon-ratchasima buri-ram surin si-sa-ket ubon-ratchathani",
  central: "bangkok bangkok-wat-arun bangkok-centralworld phitsanulok sukhothai phetchabun phichit kamphaeng-phet nakhon-sawan lop-buri chai-nat uthai-thani sing-buri ang-thong saraburi phra-nakhon-si-ayutthaya suphan-buri nakhon-nayok pathum-thani pathum-thani-future-park nonthaburi nakhon-pathom samut-prakan samut-sakhon samut-songkhram",
  east: "sa-kaeo prachin-buri chachoengsao chon-buri rayong chanthaburi trat",
  west: "tak kanchanaburi ratchaburi phetchaburi prachuap-khiri-khan",
  south: "chumphon ranong surat-thani phangnga phuket krabi nakhon-si-thammarat trang phatthalung satun songkhla pattani yala narathiwat",
};
export const provinceRegions = new Map(Object.entries(provinceGroups).flatMap(([region, ids]) => ids.split(" ").map(id => [id, region as Region] as const)));

const countryOverrides: Record<string, readonly [string, string]> = {
  "tower-bridge": ["สหราชอาณาจักร", "United Kingdom"],
  "london-eye": ["สหราชอาณาจักร", "United Kingdom"],
  "italy-venice": ["อิตาลี", "Italy"],
  "germany-nuremberg": ["เยอรมนี", "Germany"],
};

export function locationArea(location: FestivalLocation) {
  if (location.scope === "thai") {
    const region = provinceRegions.get(location.id);
    return region ? regions[region][0] : "ประเทศไทย";
  }
  return countryOverrides[location.id]?.[0] ?? location.nameTh;
}

export function normalizeLocationText(value: string) {
  return value.toLocaleLowerCase("en").normalize("NFC").replace(/[\p{P}\p{Z}\s]/gu, "");
}

const aliases: Record<string, readonly string[]> = {
  bangkok: ["กรุงเทพ", "กทม.", "BKK"],
  japan: ["Tokyo", "โตเกียว"],
  "surat-thani": ["สุราษฎร์"],
};

const searchable = new Map(LOCATIONS.map(location => {
  const region = provinceRegions.get(location.id);
  const area = location.scope === "thai" ? ["ประเทศไทย", "Thailand", ...(region ? regions[region] : [])] : countryOverrides[location.id] ?? [];
  return [location.id, [location.nameTh, location.nameEn, location.landmark, ...area, ...(location.searchAliases ?? []), ...(aliases[location.id] ?? [])].map(normalizeLocationText)];
}));

function nearMatch(word: string, query: string) {
  const difference = word.length - query.length;
  if (Math.abs(difference) > 1) return false;
  let i = 0;
  while (i < Math.min(word.length, query.length) && word[i] === query[i]) i++;
  if (difference === 1) return word.slice(i + 1) === query.slice(i);
  if (difference === -1) return word.slice(i) === query.slice(i + 1);
  return word.slice(i + 1) === query.slice(i + 1) ||
    (word[i] === query[i + 1] && word[i + 1] === query[i] && word.slice(i + 2) === query.slice(i + 2));
}

export function searchRank(locationId: string, query: string) {
  if (!query) return 0;
  const fields = searchable.get(locationId) ?? [];
  if (fields.includes(query)) return 0;
  if (fields.some(field => field.startsWith(query))) return 1;
  if (fields.some(field => field.includes(query))) return 2;
  if (query.length >= 4 && fields.some(field => nearMatch(field, query) || nearMatch(field.slice(0, query.length), query))) return 3;
  return Infinity;
}


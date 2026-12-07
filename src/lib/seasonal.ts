// Frutas da estação (Hemisfério Sul / Brasil)
export type SeasonFruit = { name: string; icon: string };
export type Season = "verao" | "outono" | "inverno" | "primavera";

export function getCurrentSeason(date = new Date()): Season {
  const m = date.getMonth() + 1;
  const d = date.getDate();
  const md = m * 100 + d;
  if (md >= 1221 || md <= 320) return "verao";
  if (md >= 321 && md <= 620) return "outono";
  if (md >= 621 && md <= 922) return "inverno";
  return "primavera";
}

export const SEASON_LABEL: Record<Season, string> = {
  verao: "Verão",
  outono: "Outono",
  inverno: "Inverno",
  primavera: "Primavera",
};

export const SEASON_FRUITS: Record<Season, SeasonFruit[]> = {
  verao: [
    { name: "Manga", icon: "" },
    { name: "Abacaxi", icon: "" },
    { name: "Melancia", icon: "" },
  ],
  outono: [
    { name: "Caqui", icon: "" },
    { name: "Maçã", icon: "" },
    { name: "Uva", icon: "" },
  ],
  inverno: [
    { name: "Laranja", icon: "" },
    { name: "Tangerina", icon: "" },
    { name: "Kiwi", icon: "" },
  ],
  primavera: [
    { name: "Morango", icon: "" },
    { name: "Abacate", icon: "" },
    { name: "Pêssego", icon: "" },
  ],
};

export const PONTOS_G_EMAIL = "pontos_g@gmail.com";
export const LOJA_G_EMAILS = [PONTOS_G_EMAIL];
export const isLojaGEmail = (email?: string | null) => !!email && LOJA_G_EMAILS.includes(email.toLowerCase());

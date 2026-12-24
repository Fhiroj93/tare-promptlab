import { Albert_Sans, Caprasimo, DM_Mono } from "next/font/google";

/** The lettering of the shop: titles, the sign on the counter, weights. */
const shop = Caprasimo({ subsets: ["latin"], weight: "400", variable: "--font-caprasimo", adjustFontFallback: false, fallback: ["Cooper Black", "Georgia", "serif"] });
/** Everything you read. */
const plain = Albert_Sans({ subsets: ["latin"], variable: "--font-albert" });
/** Tokens, numbers in tables and code. */
const mono = DM_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-dm-mono" });

export const fontVariables = `${shop.variable} ${plain.variable} ${mono.variable}`;

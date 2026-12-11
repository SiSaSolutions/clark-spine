import { describe, expect, it } from "vitest";

import {
  REVIEWWAVE_CHAT_ID,
  REVIEWWAVE_CHAT_SRC,
  REVIEWWAVE_CSP,
  REVIEWWAVE_EMBED_IDS,
  REVIEWWAVE_LOADER_SRC,
} from "./reviewwave";

describe("Aloha (ReviewWave) embed configuration", () => {
  it("uses exactly the supplied sources and IDs", () => {
    expect(REVIEWWAVE_LOADER_SRC).toBe("https://cdn.reviewwave.com/js/reviewwave.js");
    expect(REVIEWWAVE_CHAT_SRC).toBe("https://cdn.reviewwave.com/js/chat_embed.js");
    expect(REVIEWWAVE_EMBED_IDS).toEqual({
      scheduler: "114919a20c8f5a8a84d51be2ddd96a7ea3a98",
      intake: "1149186218c737f42429eaf7b9c955d9556d0",
    });
    expect(REVIEWWAVE_CHAT_ID).toBe("4bb48c2176488f");
  });

  it("lists only precise https origins for the CSP", () => {
    const { imgInsecureLocal, ...secure } = REVIEWWAVE_CSP;
    expect(imgInsecureLocal).toEqual(["http://cdn.reviewwave.com"]);
    for (const origins of Object.values(secure)) {
      for (const origin of origins) {
        expect(origin).toMatch(/^https:\/\/[a-z0-9.-]+$/);
        expect(origin).not.toContain("*");
      }
    }
  });
});

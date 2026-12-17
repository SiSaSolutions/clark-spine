import { describe, expect, it } from "vitest";

import nextConfig from "../../../next.config";

/**
 * Next 15 streams page metadata (title, description, canonical, hreflang,
 * robots) into <body> for user agents that do not match `htmlLimitedBots`.
 * Search engines expect canonical/hreflang/robots in <head>, so the config
 * must block on metadata for every agent, crawlers and browsers alike.
 */
describe("metadata placement (next.config htmlLimitedBots)", () => {
  const agents = [
    "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
    "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Googlebot/2.1; +http://www.google.com/bot.html) Chrome/130.0.0.0 Safari/537.36",
    "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)",
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36",
  ];

  it.each(agents)("renders metadata in <head> for %s", (agent) => {
    expect(nextConfig.htmlLimitedBots).toBeInstanceOf(RegExp);
    expect(nextConfig.htmlLimitedBots?.test(agent)).toBe(true);
  });
});

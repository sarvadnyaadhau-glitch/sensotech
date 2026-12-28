import assert from "node:assert/strict";
import test from "node:test";

import { parseAgricultureArticles, classifyNewsContent, filterNewsForIndiaDate, getIndiaDateKey, parseFeed, parseYoutubeUploads, uniqueAndSort } from "./index.ts";

const feed = {
  source: "DD Kisan",
  url: "https://www.youtube.com/feeds/videos.xml?channel_id=UCnDfmcUyhgJp6xC1LmBLfUg",
};

const videoId = "Abcdef12345";
const thumbnailUrl = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

function atomEntry({
  id = videoId,
  title = "Farmers learn smart irrigation techniques",
  link = `https://www.youtube.com/watch?v=${id}`,
  thumbnail = thumbnailUrl,
  published = "2026-12-10T08:00:00+05:30",
  description = "A practical agriculture update for Indian farmers.",
} = {}) {
  return `<entry>
    <id>yt:video:${id}</id>
    <yt:videoId>${id}</yt:videoId>
    <yt:channelId>UCnDfmcUyhgJp6xC1LmBLfUg</yt:channelId>
    <title>${title}</title>
    <link rel="alternate" href="${link}" />
    <published>${published}</published>
    <media:group>
      <media:description><![CDATA[${description}]]></media:description>
      <media:thumbnail url="${thumbnail}" />
    </media:group>
  </entry>`;
}

function atomFeed(...entries) {
  return `<?xml version="1.0" encoding="UTF-8"?>
    <feed xmlns="http://www.w3.org/2005/Atom"
      xmlns:yt="http://www.youtube.com/xml/schemas/2015"
      xmlns:media="http://search.yahoo.com/mrss/">
      ${entries.join("\n")}
    </feed>`;
}

test("parses a valid YouTube Atom entry into a clickable video card", () => {
  const [item] = parseFeed(atomFeed(atomEntry()), feed);

  assert.ok(item);
  assert.equal(item.videoId, videoId);
  assert.equal(item.id, videoId);
  assert.equal(item.title, "Farmers learn smart irrigation techniques");
  assert.equal(item.source, "DD Kisan");
  assert.equal(item.category, "Farmer Recommendations");
  assert.equal(item.url, `https://www.youtube.com/watch?v=${videoId}`);
  assert.equal(item.thumbnailUrl, thumbnailUrl);
  assert.equal(item.summary, "A practical agriculture update for Indian farmers.");
  assert.equal(item.publishedAt, "2026-12-10T02:30:00.000Z");
});

test("rejects entries with invalid video IDs or mismatched watch links", () => {
  const invalidId = atomEntry({ id: "short" });
  const mismatchedLink = atomEntry({
    link: "https://www.youtube.com/watch?v=Zyxwv987654",
  });

  assert.deepEqual(parseFeed(atomFeed(invalidId, mismatchedLink), feed), []);
});



test("keeps distinct videos while deduplicating the same video across feed links", () => {
  const firstVideo = atomEntry({
    id: videoId,
    title: "First agriculture update",
  });
  const duplicateAsShort = atomEntry({
    id: videoId,
    title: "Duplicate version of the first video",
    link: `https://www.youtube.com/shorts/${videoId}`,
  });
  const secondVideoId = "Zyxwv987654";
  const secondVideo = atomEntry({
    id: secondVideoId,
    title: "Second agriculture update",
  });

  const parsed = parseFeed(
    atomFeed(firstVideo, duplicateAsShort, secondVideo),
    feed,
  );
  const deduplicated = uniqueAndSort(parsed);

  assert.equal(parsed.length, 3);
  assert.equal(deduplicated.length, 2);
  assert.deepEqual(
    deduplicated.map((item) => item.videoId).sort(),
    [videoId, secondVideoId].sort(),
  );
});

test("accepts YouTube Shorts links and normalizes them to the video watch URL", () => {
  const shorts = atomEntry({
    link: `https://www.youtube.com/shorts/${videoId}`,
    title: "Short agriculture update",
  });

  const [item] = parseFeed(atomFeed(shorts), feed);

  assert.ok(item);
  assert.equal(item.videoId, videoId);
  assert.equal(item.title, "Short agriculture update");
  assert.equal(item.url, `https://www.youtube.com/watch?v=${videoId}`);
});

test("rejects a YouTube Shorts link when its path ID does not match the feed video ID", () => {
  const mismatchedShorts = atomEntry({
    link: "https://www.youtube.com/shorts/Zyxwv987654",
  });

  assert.deepEqual(parseFeed(atomFeed(mismatchedShorts), feed), []);
});

test("rejects an entry when its watch link is not YouTube", () => {
  const badLink = atomEntry({
    link: `https://example.com/watch?v=${videoId}`,
  });

  assert.deepEqual(parseFeed(atomFeed(badLink), feed), []);
});

test("uses a safe YouTube thumbnail fallback for an untrusted image URL", () => {
  const [item] = parseFeed(
    atomFeed(atomEntry({ thumbnail: "https://attacker.example/tracker.jpg" })),
    feed,
  );

  assert.ok(item);
  assert.equal(
    item.thumbnailUrl,
    `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
  );
});

test("filters PIB-style government videos to agriculture-related topics", () => {
  const governmentFeed = { ...feed, source: "PIB India" };
  const agriculture = atomEntry({
    title: "किसानों के लिए नई सिंचाई योजना",
  });
  const unrelated = atomEntry({
    id: "Zyxwv987654",
    title: "National science and technology award ceremony",
    link: "https://www.youtube.com/watch?v=Zyxwv987654",
    description: "A general public information announcement.",
  });

  const items = parseFeed(atomFeed(agriculture, unrelated), governmentFeed);

  assert.equal(items.length, 1);
  assert.match(items[0].title, /किसानों/);
  assert.equal(items[0].category, "Government Schemes");
});


test("classifies government benefit updates as Government Schemes", () => {
  assert.equal(
    classifyNewsContent(
      "PM-KISAN e-KYC and installment update for farmers",
      "Eligibility and registration details for beneficiaries.",
    ),
    "Government Schemes",
  );
});

test("classifies actionable crop guidance as Farmer Recommendations", () => {
  assert.equal(
    classifyNewsContent(
      "Cotton crop pest control and fertilizer recommendation",
      "Practical irrigation and crop management tips for farmers.",
    ),
    "Farmer Recommendations",
  );
});

test("rejects podcasts and interviews even when they mention agriculture", () => {
  assert.equal(
    classifyNewsContent(
      "Cotton farming podcast with farmer discussion",
      "An interview episode about crop prices and agriculture.",
    ),
    null,
  );
});

test("rejects general news without a clear farmer or agriculture connection", () => {
  assert.equal(
    classifyNewsContent(
      "National science and technology awards announced",
      "A general public information update.",
    ),
    null,
  );
});


test("rejects episode-style farm talk content that is not a direct farmer update", () => {
  assert.equal(
    classifyNewsContent(
      "Farm Talk Episode 12: Cotton farming stories",
      "A conversation with farmers about agriculture.",
    ),
    null,
  );
});


test("uses the India-local calendar date when selecting today's news", () => {
  const justAfterIndiaMidnight = new Date("2026-12-17T19:00:00.000Z");
  assert.equal(getIndiaDateKey(justAfterIndiaMidnight), "2026-12-18");
});

test("keeps only stories published on today's India-local date", () => {
  const items = [
    { id: "a", publishedAt: "2026-12-17T19:00:00.000Z" },
    { id: "b", publishedAt: "2026-12-18T18:29:59.000Z" },
    { id: "c", publishedAt: "2026-12-18T18:30:00.000Z" },
    { id: "d", publishedAt: null },
  ];

  assert.deepEqual(
    filterNewsForIndiaDate(items, "2026-12-18").map((item) => item.id),
    ["a", "b"],
  );
});

test("YouTube API fallback preserves actual publish date, source and clickable video", () => {
  const upload = {
    snippet: { title: "Farmers learn smart irrigation techniques", description: "Agriculture update", videoOwnerChannelId: "UCnDfmcUyhgJp6xC1LmBLfUg" },
    contentDetails: { videoId, videoPublishedAt: "2026-12-25T00:00:00Z" },
    status: { privacyStatus: "public" },
  };
  const [item] = parseYoutubeUploads([upload], feed);
  assert.equal(item.url, `https://www.youtube.com/watch?v=${videoId}`);
  assert.equal(item.source, "DD Kisan");
  assert.equal(item.publishedAt, "2026-12-25T00:00:00.000Z");
  assert.equal(item.category, "Farmer Recommendations");
  assert.deepEqual(filterNewsForIndiaDate([item], "2026-12-24"), []);
  assert.deepEqual(parseYoutubeUploads([
    { ...upload, status: { privacyStatus: "private" } },
    { ...upload, contentDetails: { videoId } },
    { ...upload, snippet: { ...upload.snippet, videoOwnerChannelId: "wrong" } },
    { ...upload, snippet: { ...upload.snippet, title: "Cotton farming podcast" } },
  ], feed), []);
});

test("article fallback keeps distinct recent farming headlines and rejects unsafe links", () => {
  const now = Date.parse("2026-12-28T06:00:00Z");
  const article = (id, host = "news.google.com", age = 1000) =>
    `<item><title>India farmers get irrigation aid - Daily</title><source>Daily</source>
    <link>https://${host}/rss/articles/${id}?oc=5</link>
    <pubDate>${new Date(now - age).toUTCString()}</pubDate></item>`;
  const items = uniqueAndSort(parseAgricultureArticles(
    article("A") + article("B") + article("A") + article("C", "example.org") +
    article("D", undefined, 864000000), now));
  assert.equal(items.length, 2);
  assert.equal(items[0].title, "India farmers get irrigation aid");
  assert.equal(items[0].videoId, "");
});

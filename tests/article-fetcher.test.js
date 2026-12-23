const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const {
  fetchArticle,
  resolveRedirects,
  extractJsonLdArticle,
  validatePublicUrl,
} = require("../src/article-fetcher");

describe("article-fetcher", () => {
  it("extracts title, clean text, source, date, finalUrl, and >600px images via Readability", async () => {
    const longBody =
      "In 2026, Jacob & Co. unveiled a $2.7 million tourbillon watch in Geneva with only 18 pieces worldwide. ".repeat(
        8
      );
    const sampleHtml = `<!DOCTYPE html>
      <html>
      <head>
        <title>Jacob &amp; Co. Unveils $2.7M Watch</title>
        <meta property="og:site_name" content="Hodinkee" />
        <meta property="article:published_time" content="2026-11-20T10:00:00Z" />
        <meta property="og:image" content="https://cdn.example.com/hero.jpg" />
      </head>
      <body>
        <article>
          <h1>Jacob &amp; Co. Unveils $2.7M Watch</h1>
          <p>${longBody}</p>
          <img src="/images/watch-dial.jpg" width="1200" height="1500" />
          <img src="/images/brand-logo.png" width="200" height="50" />
          <img src="/images/pixel.gif" width="1" height="1" />
        </article>
      </body>
      </html>`;

    const mockFetch = async () => ({
      ok: true,
      status: 200,
      url: "https://example.com/article",
      headers: new Map(),
      text: async () => sampleHtml,
    });

    const result = await fetchArticle("https://example.com/article", {
      fetchImpl: mockFetch,
      disableHeadless: true,
    });
    assert.equal(result.title, "Jacob & Co. Unveils $2.7M Watch");
    assert.equal(result.source, "Hodinkee");
    assert.equal(result.finalUrl, "https://example.com/article");
    assert.ok(result.text.length >= 500);
    const urls = result.images.map((i) => i.url);
    assert.ok(urls.includes("https://cdn.example.com/hero.jpg"));
    assert.ok(urls.includes("https://example.com/images/watch-dial.jpg"));
    assert.ok(!urls.some((u) => u.includes("brand-logo")));
  });

  it("follows short link redirects up to 10 hops and detects redirect loops", async () => {
    let calls = 0;
    const mockRedirectFetch = async (url) => {
      calls++;
      if (url === "https://bit.ly/short") {
        return {
          status: 302,
          ok: false,
          headers: { get: (k) => (k.toLowerCase() === "location" ? "https://news.example.com/final" : null) },
        };
      }
      return { status: 200, ok: true, headers: { get: () => null } };
    };

    const resolved = await resolveRedirects("https://bit.ly/short", { fetchImpl: mockRedirectFetch });
    assert.equal(resolved.finalUrl, "https://news.example.com/final");
    assert.equal(resolved.redirectChain.length, 2);

    const loopFetch = async () => ({
      status: 302,
      ok: false,
      headers: { get: () => "https://bit.ly/loop" },
    });
    await assert.rejects(
      () => resolveRedirects("https://bit.ly/loop", { fetchImpl: loopFetch }),
      (err) => err.reason === "redirect loop"
    );
  });

  it("falls back to JSON-LD articleBody when Readability text is too short", async () => {
    const jsonLdBody = "Ferrari unveiled a limited-edition V12 supercar in Maranello. ".repeat(12);
    const htmlWithJsonLd = `<!DOCTYPE html>
      <html>
      <head>
        <meta property="og:title" content="Ferrari V12 Reveal" />
        <script type="application/ld+json">
          {"@type": "NewsArticle", "headline": "Ferrari V12 Reveal", "articleBody": "${jsonLdBody}"}
        </script>
      </head>
      <body><div>Short nav</div></body>
      </html>`;

    const result = extractJsonLdArticle(htmlWithJsonLd);
    assert.equal(result.title, "Ferrari V12 Reveal");
    assert.ok(result.text.length >= 500);
  });

  it("falls back to r.jina.ai reader proxy when direct HTML fetch is 403 blocked", async () => {
    const jinaText = "Title: Luxury Watch Auction\n\n" + "A rare Patek Philippe sold for $11M in Geneva. ".repeat(15);
    const mockFetch = async (url) => {
      if (url.startsWith("https://r.jina.ai/")) {
        return { ok: true, status: 200, text: async () => jinaText, headers: { get: () => null } };
      }
      return { ok: false, status: 403, headers: { get: () => null }, text: async () => "" };
    };

    const result = await fetchArticle("https://blocked.example.com/story", {
      fetchImpl: mockFetch,
      disableHeadless: true,
    });
    assert.ok(result.text.length >= 500);
    assert.equal(result.method, "jina-proxy");
  });

  it("returns structured error with reason when all fallbacks fail", async () => {
    const mockFetch = async () => ({
      ok: false,
      status: 403,
      headers: { get: () => null },
      text: async () => "",
    });

    await assert.rejects(
      () => fetchArticle("https://paywall.example.com/story", { fetchImpl: mockFetch, disableHeadless: true }),
      (err) => err.reason === "403 blocked" && err.message.includes("This site blocks reading")
    );
  });

  it("normalizes bare domain URLs to https and rejects local/invalid URLs", () => {
    assert.equal(validatePublicUrl("robbreport.com/motors/cars/test"), "https://robbreport.com/motors/cars/test");
    assert.throws(() => validatePublicUrl("http://localhost:3000/test"), /local addresses/i);
    assert.throws(() => validatePublicUrl("not a url"), /Invalid URL/i);
  });

  it("extracts distinct article author and per-image photographer credit", async () => {
    const bodyText =
      "Rolex unveiled a new platinum chronograph in Geneva with an upgraded movement and hand-finished dial. ".repeat(
        8
      );
    const html = `<!DOCTYPE html>
      <html>
        <head>
          <title>Rolex Unveils Platinum Chronograph</title>
          <meta property="og:site_name" content="Luxury Daily" />
          <meta name="author" content="By Jane Smith" />
        </head>
        <body>
          <article>
            <h1>Rolex Unveils Platinum Chronograph</h1>
            <figure>
              <img src="https://cdn.example.com/watch-hero.jpg" width="1200" height="800" />
              <figcaption>The new platinum timepiece. Photo: Marco Rossi / Getty Images</figcaption>
            </figure>
            <p>${bodyText}</p>
          </article>
        </body>
      </html>`;
    const mockFetch = async () => ({
      ok: true,
      status: 200,
      url: "https://example.com/rolex",
      headers: { get: () => "text/html" },
      text: async () => html,
    });
    const res = await fetchArticle("https://example.com/rolex", {
      fetchImpl: mockFetch,
      disableHeadless: true,
      downloadImages: false,
    });
    assert.equal(res.source, "Luxury Daily");
    assert.equal(res.author, "Jane Smith");
    assert.equal(res.images[0].credit, "Marco Rossi / Getty Images");
  });
});

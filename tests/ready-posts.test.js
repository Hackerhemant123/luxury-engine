const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const os = require("os");
const http = require("node:http");

const { createApp } = require("../src/server");
const { createReadyPostsService } = require("../src/ready-posts");

function request(server, method, urlPath, body = null) {
  return new Promise((resolve, reject) => {
    const addr = server.address();
    const req = http.request(
      {
        hostname: "127.0.0.1",
        port: addr.port,
        path: urlPath,
        method,
        headers: body ? { "Content-Type": "application/json" } : {},
      },
      (res) => {
        const chunks = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () => {
          const buf = Buffer.concat(chunks);
          const ct = res.headers["content-type"] || "";
          if (ct.includes("application/json")) {
            resolve({ status: res.statusCode, headers: res.headers, body: JSON.parse(buf.toString("utf8")) });
          } else {
            resolve({ status: res.statusCode, headers: res.headers, buffer: buf });
          }
        });
      }
    );
    req.on("error", reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

describe("ready-posts API & storage", () => {
  let tmpRoot;
  let outputsDir;
  let readyDir;
  let metadataPath;
  let server;
  let createdId;

  before(async () => {
    tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "luxury-ready-test-"));
    outputsDir = path.join(tmpRoot, "outputs");
    readyDir = path.join(tmpRoot, "output", "ready");
    metadataPath = path.join(tmpRoot, "data", "ready-posts.json");
    fs.mkdirSync(outputsDir, { recursive: true });

    // Create sample rendered PNGs in outputsDir
    fs.writeFileSync(path.join(outputsDir, "render-1.png"), Buffer.from("PNG_SLIDE_1_DATA"));
    fs.writeFileSync(path.join(outputsDir, "render-2.png"), Buffer.from("PNG_SLIDE_2_DATA"));
    fs.writeFileSync(path.join(outputsDir, "render-3.png"), Buffer.from("PNG_SLIDE_3_DATA"));

    const readyPostsService = createReadyPostsService({ readyDir, outputsDir, metadataPath });
    const app = createApp({ readyPostsService });
    await new Promise((resolve) => {
      server = app.listen(0, "127.0.0.1", resolve);
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    if (tmpRoot && fs.existsSync(tmpRoot)) {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("creates a ready post, copies PNGs to output/ready/<id>/, and serves /ready-files", async () => {
    const res = await request(server, "POST", "/api/ready-posts", {
      title: "Verstappen Targets 2027 Daytona",
      category: "FORMULA 1",
      sourceUrl: "https://autosport.com/f1/example",
      renderedFiles: [
        { index: 0, type: "cover", filename: "render-1.png" },
        { index: 1, type: "photo-text", filename: "render-2.png" },
      ],
      caption: "First caption #TrillionairesMensClub",
      studioState: { slides: [{ type: "cover", headline: "Verstappen Targets 2027 Daytona" }] },
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.created, true);
    assert.ok(res.body.data.id);
    createdId = res.body.data.id;

    assert.equal(res.body.data.status, "ready");
    assert.equal(res.body.data.slides.length, 2);
    assert.equal(res.body.data.slides[0].file, "slide-01.png");
    assert.equal(res.body.data.slides[1].file, "slide-02.png");
    assert.ok(fs.existsSync(path.join(readyDir, createdId, "slide-01.png")));
    assert.ok(fs.existsSync(path.join(readyDir, createdId, "slide-02.png")));

    const fileRes = await request(server, "GET", `/ready-files/${createdId}/slide-01.png`);
    assert.equal(fileRes.status, 200);
    assert.equal(fileRes.buffer.toString("utf8"), "PNG_SLIDE_1_DATA");
  });

  it("updates an existing post by id without creating a duplicate", async () => {
    const res = await request(server, "POST", "/api/ready-posts", {
      id: createdId,
      title: "Verstappen Targets 2027 Daytona (Updated)",
      category: "FORMULA 1",
      renderedFiles: [
        { index: 0, type: "cover", filename: "render-1.png" },
        { index: 1, type: "photo-text", filename: "render-2.png" },
        { index: 2, type: "cta", filename: "render-3.png" },
      ],
      caption: "Updated caption #TrillionairesMensClub",
    });

    assert.equal(res.status, 200);
    assert.equal(res.body.created, false);
    assert.equal(res.body.data.id, createdId);
    assert.equal(res.body.data.slides.length, 3);

    const listRes = await request(server, "GET", "/api/ready-posts");
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.data.length, 1);
    assert.equal(listRes.body.data[0].title, "Verstappen Targets 2027 Daytona (Updated)");
  });

  it("patches caption, title, and status", async () => {
    const res = await request(server, "PATCH", `/api/ready-posts/${createdId}`, {
      caption: "Edited modal caption",
      status: "queued",
    });

    assert.equal(res.status, 200);
    assert.equal(res.body.data.caption, "Edited modal caption");
    assert.equal(res.body.data.status, "queued");

    const bad = await request(server, "PATCH", `/api/ready-posts/${createdId}`, { status: "invalid-status" });
    assert.equal(bad.status, 400);
  });

  it("builds a ZIP download containing all slides and caption.txt", async () => {
    const res = await request(server, "GET", `/api/ready-posts/${createdId}/download`);
    assert.equal(res.status, 200);
    assert.ok((res.headers["content-type"] || "").includes("application/zip"));

    const zipStr = res.buffer.toString("latin1");
    assert.ok(zipStr.includes("slide-01.png"));
    assert.ok(zipStr.includes("slide-02.png"));
    assert.ok(zipStr.includes("slide-03.png"));
    assert.ok(zipStr.includes("caption.txt"));
    assert.ok(zipStr.includes("Edited modal caption"));
  });

  it("deletes post metadata and removes the output/ready/<id> folder", async () => {
    const res = await request(server, "DELETE", `/api/ready-posts/${createdId}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.data.deleted, true);

    assert.equal(fs.existsSync(path.join(readyDir, createdId)), false);

    const listRes = await request(server, "GET", "/api/ready-posts");
    assert.equal(listRes.body.data.length, 0);
  });
});

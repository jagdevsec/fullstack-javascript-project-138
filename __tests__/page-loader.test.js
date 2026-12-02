import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import * as cheerio from "cheerio";
import nock from "nock";
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import pageLoader from "../src/index.js";

const getFixturePath = (filename) => path.join(import.meta.dirname, "..", "__fixtures__", filename);

const readFixture = (filename, encoding = "utf-8") =>
  fs.readFile(getFixturePath(filename), encoding ? { encoding } : undefined);

// Cheerio changes whitespace between tags, so compare the markup without it.
const normalize = (html) => cheerio.load(html).html().replace(/>\s+</g, "><").trim();

const origin = "https://codica.la";
const pageUrl = `${origin}/cursos`;
const htmlFilename = "codica-la-cursos.html";
const filesDirname = "codica-la-cursos_files";

const resources = [
  {
    urlPath: "/assets/professions/nodejs.png",
    fixture: "nodejs.png",
    filename: "codica-la-assets-professions-nodejs.png",
  },
  {
    urlPath: "/assets/application.css",
    fixture: "application.css",
    filename: "codica-la-assets-application.css",
  },
  {
    urlPath: "/packs/js/runtime.js",
    fixture: "runtime.js",
    filename: "codica-la-packs-js-runtime.js",
  },
  { urlPath: "/cursos", fixture: "codica-cursos.html", filename: "codica-la-cursos.html" },
];

let tempDir;
let pageHtml;
let expectedHtml;
let resourceContents;

const mockPage = () => {
  nock(origin).get("/cursos").reply(200, pageHtml);
  resources.forEach(({ urlPath }, index) => {
    nock(origin).get(urlPath).reply(200, resourceContents[index]);
  });
};

beforeAll(async () => {
  nock.disableNetConnect();
  pageHtml = await readFixture("codica-cursos.html");
  expectedHtml = await readFixture(path.join("expected", "codica-cursos.html"));
  resourceContents = await Promise.all(resources.map(({ fixture }) => readFixture(fixture, null)));
});

beforeEach(async () => {
  tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "page-loader-"));
});

afterEach(() => {
  nock.cleanAll();
  vi.restoreAllMocks();
});

describe("pageLoader", () => {
  test("saves the page with links to local resources", async () => {
    mockPage();

    const filepath = await pageLoader(pageUrl, tempDir);

    expect(filepath).toBe(path.join(tempDir, htmlFilename));
    const savedHtml = await fs.readFile(filepath, "utf-8");
    expect(normalize(savedHtml)).toBe(normalize(expectedHtml));
  });

  test.each(resources.map((resource, index) => [resource.filename, index]))(
    "downloads %s into the _files directory",
    async (filename, index) => {
      mockPage();

      await pageLoader(pageUrl, tempDir);

      const saved = await fs.readFile(path.join(tempDir, filesDirname, filename));
      expect(saved.equals(resourceContents[index])).toBe(true);
    },
  );

  test("requests only resources on the same host", async () => {
    mockPage();

    await pageLoader(pageUrl, tempDir);

    expect(nock.isDone()).toBe(true);
  });

  test("uses the current directory when no output is given", async () => {
    mockPage();
    vi.spyOn(process, "cwd").mockReturnValue(tempDir);

    const filepath = await pageLoader(pageUrl);

    expect(filepath).toBe(path.join(tempDir, htmlFilename));
  });

  test.each([
    ["https://codica.la/cursos/", "codica-la-cursos.html"],
    ["http://ru.hexlet.io/courses/js-asynchronous", "ru-hexlet-io-courses-js-asynchronous.html"],
  ])("names the file for %s as %s", async (url, filename) => {
    const { origin: urlOrigin, pathname } = new URL(url);
    nock(urlOrigin).get(pathname).reply(200, "<html><body></body></html>");

    const filepath = await pageLoader(url, tempDir);

    expect(path.basename(filepath)).toBe(filename);
  });

  test("rejects when the server answers with an error", async () => {
    nock(origin).get("/cursos").reply(404);

    await expect(pageLoader(pageUrl, tempDir)).rejects.toThrow();
  });
});

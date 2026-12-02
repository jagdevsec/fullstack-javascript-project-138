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

const pageUrl = "https://codica.la/cursos";
const htmlFilename = "codica-la-cursos.html";
const filesDirname = "codica-la-cursos_files";
const imageFilename = "codica-la-assets-professions-nodejs.png";

let tempDir;
let pageHtml;
let expectedHtml;
let image;

const mockPage = () => {
  nock("https://codica.la")
    .get("/cursos")
    .reply(200, pageHtml)
    .get("/assets/professions/nodejs.png")
    .reply(200, image);
};

beforeAll(async () => {
  nock.disableNetConnect();
  pageHtml = await readFixture("codica-cursos.html");
  expectedHtml = await readFixture(path.join("expected", "codica-cursos.html"));
  image = await readFixture("nodejs.png", null);
});

beforeEach(async () => {
  tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "page-loader-"));
});

afterEach(() => {
  nock.cleanAll();
  vi.restoreAllMocks();
});

describe("pageLoader", () => {
  test("saves the page with local links to its images", async () => {
    mockPage();

    const filepath = await pageLoader(pageUrl, tempDir);

    expect(filepath).toBe(path.join(tempDir, htmlFilename));
    const savedHtml = await fs.readFile(filepath, "utf-8");
    expect(normalize(savedHtml)).toBe(normalize(expectedHtml));
  });

  test("downloads the images into the _files directory", async () => {
    mockPage();

    await pageLoader(pageUrl, tempDir);

    const savedImage = await fs.readFile(path.join(tempDir, filesDirname, imageFilename));
    expect(savedImage.equals(image)).toBe(true);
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
    const { origin, pathname } = new URL(url);
    nock(origin).get(pathname).reply(200, "<html><body></body></html>");

    const filepath = await pageLoader(url, tempDir);

    expect(path.basename(filepath)).toBe(filename);
  });

  test("rejects when the server answers with an error", async () => {
    nock("https://codica.la").get("/cursos").reply(404);

    await expect(pageLoader(pageUrl, tempDir)).rejects.toThrow();
  });
});

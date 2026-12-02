import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import nock from "nock";
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import pageLoader from "../src/index.js";

const getFixturePath = (filename) => path.join(import.meta.dirname, "..", "__fixtures__", filename);

const pageUrl = "https://codica.la/cursos";
const expectedFilename = "codica-la-cursos.html";

let tempDir;
let pageContent;

beforeAll(async () => {
  nock.disableNetConnect();
  pageContent = await fs.readFile(getFixturePath("codica-cursos.html"), "utf-8");
});

beforeEach(async () => {
  tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "page-loader-"));
});

afterEach(() => {
  nock.cleanAll();
  vi.restoreAllMocks();
});

describe("pageLoader", () => {
  test("downloads the page into the output directory", async () => {
    nock("https://codica.la").get("/cursos").reply(200, pageContent);

    const filepath = await pageLoader(pageUrl, tempDir);

    expect(filepath).toBe(path.join(tempDir, expectedFilename));
    await expect(fs.readFile(filepath, "utf-8")).resolves.toBe(pageContent);
  });

  test("uses the current directory when no output is given", async () => {
    nock("https://codica.la").get("/cursos").reply(200, pageContent);
    vi.spyOn(process, "cwd").mockReturnValue(tempDir);

    const filepath = await pageLoader(pageUrl);

    expect(filepath).toBe(path.join(tempDir, expectedFilename));
    await expect(fs.readFile(filepath, "utf-8")).resolves.toBe(pageContent);
  });

  test.each([
    ["https://codica.la/cursos", "codica-la-cursos.html"],
    ["https://codica.la/cursos/", "codica-la-cursos.html"],
    ["http://ru.hexlet.io/courses/js-asynchronous", "ru-hexlet-io-courses-js-asynchronous.html"],
  ])("names the file for %s as %s", async (url, filename) => {
    const { origin, pathname } = new URL(url);
    nock(origin).get(pathname).reply(200, pageContent);

    const filepath = await pageLoader(url, tempDir);

    expect(path.basename(filepath)).toBe(filename);
  });

  test("rejects when the server answers with an error", async () => {
    nock("https://codica.la").get("/cursos").reply(404);

    await expect(pageLoader(pageUrl, tempDir)).rejects.toThrow();
  });
});

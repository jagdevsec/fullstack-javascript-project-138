import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import nock from "nock";
import { afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest";
import pageLoader from "../src/index.js";

const runCli = promisify(execFile);
const cliPath = path.join(import.meta.dirname, "..", "bin", "page-loader.js");

const origin = "https://codica.la";
const pageUrl = `${origin}/cursos`;
const pageWithImage = '<html><body><img src="/assets/logo.png"></body></html>';

let tempDir;

beforeAll(() => {
  nock.disableNetConnect();
});

beforeEach(async () => {
  tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "page-loader-"));
});

afterEach(() => {
  nock.cleanAll();
});

describe("network errors", () => {
  test.each([404, 500])("rejects when the page answers with %i", async (status) => {
    nock(origin).get("/cursos").reply(status);

    await expect(pageLoader(pageUrl, tempDir)).rejects.toThrow(
      `Failed to load page ${pageUrl}: request failed with status code ${status}`,
    );
  });

  test("rejects when the page answers with a status other than 200", async () => {
    nock(origin).get("/cursos").reply(204);

    await expect(pageLoader(pageUrl, tempDir)).rejects.toThrow(
      `Failed to load page ${pageUrl}: request failed with status code 204`,
    );
  });

  test("rejects when the server cannot be reached", async () => {
    nock(origin)
      .get("/cursos")
      .replyWithError(Object.assign(new Error("getaddrinfo ENOTFOUND"), { code: "ENOTFOUND" }));

    await expect(pageLoader(pageUrl, tempDir)).rejects.toThrow(
      `Failed to load page ${pageUrl}: getaddrinfo ENOTFOUND`,
    );
  });

  test("rejects naming the resource that failed", async () => {
    nock(origin).get("/cursos").reply(200, pageWithImage).get("/assets/logo.png").reply(404);

    await expect(pageLoader(pageUrl, tempDir)).rejects.toThrow(
      `Failed to load resource ${origin}/assets/logo.png: request failed with status code 404`,
    );
  });
});

describe("file system errors", () => {
  test("rejects when the output directory does not exist", async () => {
    const missingDir = path.join(tempDir, "missing");

    await expect(pageLoader(pageUrl, missingDir)).rejects.toThrow(
      `Output directory ${missingDir} does not exist`,
    );
  });

  test("rejects when the output path is not a directory", async () => {
    const filepath = path.join(tempDir, "file.txt");
    await fs.writeFile(filepath, "");

    await expect(pageLoader(pageUrl, filepath)).rejects.toThrow(
      `Output path ${filepath} is not a directory`,
    );
  });

  test.skipIf(process.platform === "win32" || process.getuid?.() === 0)(
    "rejects when there is no permission to write",
    async () => {
      nock(origin).get("/cursos").reply(200, "<html></html>");
      await fs.chmod(tempDir, 0o555);

      await expect(pageLoader(pageUrl, tempDir)).rejects.toThrow(`Permission denied: ${tempDir}`);
    },
  );
});

describe("cli", () => {
  test("prints the error to stderr and exits with code 1", async () => {
    const missingDir = path.join(tempDir, "missing");

    const result = await runCli("node", [cliPath, "--output", missingDir, pageUrl]).catch(
      (error) => error,
    );

    expect(result.code).toBe(1);
    expect(result.stdout).toBe("");
    expect(result.stderr).toContain(`Output directory ${missingDir} does not exist`);
  });
});

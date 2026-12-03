import fs from "node:fs/promises";
import path from "node:path";
import axios from "axios";
import * as cheerio from "cheerio";
import debug from "debug";
import axiosDebugLog from "axios-debug-log";
import Listr from "listr";

const log = debug("page-loader");

// axios-debug-log hooks the CommonJS build of axios, so attach it to the instance used here.
axiosDebugLog.addLogger(axios);

const describeRequestError = (error) =>
  error.response ? `request failed with status code ${error.response.status}` : error.message;

const fileErrorMessages = {
  ENOENT: (target) => `Output directory ${target} does not exist`,
  ENOTDIR: (target) => `Output path ${target} is not a directory`,
  EACCES: (target) => `Permission denied: ${target}`,
  EPERM: (target) => `Permission denied: ${target}`,
};

const toFileError = (error, target) => {
  const buildMessage = fileErrorMessages[error.code];
  const message = buildMessage
    ? buildMessage(target)
    : `File system error on ${target}: ${error.message}`;

  return new Error(message, { cause: error });
};

const requestConfig = (responseType) => ({
  responseType,
  validateStatus: (status) => status === 200,
});

const fetchData = (url, responseType, kind) =>
  axios.get(url, requestConfig(responseType)).catch((error) => {
    throw new Error(`Failed to load ${kind} ${url}: ${describeRequestError(error)}`, {
      cause: error,
    });
  });

const checkOutputDir = (outputDir) =>
  fs
    .stat(outputDir)
    .catch((error) => {
      throw toFileError(error, outputDir);
    })
    .then((stats) => {
      if (!stats.isDirectory()) {
        throw new Error(fileErrorMessages.ENOTDIR(outputDir));
      }
    });

const writeFile = (filepath, data, target) =>
  fs.writeFile(filepath, data).catch((error) => {
    throw toFileError(error, target);
  });

const slugify = (text) => text.replace(/[^a-zA-Z0-9]/g, "-");

const buildPageName = (url) => slugify(`${url.host}${url.pathname}`.replace(/\/+$/, ""));

const buildResourceName = (url) => {
  const extension = path.extname(url.pathname);
  const pathWithoutExtension = url.pathname.slice(0, url.pathname.length - extension.length);

  return `${slugify(`${url.host}${pathWithoutExtension}`)}${extension || ".html"}`;
};

const resourceAttributes = {
  img: "src",
  link: "href",
  script: "src",
};

const localizeResources = (html, pageUrl, filesDirname) => {
  const $ = cheerio.load(html);
  const { host } = new URL(pageUrl);

  const resources = Object.entries(resourceAttributes).flatMap(([tag, attribute]) =>
    $(`${tag}[${attribute}]`)
      .toArray()
      .map((element) => ({ element, url: new URL($(element).attr(attribute), pageUrl) }))
      .filter(({ url }) => url.host === host)
      .map(({ element, url }) => {
        const filename = buildResourceName(url);
        $(element).attr(attribute, `${filesDirname}/${filename}`);

        return { url: url.toString(), filename };
      }),
  );

  log("found %d local resources", resources.length);

  return { html: $.html(), resources };
};

const downloadResource = ({ url, filename }, filesDir) => {
  const filepath = path.join(filesDir, filename);
  log("downloading resource %s", url);

  return fetchData(url, "arraybuffer", "resource")
    .then(({ data }) => writeFile(filepath, data, filesDir))
    .then(() => log("resource saved to %s", filepath));
};

const pageLoader = (pageUrl, outputDir = process.cwd()) => {
  const pageName = buildPageName(new URL(pageUrl));
  const htmlPath = path.resolve(outputDir, `${pageName}.html`);
  const filesDirname = `${pageName}_files`;
  const filesDir = path.resolve(outputDir, filesDirname);

  log("loading page %s into %s", pageUrl, outputDir);

  return checkOutputDir(outputDir)
    .then(() => fetchData(pageUrl, "text", "page"))
    .then(({ data }) => localizeResources(data, pageUrl, filesDirname))
    .then((page) =>
      Promise.all([
        page,
        page.resources.length > 0 &&
          fs.mkdir(filesDir, { recursive: true }).catch((error) => {
            throw toFileError(error, outputDir);
          }),
      ]),
    )
    .then(([page]) => {
      const tasks = page.resources.map((resource) => ({
        title: resource.url,
        task: () => downloadResource(resource, filesDir),
      }));

      return new Listr(tasks, { concurrent: true }).run().then(() => page);
    })
    .then((page) => writeFile(htmlPath, page.html, outputDir))
    .then(() => {
      log("page saved to %s", htmlPath);

      return htmlPath;
    });
};

export default pageLoader;

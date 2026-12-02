import fs from "node:fs/promises";
import path from "node:path";
import axios from "axios";
import * as cheerio from "cheerio";
import debug from "debug";
import axiosDebugLog from "axios-debug-log";

const log = debug("page-loader");

// axios-debug-log hooks the CommonJS build of axios, so attach it to the instance used here.
axiosDebugLog.addLogger(axios);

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

  return axios
    .get(url, { responseType: "arraybuffer" })
    .then(({ data }) => fs.writeFile(filepath, data))
    .then(() => log("resource saved to %s", filepath));
};

const pageLoader = (pageUrl, outputDir = process.cwd()) => {
  const pageName = buildPageName(new URL(pageUrl));
  const htmlPath = path.resolve(outputDir, `${pageName}.html`);
  const filesDirname = `${pageName}_files`;
  const filesDir = path.resolve(outputDir, filesDirname);

  log("loading page %s into %s", pageUrl, outputDir);

  return axios
    .get(pageUrl, { responseType: "text" })
    .then(({ data }) => localizeResources(data, pageUrl, filesDirname))
    .then((page) =>
      Promise.all([page, page.resources.length > 0 && fs.mkdir(filesDir, { recursive: true })]),
    )
    .then(([page]) =>
      Promise.all([
        page,
        ...page.resources.map((resource) => downloadResource(resource, filesDir)),
      ]),
    )
    .then(([page]) => fs.writeFile(htmlPath, page.html))
    .then(() => {
      log("page saved to %s", htmlPath);

      return htmlPath;
    });
};

export default pageLoader;

import fs from "node:fs/promises";
import path from "node:path";
import axios from "axios";
import * as cheerio from "cheerio";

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

  return { html: $.html(), resources };
};

const downloadResource = ({ url, filename }, filesDir) =>
  axios
    .get(url, { responseType: "arraybuffer" })
    .then(({ data }) => fs.writeFile(path.join(filesDir, filename), data));

const pageLoader = (pageUrl, outputDir = process.cwd()) => {
  const pageName = buildPageName(new URL(pageUrl));
  const htmlPath = path.resolve(outputDir, `${pageName}.html`);
  const filesDirname = `${pageName}_files`;
  const filesDir = path.resolve(outputDir, filesDirname);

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
    .then(() => htmlPath);
};

export default pageLoader;

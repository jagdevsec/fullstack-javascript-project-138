import fs from "node:fs/promises";
import path from "node:path";
import axios from "axios";

const buildFilename = (pageUrl) => {
  const { host, pathname } = new URL(pageUrl);
  const address = `${host}${pathname}`.replace(/\/+$/, "");

  return `${address.replace(/[^a-zA-Z0-9]/g, "-")}.html`;
};

const pageLoader = (pageUrl, outputDir = process.cwd()) => {
  const filepath = path.resolve(outputDir, buildFilename(pageUrl));

  return axios
    .get(pageUrl, { responseType: "text" })
    .then(({ data }) => fs.writeFile(filepath, data))
    .then(() => filepath);
};

export default pageLoader;

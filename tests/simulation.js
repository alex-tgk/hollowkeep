"use strict";

const { readFileSync } = require("node:fs");
const { join } = require("node:path");

// Exercise exactly the modules and load order used by the browser.
global.window = {};
const html = readFileSync(join(__dirname, "../index.html"), "utf8");
for (const [, file] of html.matchAll(/src="(scripts\/simulation\/[^"?]+)(?:\?[^"]*)?"/g)) {
  require(join(__dirname, "..", file));
}
module.exports = { ...window.FortSimulation, ...window.FortCore };

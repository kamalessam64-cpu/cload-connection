// Fresh database and uploads for every end-to-end run.
const { rmSync } = require("node:fs");
rmSync("data/e2e", { recursive: true, force: true });

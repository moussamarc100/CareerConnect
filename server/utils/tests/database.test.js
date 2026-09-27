const fs = require("fs");
const path = require("path");
const assert = require("assert");
const { readData, writeData } = require("../database");

const TEST_FILE = path.join(__dirname, "..", "..", "data", "test.json");
 
// readData creates an empty file if it doesn't exist
assert.deepStrictEqual(readData("test"), []);
 
// writeData saves data that readData can read back
const sample = [{ id: 1, name: "Alice" }];
writeData("test", sample);
assert.deepStrictEqual(readData("test"), sample);
 
fs.unlinkSync(TEST_FILE);
console.log("All tests passed");
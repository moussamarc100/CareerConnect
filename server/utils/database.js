const fs = require("fs");
const path = require("path");

const DATA_DIR = path.join(__dirname, "..", "data");

//return the path of a given data file
function getFilePath(name) {
  return path.join(DATA_DIR, `${name}.json`);
}

//reads a given json file and returns its content as an array
function readData(name) {
  const filePath = getFilePath(name);

    if (!fs.existsSync(filePath)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(filePath, "[]");
  }
  const text = fs.readFileSync(filePath, "utf-8");
    try {
    return JSON.parse(text);
  } catch (error) {
    // The file is corrupted: keep a backup copy so no data is lost
    const backupPath = filePath.replace(".json", `.corrupted-${Date.now()}.json`);
    fs.renameSync(filePath, backupPath);
    console.error(`Corrupted file ${name}.json moved to ${backupPath}`);

    // Start again with an empty list so the app keeps working
    fs.writeFileSync(filePath, "[]");
    return [];
  }
}

//converts an array into the json file
function writeData(name, data) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(getFilePath(name), JSON.stringify(data, null, 2));
}

module.exports = { readData, writeData };
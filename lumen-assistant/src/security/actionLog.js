const { writeLog } = require("../utils/logger");

function logAction(entry) {
  writeLog("actions.log", entry);
}

module.exports = { logAction };

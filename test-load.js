// Loads the browser scripts into one Node context.
const fs = require('fs'), vm = require('vm'), path = require('path');
module.exports = (files, names) => {
  const src = files.map(f => fs.readFileSync(path.join(__dirname, '.', f), 'utf8').replace("'use strict';", '')).join('\n');
  return vm.runInNewContext(src + `\n;({${names.join(',')}})`, {console, Math});
};

// Release builds on an 8 GB MacBook can take longer than Expo's 5-second limit
// to scan for native modules, which fails the build. This raises the limit to
// 2 minutes. Runs after every `npm install` (see "postinstall" in package.json).
const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'node_modules', 'expo-modules-autolinking', 'build', 'platforms', 'apple', 'moduleScanner.js');
try {
  const src = fs.readFileSync(file, 'utf8');
  if (src.includes('timeout: 5000')) {
    fs.writeFileSync(file, src.replace('timeout: 5000', 'timeout: 120000'));
    console.log('patch-autolinking: raised module scan timeout to 120 s');
  }
} catch {
  // Package layout changed or not installed; nothing to patch.
}

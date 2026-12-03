const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// QUAN TRỌNG: đây là app React Native (Expo), còn /backend là server Node.js riêng biệt
// chạy độc lập (node server.js), KHÔNG liên quan gì tới bundle của app.
// Nếu không loại trừ, Metro sẽ quét cả backend/node_modules (có cả binary native của
// sqlite3), backend/uploads, backend/*.sqlite... làm bundler chậm hoặc phát sinh lỗi
// watcher không rõ nguyên nhân sau khi nâng cấp Expo/Metro.
//
// resolver.blockList nhận thẳng RegExp hoặc mảng RegExp, không cần import
// "metro-config/src/defaults/exclusionList" (đường dẫn nội bộ này đã bị Metro mới
// (đi kèm Expo SDK 57) khóa lại trong "exports" của package.json, gây lỗi
// ERR_PACKAGE_PATH_NOT_EXPORTED). Dùng [\\/\\\\] để khớp cả dấu / (Mac/Linux)
// lẫn \ (Windows).
const existingBlockList = config.resolver.blockList
  ? [].concat(config.resolver.blockList)
  : [];

config.resolver.blockList = [
  ...existingBlockList,
  /[\\/]backend[\\/].*/,
  /[\\/]admin[\\/].*/,
];

module.exports = config;

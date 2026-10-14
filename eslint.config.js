const { defineConfig } = require('eslint/config');
const expo = require('eslint-config-expo/flat');
module.exports = defineConfig([expo, { ignores: ['.tools/**','tmp/**','dist/**','scaffold/**','src/components/map/leafletBundle.ts'] }]);

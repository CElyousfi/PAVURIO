const { withInfoPlist } = require('expo/config-plugins');

/**
 * expo-dev-client adds local-network keys to Info.plist for the dev launcher. A store binary doesn't
 * contain the launcher, so the keys would declare a permission the app never uses (App Review risk).
 * Applied only to store builds: see app.config.ts.
 */
module.exports = function withStoreInfoPlist(config) {
  return withInfoPlist(config, (c) => {
    delete c.modResults.NSLocalNetworkUsageDescription;
    delete c.modResults.NSBonjourServices;
    return c;
  });
};

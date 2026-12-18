// Expo config plugin: signs Android release builds with the upload key from GitHub secrets
// (KEYSTORE_FILE, KEYSTORE_PASSWORD, KEY_ALIAS, KEY_PASSWORD environment variables).
// Without them, release builds fall back to the debug key (fine for testing, not for Google Play).
const { withAppBuildGradle } = require('expo/config-plugins');

const RELEASE = `
        release {
            if (System.getenv("KEYSTORE_FILE")) {
                storeFile file(System.getenv("KEYSTORE_FILE"))
                storePassword System.getenv("KEYSTORE_PASSWORD")
                keyAlias System.getenv("KEY_ALIAS") ?: "upload"
                keyPassword System.getenv("KEY_PASSWORD") ?: System.getenv("KEYSTORE_PASSWORD")
            }
        }`;

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, cfg => {
    let g = cfg.modResults.contents;
    if (!g.includes('System.getenv("KEYSTORE_FILE")')) {
      // add a release signing config right after the debug one
      g = g.replace(/(signingConfigs\s*\{\s*debug\s*\{[^}]*\})/, `$1${RELEASE}`);
      // use it for release builds when the key is present
      g = g.replace(/(release\s*\{[^{}]*?)signingConfig signingConfigs\.debug/,
        '$1signingConfig System.getenv("KEYSTORE_FILE") ? signingConfigs.release : signingConfigs.debug');
    }
    // build number from GitHub (VERSION_CODE = run number) so every upload to Google Play is newer
    g = g.replace(/versionCode\s+(\d+)/, 'versionCode((System.getenv("VERSION_CODE") ?: "$1").toInteger())');
    cfg.modResults.contents = g;
    return cfg;
  });
};

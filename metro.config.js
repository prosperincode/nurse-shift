const { getDefaultConfig } = require('expo/metro-config');
const { withUniwindConfig } = require('uniwind/metro');

const config = getDefaultConfig(__dirname);

// your metro modifications

const uniwindConfig = withUniwindConfig(config, {
  // relative path to your global.css file (from previous step)
  cssEntryFile: './src/global.css',
  // (optional) path where we gonna auto-generate typings
  // defaults to project's root
  dtsFile: './src/uniwind-types.d.ts'
});

// Workaround: uniwind@1.12.0 redirects react-native-web's InputAccessoryView to a web
// component it doesn't ship, which breaks web bundling. Keep RNW's own stub for that one module.
const uniwindResolve = uniwindConfig.resolver.resolveRequest;
uniwindConfig.resolver.resolveRequest = (context, moduleName, platform) => {
  if (platform === 'web' && moduleName === './exports/InputAccessoryView') {
    return context.resolveRequest(context, moduleName, platform);
  }
  return uniwindResolve(context, moduleName, platform);
};

module.exports = uniwindConfig;

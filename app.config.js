/**
 * Dynamic Expo config that preserves all static metadata in `app.json`
 * (for GitKarya & Expo tooling) while injecting EAS File Environment Variable
 * `GOOGLE_SERVICES_JSON` during EAS Cloud Builds.
 */
module.exports = ({ config }) => ({
  ...config,
  android: {
    ...config.android,
    googleServicesFile:
      process.env.GOOGLE_SERVICES_JSON ??
      config.android?.googleServicesFile ??
      './google-services.json',
  },
});

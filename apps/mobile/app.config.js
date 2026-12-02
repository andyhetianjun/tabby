const base = require("./app.json");

// EXPO_BASE_URL is only needed when the web build is served from a sub-folder (for example
// "/tabby"). The demo lives at the top of tabby.andyhe.ca, so it is left unset there.
module.exports = () => ({
  ...base.expo,
  experiments: {
    ...base.expo.experiments,
    ...(process.env.EXPO_BASE_URL ? { baseUrl: process.env.EXPO_BASE_URL } : {}),
  },
});

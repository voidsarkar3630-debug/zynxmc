export const firebaseCompatibility = Object.freeze({
  enabled: false,
  reason: "ZYNX MC uses Netlify-native Identity, Database, Functions, and Blobs so credentials never ship to browsers.",
  authProvider: "Netlify Identity",
  dataProvider: "Netlify Database",
  storageProvider: "Netlify Blobs",
});

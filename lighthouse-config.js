export function lighthouseOptions(port) {
  return {
    port,
    logLevel: "silent",
    onlyCategories: ["performance"],
    output: ["html", "json"],           // JSON required for treemap
    disableStorageReset: true,
    saveAssets: true                    // fixes blank treemap
  };
}
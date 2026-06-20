module.exports = {
  id: "mobile-parts-inventory-ui",
  viewports: [
    {
      label: "app-shell",
      width: 430,
      height: 932,
    },
  ],
  scenarioDefaults: {
    selectors: ["[data-testid='app-shell']"],
    readySelector: "[data-testid='app-shell']",
    onReadyScript: "onReady.cjs",
    delay: 250,
    misMatchThreshold: 0.1,
    requireSameDimensions: true,
  },
  scenarios: [
    {
      label: "home-overview",
      url: "http://127.0.0.1:4173/",
    },
    {
      label: "manage-products",
      url: "http://127.0.0.1:4173/manage",
    },
    {
      label: "manage-categories",
      url: "http://127.0.0.1:4173/manage/categories",
    },
  ],
  paths: {
    bitmaps_reference: "work/backstop_data/bitmaps_reference",
    bitmaps_test: "work/backstop_data/bitmaps_test",
    engine_scripts: "work/backstop_data/engine_scripts",
    html_report: "work/backstop_data/html_report",
    ci_report: "work/backstop_data/ci_report",
  },
  report: ["CI"],
  engine: "playwright",
  engineOptions: {
    browser: "chromium",
    args: ["--no-sandbox"],
  },
  asyncCaptureLimit: 3,
  asyncCompareLimit: 10,
  debug: false,
  debugWindow: false,
  scenarioLogsInReports: true,
};

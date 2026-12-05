import { createSettingsPage } from "./app.mjs";

if (typeof globalThis.magpie === "object") {
  createSettingsPage(document, globalThis.magpie).catch(() => {
    document.getElementById("app").textContent = "配置页面加载失败，请在 Magpie 中重新打开此页。";
  });
} else {
  document.getElementById("app").textContent = "请在 Magpie 的插件页面中打开自动压缩设置。";
}

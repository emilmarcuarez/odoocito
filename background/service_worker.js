if (typeof BlockedInstancesManager === "undefined" && typeof importScripts === "function") {
  importScripts("../scripts/blocked_instances_manager.js");
}

const browserNamespace = typeof browser !== "undefined" ? browser : chrome;

async function updateActionBadgeForTab(targetTab) {
  if (!targetTab || !targetTab.id) {
    return;
  }
  const blockStatus = await BlockedInstancesManager.isCurrentUrlBlockedAsync(targetTab.url || "");
  try {
    if (blockStatus.isBlocked) {
      await browserNamespace.action.setBadgeText({ tabId: targetTab.id, text: "OFF" });
      await browserNamespace.action.setBadgeBackgroundColor({ tabId: targetTab.id, color: "#991b1b" });
      await browserNamespace.action.setTitle({ tabId: targetTab.id, title: "Odoocito (Instancia bloqueada)" });
      return;
    }
    await browserNamespace.action.setBadgeText({ tabId: targetTab.id, text: "" });
    await browserNamespace.action.setTitle({ tabId: targetTab.id, title: "Odoocito" });
  } catch (badgeUpdateError) {
  }
}

async function refreshBadgesAcrossAllTabs() {
  try {
    const openTabsList = await browserNamespace.tabs.query({});
    for (const openTab of openTabsList) {
      await updateActionBadgeForTab(openTab);
    }
  } catch (tabsQueryError) {
  }
}

browserNamespace.action.onClicked.addListener(async (activeBrowserTab) => {
  if (!activeBrowserTab || !activeBrowserTab.id) {
    return;
  }
  const blockStatus = await BlockedInstancesManager.isCurrentUrlBlockedAsync(activeBrowserTab.url || "");
  if (blockStatus.isBlocked) {
    await updateActionBadgeForTab(activeBrowserTab);
    return;
  }
  try {
    await browserNamespace.tabs.sendMessage(activeBrowserTab.id, {
      commandAction: "toggle_odoo_super_inspector"
    });
  } catch (communicationError) {
    await browserNamespace.scripting.executeScript({
      target: { tabId: activeBrowserTab.id },
      files: [
        "scripts/blocked_instances_manager.js",
        "scripts/educational_guides.js",
        "scripts/views_engine.js",
        "scripts/menus_engine.js",
        "ui/inspector_ui_renderer.js",
        "scripts/element_highlighter.js",
        "scripts/extension_orchestrator.js"
      ]
    });
    await browserNamespace.scripting.insertCSS({
      target: { tabId: activeBrowserTab.id },
      files: ["ui/dark_theme.css"]
    });
  }
});

browserNamespace.commands.onCommand.addListener(async (registeredCommandName) => {
  if (registeredCommandName !== "toggle_inspector") {
    return;
  }
  const matchedActiveTabs = await browserNamespace.tabs.query({
    active: true,
    currentWindow: true
  });
  const currentActiveTab = matchedActiveTabs[0];
  if (!currentActiveTab || !currentActiveTab.id) {
    return;
  }
  const blockStatus = await BlockedInstancesManager.isCurrentUrlBlockedAsync(currentActiveTab.url || "");
  if (blockStatus.isBlocked) {
    await updateActionBadgeForTab(currentActiveTab);
    return;
  }
  try {
    await browserNamespace.tabs.sendMessage(currentActiveTab.id, {
      commandAction: "toggle_odoo_super_inspector"
    });
  } catch (commandDispatchError) {
  }
});

browserNamespace.tabs.onUpdated.addListener((updatedTabId, changeInfo, updatedTab) => {
  if (changeInfo.url || changeInfo.status === "loading" || changeInfo.status === "complete") {
    updateActionBadgeForTab(updatedTab);
  }
});

browserNamespace.tabs.onActivated.addListener(async (activeTabInfo) => {
  if (!activeTabInfo?.tabId) {
    return;
  }
  try {
    const activatedTab = await browserNamespace.tabs.get(activeTabInfo.tabId);
    await updateActionBadgeForTab(activatedTab);
  } catch (tabLookupError) {
  }
});

browserNamespace.storage.onChanged.addListener((storageChanges, storageAreaName) => {
  if (storageAreaName !== "local" || !storageChanges[BlockedInstancesManager.STORAGE_KEY]) {
    return;
  }
  refreshBadgesAcrossAllTabs();
});

browserNamespace.runtime.onInstalled.addListener(() => {
  refreshBadgesAcrossAllTabs();
});

browserNamespace.runtime.onStartup.addListener(() => {
  refreshBadgesAcrossAllTabs();
});


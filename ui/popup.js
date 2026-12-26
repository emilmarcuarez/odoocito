(() => {
  const browserApi = typeof browser !== "undefined" ? browser : chrome;

  let currentMatchedRule = null;
  let currentActiveTabHostRule = null;
  let currentActiveTabUrl = "";

  async function getActiveBrowserTab() {
    const matchedTabs = await browserApi.tabs.query({
      active: true,
      currentWindow: true
    });
    return matchedTabs && matchedTabs.length > 0 ? matchedTabs[0] : null;
  }

  function showFeedbackMessage(feedbackElement, messageText, isErrorState) {
    if (!feedbackElement) {
      return;
    }
    feedbackElement.classList.remove("is-error", "is-success");
    if (!messageText) {
      feedbackElement.textContent = "";
      return;
    }
    feedbackElement.textContent = messageText;
    feedbackElement.classList.add(isErrorState ? "is-error" : "is-success");
  }

  function updateControlsForBlockState(matchedRule, activeTabHostRule) {
    const blockedBanner = document.getElementById("popup-blocked-banner");
    const blockedRuleBadge = document.getElementById("popup-blocked-rule-badge");
    const openInspectorButton = document.getElementById("popup-open-inspector-button");
    const openInspectorLabel = document.getElementById("popup-open-inspector-label");
    const debugModeButtons = document.querySelectorAll(".popup-debug-btn");
    const blockCurrentButton = document.getElementById("popup-block-current-btn");

    const isTabBlocked = Boolean(matchedRule);

    if (blockedBanner) {
      blockedBanner.classList.toggle("is-visible", isTabBlocked);
    }
    if (blockedRuleBadge) {
      blockedRuleBadge.textContent = matchedRule ? matchedRule.displayLabel : "";
    }
    if (openInspectorButton) {
      openInspectorButton.disabled = isTabBlocked;
    }
    if (openInspectorLabel) {
      openInspectorLabel.textContent = isTabBlocked ? "Bloqueado en esta instancia" : "Abrir Odoocito";
    }
    debugModeButtons.forEach((debugButton) => {
      debugButton.disabled = isTabBlocked;
    });
    if (blockCurrentButton) {
      const canBlockCurrentTab = Boolean(activeTabHostRule && !isTabBlocked);
      blockCurrentButton.classList.toggle("is-visible", canBlockCurrentTab);
      blockCurrentButton.textContent = canBlockCurrentTab ? `+ Bloquear sitio actual (${activeTabHostRule})` : "";
    }
  }

  function buildBlockedListItemElement(ruleEntry, isMatchingActiveTab, onRemoveRuleCallback) {
    const itemRow = document.createElement("div");
    itemRow.className = "popup-blocked-item";

    const infoContainer = document.createElement("div");
    infoContainer.className = "popup-blocked-item-info";

    const labelElement = document.createElement("span");
    labelElement.className = "popup-blocked-item-label";
    labelElement.textContent = ruleEntry.displayLabel;
    labelElement.title = ruleEntry.displayLabel;
    infoContainer.appendChild(labelElement);

    if (isMatchingActiveTab) {
      const activeMatchPill = document.createElement("span");
      activeMatchPill.className = "popup-active-match-pill";
      activeMatchPill.textContent = "Activa";
      infoContainer.appendChild(activeMatchPill);
    }

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "popup-remove-rule-btn";
    removeButton.textContent = "\u00d7";
    removeButton.title = `Quitar ${ruleEntry.displayLabel}`;
    removeButton.addEventListener("click", () => {
      onRemoveRuleCallback(ruleEntry);
    });

    itemRow.appendChild(infoContainer);
    itemRow.appendChild(removeButton);
    return itemRow;
  }

  function renderBlockedInstancesList(blockedEntriesList, activeTabUrl, onRemoveRuleCallback) {
    const countBadge = document.getElementById("popup-blocked-count-badge");
    const listContainer = document.getElementById("popup-blocked-list");

    const matchedRule = BlockedInstancesManager.findMatchingRule(activeTabUrl, blockedEntriesList);
    currentMatchedRule = matchedRule;
    currentActiveTabHostRule = BlockedInstancesManager.extractHostRuleFromUrl(activeTabUrl);

    if (countBadge) {
      countBadge.textContent = String(blockedEntriesList.length);
    }

    updateControlsForBlockState(matchedRule, currentActiveTabHostRule);

    if (!listContainer) {
      return;
    }

    listContainer.innerHTML = "";
    if (blockedEntriesList.length === 0) {
      const emptyMessageElement = document.createElement("div");
      emptyMessageElement.className = "popup-empty-list";
      emptyMessageElement.textContent = "No hay instancias bloqueadas.";
      listContainer.appendChild(emptyMessageElement);
      return;
    }

    blockedEntriesList.forEach((ruleEntry) => {
      const isMatchingActiveTab = Boolean(matchedRule && matchedRule.key === ruleEntry.key);
      const listItemElement = buildBlockedListItemElement(ruleEntry, isMatchingActiveTab, onRemoveRuleCallback);
      listContainer.appendChild(listItemElement);
    });
  }

  async function refreshBlockedInstancesUi(activeTab, feedbackElement) {
    currentActiveTabUrl = activeTab?.url || "";
    const blockedEntriesList = await BlockedInstancesManager.getBlockedInstances();
    renderBlockedInstancesList(blockedEntriesList, currentActiveTabUrl, async (ruleToRemove) => {
      await BlockedInstancesManager.removeBlockedInstance(ruleToRemove.key);
      showFeedbackMessage(feedbackElement, `Se desbloqueo ${ruleToRemove.displayLabel}.`, false);
      await refreshBlockedInstancesUi(activeTab, feedbackElement);
    });
  }

  async function initializePopupControls() {
    const openInspectorButton = document.getElementById("popup-open-inspector-button");
    const floatingToggleCheckbox = document.getElementById("popup-floating-toggle-checkbox");
    const debugModeButtons = document.querySelectorAll(".popup-debug-btn");
    const addBlockedForm = document.getElementById("popup-add-blocked-form");
    const blockedUrlInput = document.getElementById("popup-blocked-url-input");
    const blockCurrentButton = document.getElementById("popup-block-current-btn");
    const unblockCurrentButton = document.getElementById("popup-unblock-current-btn");
    const feedbackElement = document.getElementById("popup-blocked-feedback");

    const activeTab = await getActiveBrowserTab();

    try {
      const storedPreference = await browserApi.storage.local.get("odoo_inspector_show_floating_button");
      floatingToggleCheckbox.checked = !(storedPreference && storedPreference.odoo_inspector_show_floating_button === false);
    } catch (storageReadError) {
      floatingToggleCheckbox.checked = true;
    }

    await refreshBlockedInstancesUi(activeTab, feedbackElement);

    if (openInspectorButton) {
      openInspectorButton.addEventListener("click", async () => {
        if (currentMatchedRule) {
          return;
        }
        if (activeTab && activeTab.id) {
          try {
            await browserApi.tabs.sendMessage(activeTab.id, {
              commandAction: "toggle_odoo_super_inspector"
            });
          } catch (messageDispatchError) {
          }
        }
        window.close();
      });
    }

    if (floatingToggleCheckbox) {
      floatingToggleCheckbox.addEventListener("change", async () => {
        const shouldShowFloatingButton = floatingToggleCheckbox.checked;
        await browserApi.storage.local.set({
          odoo_inspector_show_floating_button: shouldShowFloatingButton
        });

        if (activeTab && activeTab.id && !currentMatchedRule) {
          try {
            await browserApi.tabs.sendMessage(activeTab.id, {
              commandAction: "set_floating_button_visibility",
              isVisible: shouldShowFloatingButton
            });
          } catch (messageDispatchError) {
          }
        }
      });
    }

    debugModeButtons.forEach((debugButton) => {
      debugButton.addEventListener("click", async () => {
        if (currentMatchedRule) {
          return;
        }
        const targetDebugLevel = debugButton.getAttribute("data-debug-level");
        if (activeTab && activeTab.url && activeTab.id) {
          const currentUrlObject = new URL(activeTab.url);
          if (targetDebugLevel === "disabled") {
            currentUrlObject.searchParams.delete("debug");
          } else {
            currentUrlObject.searchParams.set("debug", targetDebugLevel);
          }
          await browserApi.tabs.update(activeTab.id, {
            url: currentUrlObject.toString()
          });
          window.close();
        }
      });
    });

    if (addBlockedForm && blockedUrlInput) {
      addBlockedForm.addEventListener("submit", async (submitEvent) => {
        submitEvent.preventDefault();
        const addOutcome = await BlockedInstancesManager.addBlockedInstance(blockedUrlInput.value);
        if (!addOutcome.isAdded) {
          showFeedbackMessage(feedbackElement, addOutcome.errorMessage, true);
          return;
        }
        blockedUrlInput.value = "";
        showFeedbackMessage(feedbackElement, `Se bloqueo ${addOutcome.entry.displayLabel}.`, false);
        await refreshBlockedInstancesUi(activeTab, feedbackElement);
      });
    }

    if (blockCurrentButton) {
      blockCurrentButton.addEventListener("click", async () => {
        if (!currentActiveTabHostRule) {
          return;
        }
        const addOutcome = await BlockedInstancesManager.addBlockedInstance(currentActiveTabHostRule);
        if (!addOutcome.isAdded) {
          showFeedbackMessage(feedbackElement, addOutcome.errorMessage, true);
          return;
        }
        showFeedbackMessage(feedbackElement, `Se bloqueo ${addOutcome.entry.displayLabel}.`, false);
        await refreshBlockedInstancesUi(activeTab, feedbackElement);
      });
    }

    if (unblockCurrentButton) {
      unblockCurrentButton.addEventListener("click", async () => {
        if (!currentMatchedRule) {
          return;
        }
        const removedLabel = currentMatchedRule.displayLabel;
        await BlockedInstancesManager.removeBlockedInstance(currentMatchedRule.key);
        showFeedbackMessage(feedbackElement, `Se desbloqueo ${removedLabel}.`, false);
        await refreshBlockedInstancesUi(activeTab, feedbackElement);
      });
    }
  }

  document.addEventListener("DOMContentLoaded", initializePopupControls);
})();

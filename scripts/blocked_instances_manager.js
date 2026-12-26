const BlockedInstancesManager = (() => {
  const STORAGE_KEY = "odoo_inspector_blocked_instances";

  function getBrowserApi() {
    if (typeof browser !== "undefined") {
      return browser;
    }
    if (typeof chrome !== "undefined") {
      return chrome;
    }
    return null;
  }

  function stripLeadingWww(hostnameValue) {
    const normalizedHostname = String(hostnameValue || "").trim().toLowerCase();
    if (normalizedHostname.startsWith("www.") && normalizedHostname.length > 4) {
      return normalizedHostname.slice(4);
    }
    return normalizedHostname;
  }

  function isValidIpv4Address(hostnameValue) {
    if (!/^(\d{1,3}\.){3}\d{1,3}$/.test(hostnameValue)) {
      return false;
    }
    const octetSegments = hostnameValue.split(".");
    return octetSegments.every((octetText) => {
      const numericOctet = Number(octetText);
      return Number.isInteger(numericOctet) && numericOctet >= 0 && numericOctet <= 255;
    });
  }

  function isValidHostnameFormat(hostnameValue) {
    if (!hostnameValue) {
      return false;
    }
    if (hostnameValue === "localhost") {
      return true;
    }
    if (isValidIpv4Address(hostnameValue)) {
      return true;
    }
    if (/^\d+(\.\d+)*$/.test(hostnameValue)) {
      return false;
    }
    if (hostnameValue.startsWith(".") || hostnameValue.endsWith(".") || hostnameValue.includes("..")) {
      return false;
    }
    if (!/^[a-z0-9.-]+$/.test(hostnameValue)) {
      return false;
    }
    const domainLabels = hostnameValue.split(".");
    if (domainLabels.length < 2) {
      return false;
    }
    return domainLabels.every((labelSegment) => {
      if (!labelSegment) {
        return false;
      }
      return !labelSegment.startsWith("-") && !labelSegment.endsWith("-");
    });
  }

  function buildComparisonKey(hostnameValue, portValue, isWildcardRule) {
    if (isWildcardRule) {
      return `wildcard:${hostnameValue}:${portValue}`;
    }
    return `host:${stripLeadingWww(hostnameValue)}:${portValue}`;
  }

  function parseRuleInput(rawInputValue) {
    if (typeof rawInputValue !== "string") {
      return { isValid: false, errorMessage: "Ingresa una URL o dominio valido." };
    }
    const trimmedInputValue = rawInputValue.trim();
    if (!trimmedInputValue) {
      return { isValid: false, errorMessage: "Ingresa una URL o dominio valido." };
    }
    if (/\s/.test(trimmedInputValue)) {
      return { isValid: false, errorMessage: "La URL no puede contener espacios." };
    }

    const hasExplicitScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmedInputValue);
    if (hasExplicitScheme && !/^https?:\/\//i.test(trimmedInputValue)) {
      return { isValid: false, errorMessage: "Solo se admiten direcciones HTTP o HTTPS." };
    }
    if (!hasExplicitScheme && /^[a-zA-Z][a-zA-Z0-9+.-]*:(?!\d)/.test(trimmedInputValue)) {
      return { isValid: false, errorMessage: "Solo se admiten direcciones HTTP o HTTPS." };
    }

    const withoutScheme = trimmedInputValue.replace(/^https?:\/\//i, "");
    const isWildcardRule = withoutScheme.startsWith("*.");
    const candidateUrlString = isWildcardRule
      ? `https://wildcard-host.${withoutScheme.slice(2)}`
      : `https://${withoutScheme}`;

    let parsedUrlObject = null;
    try {
      parsedUrlObject = new URL(candidateUrlString);
    } catch (urlParseError) {
      return { isValid: false, errorMessage: "Formato de URL o dominio invalido." };
    }

    const rawParsedHostname = parsedUrlObject.hostname.toLowerCase();
    const normalizedHostname = isWildcardRule && rawParsedHostname.startsWith("wildcard-host.")
      ? rawParsedHostname.slice("wildcard-host.".length)
      : rawParsedHostname;

    if (!isValidHostnameFormat(normalizedHostname)) {
      return { isValid: false, errorMessage: "Formato de URL o dominio invalido." };
    }
    if (isWildcardRule && (normalizedHostname === "localhost" || isValidIpv4Address(normalizedHostname))) {
      return { isValid: false, errorMessage: "El comodin *. requiere un dominio valido." };
    }

    const normalizedPort = parsedUrlObject.port || "";
    const displayLabel = `${isWildcardRule ? "*." : ""}${normalizedHostname}${normalizedPort ? `:${normalizedPort}` : ""}`;
    const comparisonKey = buildComparisonKey(normalizedHostname, normalizedPort, isWildcardRule);

    return {
      isValid: true,
      entry: {
        key: comparisonKey,
        displayLabel: displayLabel,
        hostname: normalizedHostname,
        port: normalizedPort,
        isWildcard: isWildcardRule
      }
    };
  }

  function normalizeStoredItem(storedItem) {
    if (typeof storedItem === "string") {
      const parsedStringRule = parseRuleInput(storedItem);
      return parsedStringRule.isValid ? parsedStringRule.entry : null;
    }
    if (!storedItem || typeof storedItem !== "object") {
      return null;
    }
    const candidateHostname = String(storedItem.hostname || "").trim().toLowerCase();
    const candidatePort = String(storedItem.port || "").trim();
    const candidateIsWildcard = Boolean(storedItem.isWildcard);
    if (!isValidHostnameFormat(candidateHostname)) {
      return null;
    }
    if (candidateIsWildcard && (candidateHostname === "localhost" || isValidIpv4Address(candidateHostname))) {
      return null;
    }
    const normalizedKey = buildComparisonKey(candidateHostname, candidatePort, candidateIsWildcard);
    const normalizedLabel = `${candidateIsWildcard ? "*." : ""}${candidateHostname}${candidatePort ? `:${candidatePort}` : ""}`;
    return {
      key: normalizedKey,
      displayLabel: normalizedLabel,
      hostname: candidateHostname,
      port: candidatePort,
      isWildcard: candidateIsWildcard
    };
  }

  function normalizeStoredEntries(rawStoredValue) {
    if (!Array.isArray(rawStoredValue)) {
      return [];
    }
    const seenRuleKeys = new Set();
    const normalizedEntries = [];
    for (const storedItem of rawStoredValue) {
      const normalizedEntry = normalizeStoredItem(storedItem);
      if (!normalizedEntry || seenRuleKeys.has(normalizedEntry.key)) {
        continue;
      }
      seenRuleKeys.add(normalizedEntry.key);
      normalizedEntries.push(normalizedEntry);
    }
    return normalizedEntries;
  }

  async function getBlockedInstances() {
    const browserApi = getBrowserApi();
    if (!browserApi?.storage?.local) {
      return [];
    }
    try {
      const storageResult = await browserApi.storage.local.get(STORAGE_KEY);
      return normalizeStoredEntries(storageResult ? storageResult[STORAGE_KEY] : []);
    } catch (storageReadError) {
      return [];
    }
  }

  async function saveBlockedInstances(entriesList) {
    const sanitizedEntries = normalizeStoredEntries(entriesList);
    const browserApi = getBrowserApi();
    if (!browserApi?.storage?.local) {
      return sanitizedEntries;
    }
    await browserApi.storage.local.set({
      [STORAGE_KEY]: sanitizedEntries
    });
    return sanitizedEntries;
  }

  async function addBlockedInstance(rawInputValue) {
    const parseOutcome = parseRuleInput(rawInputValue);
    if (!parseOutcome.isValid) {
      return {
        isAdded: false,
        errorMessage: parseOutcome.errorMessage
      };
    }

    const currentEntries = await getBlockedInstances();
    const alreadyExists = currentEntries.some((existingItem) => existingItem.key === parseOutcome.entry.key);
    if (alreadyExists) {
      return {
        isAdded: false,
        errorMessage: "Esta instancia ya esta en la lista de bloqueadas."
      };
    }

    const updatedEntries = await saveBlockedInstances([parseOutcome.entry, ...currentEntries]);
    return {
      isAdded: true,
      entry: parseOutcome.entry,
      entries: updatedEntries
    };
  }

  async function removeBlockedInstance(targetRuleKey) {
    const currentEntries = await getBlockedInstances();
    const remainingEntries = currentEntries.filter((entryItem) => entryItem.key !== targetRuleKey);
    return await saveBlockedInstances(remainingEntries);
  }

  function doesUrlMatchEntry(parsedUrlObject, ruleEntry) {
    const targetHostname = parsedUrlObject.hostname.toLowerCase();
    const targetPort = parsedUrlObject.port || "";
    if (ruleEntry.port && ruleEntry.port !== targetPort) {
      return false;
    }
    if (ruleEntry.isWildcard) {
      return targetHostname === ruleEntry.hostname || targetHostname.endsWith(`.${ruleEntry.hostname}`);
    }
    return targetHostname === ruleEntry.hostname || stripLeadingWww(targetHostname) === stripLeadingWww(ruleEntry.hostname);
  }

  function findMatchingRule(targetUrlString, blockedEntriesList) {
    if (!targetUrlString || !Array.isArray(blockedEntriesList) || blockedEntriesList.length === 0) {
      return null;
    }
    let parsedUrlObject = null;
    try {
      parsedUrlObject = new URL(targetUrlString);
    } catch (urlParseError) {
      return null;
    }
    if (parsedUrlObject.protocol !== "http:" && parsedUrlObject.protocol !== "https:") {
      return null;
    }
    for (const ruleEntry of blockedEntriesList) {
      if (doesUrlMatchEntry(parsedUrlObject, ruleEntry)) {
        return ruleEntry;
      }
    }
    return null;
  }

  function isUrlBlocked(targetUrlString, blockedEntriesList) {
    return Boolean(findMatchingRule(targetUrlString, blockedEntriesList));
  }

  async function isCurrentUrlBlockedAsync(targetUrlString) {
    const blockedEntriesList = await getBlockedInstances();
    const matchedRule = findMatchingRule(targetUrlString, blockedEntriesList);
    return {
      isBlocked: Boolean(matchedRule),
      matchedRule: matchedRule
    };
  }

  function extractHostRuleFromUrl(targetUrlString) {
    if (!targetUrlString) {
      return null;
    }
    let parsedUrlObject = null;
    try {
      parsedUrlObject = new URL(targetUrlString);
    } catch (urlParseError) {
      return null;
    }
    if (parsedUrlObject.protocol !== "http:" && parsedUrlObject.protocol !== "https:") {
      return null;
    }
    const normalizedHostname = parsedUrlObject.hostname.toLowerCase();
    return `${normalizedHostname}${parsedUrlObject.port ? `:${parsedUrlObject.port}` : ""}`;
  }

  return {
    STORAGE_KEY,
    stripLeadingWww,
    isValidHostnameFormat,
    parseRuleInput,
    normalizeStoredEntries,
    getBlockedInstances,
    saveBlockedInstances,
    addBlockedInstance,
    removeBlockedInstance,
    findMatchingRule,
    isUrlBlocked,
    isCurrentUrlBlockedAsync,
    extractHostRuleFromUrl
  };
})();

if (typeof module !== "undefined" && module.exports) {
  module.exports = BlockedInstancesManager;
}

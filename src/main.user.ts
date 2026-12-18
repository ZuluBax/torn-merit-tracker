// ==UserScript==
// @name         Torn Honors & Medals Tracker
// @namespace    https://github.com/torn-merits
// @version      4.3.0
// @description  Track your honors and medals progress in Torn.com
// @author       Torn Player
// @match        *://*.torn.com/*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_xmlhttpRequest
// @license      MIT
// ==/UserScript==

import { checkHonorsAndMedals } from './merits';
import type { HonorStatus, MedalStatus } from './merits';
import { showStatusBox, showSettingsPanel, showSetupPrompt, closeAllPanels } from './ui';

const STORAGE_KEY = 'torn_api_key';
const DISMISS_KEY = 'torn_setup_dismissed';
const DISMISS_DURATION = 60000; // 60 seconds
const CHECK_INTERVAL = 60000;

let timer: ReturnType<typeof setInterval> | undefined;

// Asks for a key again. `notice` explains why (for example when Torn has just rejected the old key).
function askForKey(notice?: string): void {
  showSetupPrompt((key: string) => {
    GM_setValue(STORAGE_KEY, key);
    GM_deleteValue(DISMISS_KEY);
    startChecking(key);
  }, notice);
}

// Checks straight away, then every minute. Each round reads the key that is saved NOW, so a key that
// Torn has rejected (and the API layer has removed) is never sent again.
function startChecking(apiKey: string): void {
  if (timer !== undefined) clearInterval(timer);
  void checkNow(apiKey);
  timer = setInterval(() => {
    const current = GM_getValue<string>(STORAGE_KEY, '');
    if (!current) return stopAndAsk();
    void checkNow(current);
  }, CHECK_INTERVAL);
}

function stopAndAsk(): void {
  if (timer !== undefined) clearInterval(timer);
  timer = undefined;
  askForKey('Torn rejected your API key, so it was removed. Please enter a working key.');
}

async function main(): Promise<void> {
  const apiKey = GM_getValue<string>(STORAGE_KEY, '');

  if (!apiKey) {
    // Check if dismissed recently
    const dismissedAt = GM_getValue<number>(DISMISS_KEY, 0);
    const now = Date.now();

    if (dismissedAt > 0 && now - dismissedAt < DISMISS_DURATION) {
      // Still within dismiss period, wait for remaining time
      const remainingTime = DISMISS_DURATION - (now - dismissedAt);
      console.log('[Torn Honors] Setup dismissed, showing in', Math.round(remainingTime / 1000), 'seconds');
      setTimeout(() => askForKey(), remainingTime);
      return;
    }

    askForKey();
    return;
  }

  startChecking(apiKey);
}

async function checkNow(apiKey: string): Promise<void> {
  try {
    const result = await checkHonorsAndMedals(apiKey);
    if (!result) {
      console.error('Torn Honors & Medals: Error checking data');
      if (!GM_getValue<string>(STORAGE_KEY, '')) stopAndAsk(); // Torn rejected the key and it was removed
      return;
    }

    console.log('[Torn Honors & Medals] Data:', result);

    const openSettings = () => {
      showSettingsPanel(result.honorStatus, result.medalStatus, () => {
        showStatusBox(result.honorStatus, result.medalStatus, openSettings);
      }, () => {
        GM_setValue(STORAGE_KEY, '');
        if (timer !== undefined) clearInterval(timer);
        timer = undefined;
        askForKey();
      });
    };

    showStatusBox(result.honorStatus, result.medalStatus, openSettings);
  } catch (err) {
    console.error('Torn Honors & Medals: Exception:', err);
  }
}

main();

// Close UI when leaving Torn.com
function setupDomainChecker(): void {
  // Check if still on Torn.com
  const isOnTorn = window.location.hostname.endsWith('.torn.com') || window.location.hostname === 'torn.com';

  if (!isOnTorn) {
    closeAllPanels();
    return;
  }

  // Set up visibility change listener
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      closeAllPanels();
    }
  });

  // Set up beforeunload to close when navigating away
  window.addEventListener('beforeunload', () => {
    closeAllPanels();
  });
}

setupDomainChecker();

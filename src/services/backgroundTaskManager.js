// ---------------------------------------------------------------------------
// Background Task Manager — Periodic Scanner for DipRadar Mobile App
// ---------------------------------------------------------------------------

import * as TaskManager from 'expo-task-manager';
import * as BackgroundFetch from 'expo-background-fetch';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { scanWatchlistEmbedded } from './embeddedAnalyzer';
import { sendEmailAlertDirect } from './emailService';
import { DEFAULT_STOCKS } from '../data/stocks';

export const BACKGROUND_SCANNER_TASK = 'BACKGROUND_DIP_SCANNER_TASK';

// Safe notification helper that won't crash or throw in Expo Go (SDK 53/54+)
let notificationsModule = null;
try {
  notificationsModule = require('expo-notifications');
  if (notificationsModule && typeof notificationsModule.setNotificationHandler === 'function') {
    notificationsModule.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
      }),
    });
  }
} catch (e) {
  // Gracefully ignored in Expo Go where native notifications module is removed
}

async function triggerSafeNotification(title, body, data = {}) {
  try {
    if (notificationsModule && typeof notificationsModule.scheduleNotificationAsync === 'function') {
      await notificationsModule.scheduleNotificationAsync({
        content: {
          title,
          body,
          data,
        },
        trigger: null, // Immediate
      });
    }
  } catch (err) {
    // In Expo Go, push notifications are skipped gracefully without crashing
  }
}

// Define background task execution block
try {
  TaskManager.defineTask(BACKGROUND_SCANNER_TASK, async () => {
    try {
      let watchlist = DEFAULT_STOCKS;
      try {
        const saved = await AsyncStorage.getItem('@dipradar_watchlist');
        if (saved) {
          watchlist = JSON.parse(saved);
        }
      } catch (e) {}

      const dips = await scanWatchlistEmbedded(watchlist, 3.0);

      if (dips && dips.length > 0) {
        const topDip = dips[0];
        const isTemp = topDip.is_temporary || topDip.cls === 'market';
        const title = isTemp
          ? `⚡ Value Opportunity: ${topDip.ticker} dipped ${topDip.actual}%`
          : `⚠️ Market Dip Alert: ${topDip.ticker} dropped ${topDip.actual}%`;

        // Trigger local push notification if available
        await triggerSafeNotification(
          title,
          `${topDip.name} dropped ${topDip.actual}%. Classified as ${topDip.cls.toUpperCase()} dip. Tap for breakdown.`,
          { ticker: topDip.ticker }
        );

        // Dispatch Email Alert
        await sendEmailAlertDirect({
          recipientEmail: 'investor@example.com',
          dips,
          thresholdPct: 3.0,
        });

        return BackgroundFetch.BackgroundFetchResult.NewData;
      }
      return BackgroundFetch.BackgroundFetchResult.NoData;
    } catch (error) {
      return BackgroundFetch.BackgroundFetchResult.Failed;
    }
  });
} catch (e) {
  // Task definition fallback
}

/**
 * Registers background fetch execution with Android/iOS system.
 */
export async function registerBackgroundScanner() {
  try {
    if (!TaskManager || !BackgroundFetch) return false;
    const isRegistered = await TaskManager.isTaskRegisteredAsync(BACKGROUND_SCANNER_TASK);
    if (!isRegistered) {
      await BackgroundFetch.registerTaskAsync(BACKGROUND_SCANNER_TASK, {
        minimumInterval: 15 * 60, // 15 Minutes
        stopOnTerminate: false,
        startOnBoot: true,
      });
    }
    return true;
  } catch (err) {
    // In Expo Go or unsupported environments, gracefully ignore
    return false;
  }
}

/**
 * Unregisters background fetch execution.
 */
export async function unregisterBackgroundScanner() {
  try {
    if (!TaskManager || !BackgroundFetch) return false;
    const isRegistered = await TaskManager.isTaskRegisteredAsync(BACKGROUND_SCANNER_TASK);
    if (isRegistered) {
      await BackgroundFetch.unregisterTaskAsync(BACKGROUND_SCANNER_TASK);
    }
    return true;
  } catch (err) {
    return false;
  }
}

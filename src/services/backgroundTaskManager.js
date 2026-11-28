import * as TaskManager from 'expo-task-manager';
import * as BackgroundFetch from 'expo-background-fetch';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { scanMarketForDips } from './marketScanner';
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

export async function requestNotificationPermissions() {
  if (notificationsModule && typeof notificationsModule.requestPermissionsAsync === 'function') {
    try {
      const { status: existingStatus } = await notificationsModule.getPermissionsAsync();
      let finalStatus = existingStatus;
      if (existingStatus !== 'granted') {
        const { status } = await notificationsModule.requestPermissionsAsync();
        finalStatus = status;
      }
      return finalStatus === 'granted';
    } catch (e) {
      return false;
    }
  }
  return false;
}

export function setupNotificationListener(onNotificationTapped) {
  if (notificationsModule && typeof notificationsModule.addNotificationResponseReceivedListener === 'function') {
    try {
      return notificationsModule.addNotificationResponseReceivedListener(response => {
        const data = response.notification.request.content.data;
        if (data && data.ticker) {
          onNotificationTapped(data.ticker);
        }
      });
    } catch (e) {
      return null;
    }
  }
  return null;
}

// Define background task execution block
try {
  TaskManager.defineTask(BACKGROUND_SCANNER_TASK, async () => {
    try {
      // Try Yahoo screener first
      let dips = await scanMarketForDips(3, 'both');

      // Fallback to embedded analyzer
      if (!dips || dips.length === 0) {
        let watchlist = DEFAULT_STOCKS;
        try {
          const saved = await AsyncStorage.getItem('@dipradar_watchlist');
          if (saved) {
            watchlist = JSON.parse(saved);
          }
        } catch (e) {}
        dips = await scanWatchlistEmbedded(watchlist, 3.0);
      }

      if (dips && dips.length > 0) {
        const topDip = dips[0];
        const title = `Dip Alert: ${topDip.ticker} dropped ${topDip.actual}%`;

        // Trigger local push notification if available
        await triggerSafeNotification(
          title,
          `${topDip.name} dropped ${topDip.actual}%. Tap to view details.`,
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
        minimumInterval: 12 * 60 * 60, // 12 Hours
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

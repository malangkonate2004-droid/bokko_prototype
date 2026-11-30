import { STORAGE_KEYS } from '@/src/config';
import { useAuthStore } from './useAuthStore';
import { useBookingsStore } from './useBookingsStore';
import { useSettingsStore } from './useSettingsStore';
import { useTripsStore } from './useTripsStore';

export function resetAllDemoData(): void {
  Object.values(STORAGE_KEYS).forEach((key) => {
    try {
      localStorage.removeItem(key);
    } catch {
      // Ignorer si indisponible
    }
  });
  useSettingsStore.getState().resetSettings();
  useAuthStore.getState().resetUsers();
  useTripsStore.getState().resetTrips();
  useBookingsStore.getState().resetBookings();
}

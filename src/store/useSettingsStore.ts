import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { STORAGE_KEYS } from '@/src/config';
import { DEFAULT_PRICING_SETTINGS } from '@/src/data/seed';
import { CorridorSegmentConfig, ParcelSize, PricingSettings } from '@/src/types';

interface SettingsState {
  settings: PricingSettings;
  updateGeneralPricing: (patch: Partial<Pick<PricingSettings, 'fuelPricePerLiter' | 'consumptionLPer100km' | 'passengerServiceFee'>>) => void;
  updateParcelFee: (size: ParcelSize, amount: number) => void;
  updateCorridor: (id: string, patch: Partial<Pick<CorridorSegmentConfig, 'distanceKm' | 'tollCFA' | 'durationMin'>>) => void;
  resetSettings: () => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      settings: DEFAULT_PRICING_SETTINGS,
      updateGeneralPricing: (patch) =>
        set((state) => ({
          settings: { ...state.settings, ...patch },
        })),
      updateParcelFee: (size, amount) =>
        set((state) => ({
          settings: {
            ...state.settings,
            parcelFees: { ...state.settings.parcelFees, [size]: Math.max(0, amount) },
          },
        })),
      updateCorridor: (id, patch) =>
        set((state) => ({
          settings: {
            ...state.settings,
            corridors: state.settings.corridors.map((c) => (c.id === id ? { ...c, ...patch } : c)),
          },
        })),
      resetSettings: () => set({ settings: DEFAULT_PRICING_SETTINGS }),
    }),
    { name: STORAGE_KEYS.SETTINGS }
  )
);

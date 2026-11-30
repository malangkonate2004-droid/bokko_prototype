// Constantes globales de l'application BOKKO (fonctionnement 100 % local)

export const APP_NAME = 'BOKKO';

export const APP_TIMEZONE = 'Africa/Dakar';

export const DEMO_OTP_CODE = '123456';

export const MAX_TRIPS_PER_DAY_PER_DRIVER = 2;

export const STORAGE_KEYS = {
  AUTH: 'bokko_auth_v1',
  TRIPS: 'bokko_trips_v1',
  BOOKINGS: 'bokko_bookings_v1',
  SETTINGS: 'bokko_settings_v1',
};

// Couleurs issues du logo BOKKO pour référence programmatique (SVG, canvas, badges)
export const BRAND_COLORS = {
  primary: '#0C6D50',
  primaryHover: '#08533D',
  primaryLight: '#E8F3EF',
  accent: '#F7B802',
  accentLight: '#FEF6DC',
  accentText: '#594100',
  danger: '#DC2626',
  dangerLight: '#FEE2E2',
};

export const POPULAR_AXES = [
  { fromCity: 'Dakar', toCity: 'Thiès', label: 'Dakar → Thiès' },
  { fromCity: 'Thiès', toCity: 'Dakar', label: 'Thiès → Dakar' },
  { fromCity: 'Dakar', toCity: 'AIBD', label: 'Dakar → AIBD' },
  { fromCity: 'AIBD', toCity: 'Thiès', label: 'AIBD → Thiès' },
] as const;

export const WEEKDAY_LABELS = [
  { key: 'lun', label: 'Lun' },
  { key: 'mar', label: 'Mar' },
  { key: 'mer', label: 'Mer' },
  { key: 'jeu', label: 'Jeu' },
  { key: 'ven', label: 'Ven' },
  { key: 'sam', label: 'Sam' },
  { key: 'dim', label: 'Dim' },
] as const;

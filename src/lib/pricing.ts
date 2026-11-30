import { CityZone, CorridorSegmentConfig, ParcelSize, PricingSettings } from '@/src/types';

export interface SeatPricingBreakdown {
  distanceKm: number;
  tollTotal: number;
  fuelCostTotal: number;
  occupantsCount: number;
  fuelSharePerSeat: number;
  tollSharePerSeat: number;
  seatPrice: number;
  serviceFee: number;
}

/**
 * Arrondit un montant à la cinquantaine de F CFA la plus proche (minimum 500 F)
 */
export function roundTo50(value: number): number {
  return Math.max(500, Math.round(value / 50) * 50);
}

/**
 * Recherche la distance, le péage et la durée estimée entre deux zones
 */
export function getCorridorInfo(
  fromCity: CityZone,
  toCity: CityZone,
  corridors: CorridorSegmentConfig[]
): { distanceKm: number; tollCFA: number; durationMin: number } {
  if (fromCity === toCity) {
    return { distanceKm: 15, tollCFA: 0, durationMin: 30 };
  }

  const found = corridors.find(
    (c) =>
      (c.fromCity === fromCity && c.toCity === toCity) ||
      (c.fromCity === toCity && c.toCity === fromCity)
  );

  if (found) {
    return {
      distanceKm: found.distanceKm,
      tollCFA: found.tollCFA,
      durationMin: found.durationMin,
    };
  }

  // Repli sûr si combinaison non listée
  return { distanceKm: 45, tollCFA: 1400, durationMin: 55 };
}

/**
 * Calcule le prix plafonné par place selon la formule officielle BOKKO :
 * prix_place = arrondi à 50 F de ((distance_km * conso_L_100km / 100 * prix_carburant + péage) / nombre_occupants)
 * nombre_occupants = places proposées + 1 (le conducteur)
 */
export function calculateSeatPricing(
  fromCity: CityZone,
  toCity: CityZone,
  totalSeatsOffered: number,
  settings: PricingSettings
): SeatPricingBreakdown {
  const { distanceKm, tollCFA } = getCorridorInfo(fromCity, toCity, settings.corridors);
  const occupantsCount = Math.max(2, totalSeatsOffered + 1);

  const fuelCostTotal = (distanceKm * settings.consumptionLPer100km) / 100 * settings.fuelPricePerLiter;
  const rawPerSeat = (fuelCostTotal + tollCFA) / occupantsCount;
  const seatPrice = roundTo50(rawPerSeat);

  // Répartition affichée : part péage arrondie à 50 F, part carburant = complément
  const tollSharePerSeat = Math.round(tollCFA / occupantsCount / 50) * 50;
  const fuelSharePerSeat = Math.max(0, seatPrice - tollSharePerSeat);

  return {
    distanceKm,
    tollTotal: tollCFA,
    fuelCostTotal: Math.round(fuelCostTotal),
    occupantsCount,
    fuelSharePerSeat,
    tollSharePerSeat,
    seatPrice,
    serviceFee: settings.passengerServiceFee,
  };
}

/**
 * Calcule le tarif d'un colis selon sa taille
 */
export function calculateParcelPricing(
  size: ParcelSize,
  settings: PricingSettings
): { basePrice: number; serviceFee: number; total: number } {
  const basePrice = settings.parcelFees[size];
  const serviceFee = settings.passengerServiceFee;
  return {
    basePrice,
    serviceFee,
    total: basePrice + serviceFee,
  };
}

/**
 * Calcule le montant remboursé en cas d'annulation passager :
 * - Plus de 12 h avant le départ : remboursement intégral hors frais de service
 * - Moins de 12 h avant le départ : pénalité de 50 % sur le prix du trajet (frais de service non remboursés)
 */
export function calculatePassengerCancellationRefund(
  tripDate: string,
  departureTime: string,
  totalAmount: number,
  serviceFee: number
): { isLate: boolean; refundedAmount: number; penaltyAmount: number } {
  const departureDateTime = new Date(`${tripDate}T${departureTime}:00`);
  const now = new Date();
  const diffHours = (departureDateTime.getTime() - now.getTime()) / (1000 * 60 * 60);

  const fareAmount = Math.max(0, totalAmount - serviceFee);

  if (diffHours >= 12) {
    return {
      isLate: false,
      refundedAmount: fareAmount,
      penaltyAmount: serviceFee,
    };
  }

  const penaltyOnFare = Math.round(fareAmount * 0.5);
  const refundedAmount = Math.max(0, fareAmount - penaltyOnFare);
  return {
    isLate: true,
    refundedAmount,
    penaltyAmount: totalAmount - refundedAmount,
  };
}

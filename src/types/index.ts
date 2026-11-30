// Types TypeScript principaux de l'application BOKKO

export type CityZone = 'Dakar' | 'Rufisque' | 'Diamniadio' | 'AIBD' | 'Thiès';

export type UserGender = 'M' | 'F';

export type UserRoleChoice = 'passenger' | 'driver' | 'both';

export type ActiveMode = 'passenger' | 'driver';

export type DocumentStatus = 'missing' | 'pending' | 'approved' | 'rejected';

export interface UserDocument {
  type: 'cni' | 'permis' | 'carte_grise' | 'photo';
  label: string;
  status: DocumentStatus;
  fileDataUrl?: string;
  fileName?: string;
  rejectionReason?: string;
  updatedAt?: string;
}

export interface DriverVehicle {
  brand: string;
  model: string;
  color: string;
  plate: string; // Format DK-1234-AB ou TH-5678-CD
  seats: number;
}

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  phone: string; // Format +221 77 ...
  gender: UserGender;
  roleChoice: UserRoleChoice;
  joinedAt: string; // ISO date
  avatarDataUrl?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  preferWomenOnly?: boolean;
  payoutProvider?: 'wave' | 'orange_money';
  payoutPhone?: string;
  isVerifiedDriver: boolean;
  isSuspended: boolean;
  passengerRating: number;
  passengerTripsCount: number;
  driverRating: number;
  driverTripsCount: number;
  vehicle?: DriverVehicle;
  documents: UserDocument[];
}

export interface MeetingPoint {
  id: string;
  city: CityZone;
  name: string; // ex. "Dakar – Station Total VDN"
  shortName: string; // ex. "Station Total VDN"
  // Position sur le schéma SVG de l'axe (viewBox 0 0 800 220)
  x: number;
  y: number;
  orderIndex: number;
}

export type LuggagePolicy = 'aucun' | 'petit' | 'moyen' | 'grand';

export type TripStatus = 'scheduled' | 'completed' | 'cancelled';

export interface Trip {
  id: string;
  driverId: string;
  fromPointId: string;
  toPointId: string;
  date: string; // YYYY-MM-DD
  departureTime: string; // HH:mm
  estimatedDurationMin: number;
  totalSeats: number;
  availableSeats: number;
  luggagePolicy: LuggagePolicy;
  acceptsParcels: boolean;
  womenOnly: boolean;
  isRegular: boolean;
  regularDays?: string[]; // ['lun', 'mer', 'ven']
  note?: string;
  status: TripStatus;
  createdAt: string;
}

export type BookingStatus =
  | 'pending_payment'
  | 'pending_driver'
  | 'accepted'
  | 'completed'
  | 'cancelled'
  | 'disputed';

export type BookingKind = 'seat' | 'parcel';

export type ParcelSize = 'petit' | 'moyen' | 'grand';

export interface Booking {
  id: string;
  code: string; // ex. BK-4821
  tripId: string;
  passengerId: string;
  kind: BookingKind;
  seatsCount: number;
  // Détails si kind === 'parcel'
  parcelSize?: ParcelSize;
  parcelDescription?: string;
  parcelWeightKg?: number;
  recipientName?: string;
  recipientPhone?: string;
  handoverCode?: string; // Code à 4 chiffres pour la remise du colis
  parcelStatus?: 'waiting' | 'in_transit' | 'delivered';

  // Tarification figée au moment de la réservation
  seatUnitPrice: number;
  fuelShareTotal: number;
  tollShareTotal: number;
  serviceFee: number;
  totalAmount: number;
  refundedAmount: number;
  penaltyAmount: number;

  status: BookingStatus;
  paymentStatus: 'unpaid' | 'escrow' | 'released' | 'refunded' | 'penalized';
  paymentProvider?: 'wave' | 'orange_money';
  paymentPhone?: string;
  attendance?: 'present' | 'absent';
  createdAt: string;
  cancelledBy?: 'passenger' | 'driver' | 'admin';
  cancellationReason?: string;
}

export interface PaymentRecord {
  id: string;
  bookingId: string;
  userId: string;
  type: 'payment' | 'refund' | 'penalty' | 'payout';
  provider: 'wave' | 'orange_money';
  phone: string;
  amount: number;
  status: 'escrow' | 'completed' | 'refunded';
  label: string;
  createdAt: string;
}

export interface RequestProposal {
  id: string;
  driverId: string;
  tripId: string;
  message: string;
  createdAt: string;
  status: 'pending' | 'accepted' | 'declined';
}

export interface TripRequest {
  id: string;
  passengerId: string;
  fromPointId: string;
  toPointId: string;
  date: string; // YYYY-MM-DD
  timeSlot: 'matin' | 'apres_midi' | 'soir';
  seatsNeeded: number;
  note?: string;
  status: 'open' | 'matched' | 'cancelled';
  proposals: RequestProposal[];
  createdAt: string;
}

export interface Message {
  id: string;
  bookingId: string;
  tripId: string;
  senderId: string;
  receiverId: string;
  text: string;
  createdAt: string;
}

export interface Review {
  id: string;
  tripId: string;
  bookingId: string;
  authorId: string;
  targetId: string;
  targetRole: 'driver' | 'passenger';
  rating: number; // 1 à 5
  comment: string;
  createdAt: string;
}

export interface Dispute {
  id: string;
  bookingId: string;
  tripId: string;
  reporterId: string;
  reportedUserId: string;
  reason: string;
  details: string;
  status: 'open' | 'resolved';
  resolutionNote?: string;
  createdAt: string;
}

export interface CorridorSegmentConfig {
  id: string;
  fromCity: CityZone;
  toCity: CityZone;
  distanceKm: number;
  tollCFA: number;
  durationMin: number;
}

export interface PricingSettings {
  fuelPricePerLiter: number; // défaut 990 F/L
  consumptionLPer100km: number; // défaut 7 L/100km
  passengerServiceFee: number; // défaut 300 F
  parcelFees: {
    petit: number; // défaut 500 F
    moyen: number; // défaut 1000 F
    grand: number; // défaut 1500 F
  };
  corridors: CorridorSegmentConfig[];
}

export interface ToastItem {
  id: string;
  message: string;
  variant: 'success' | 'error' | 'info';
}

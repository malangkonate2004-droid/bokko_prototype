import { format, isToday, isTomorrow, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';

/**
 * Formate un montant en francs CFA : "2 500 F CFA"
 */
export function formatCFA(amount: number): string {
  const rounded = Math.round(amount);
  const formatted = rounded
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${formatted} F CFA`;
}

/**
 * Formate une date ISO (YYYY-MM-DD) en libellé français naturel
 */
export function formatTripDate(dateStr: string): string {
  try {
    const parsed = parseISO(dateStr);
    if (isToday(parsed)) return "Aujourd'hui";
    if (isTomorrow(parsed)) return 'Demain';
    const raw = format(parsed, 'EEE d MMM', { locale: fr });
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  } catch {
    return dateStr;
  }
}

/**
 * Formate une date complète : "Lundi 30 novembre 2026"
 */
export function formatFullDate(dateStr: string): string {
  try {
    const parsed = parseISO(dateStr);
    const raw = format(parsed, 'EEEE d MMMM yyyy', { locale: fr });
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  } catch {
    return dateStr;
  }
}

/**
 * Formate une heure HH:mm en style français : "07 h 30"
 */
export function formatTimeFr(timeStr: string): string {
  const [h, m] = timeStr.split(':');
  if (!h || !m) return timeStr;
  return `${h.padStart(2, '0')} h ${m.padStart(2, '0')}`;
}

/**
 * Calcule l'heure d'arrivée estimée à partir de HH:mm et d'une durée en minutes
 */
export function calculateArrivalTime(departureTime: string, durationMin: number): string {
  const [hStr, mStr] = departureTime.split(':');
  const startMin = Number(hStr) * 60 + Number(mStr);
  const totalMin = (startMin + durationMin) % (24 * 60);
  const arrH = Math.floor(totalMin / 60);
  const arrM = totalMin % 60;
  return `${String(arrH).padStart(2, '0')}:${String(arrM).padStart(2, '0')}`;
}

/**
 * Masque partiellement une plaque d'immatriculation avant réservation confirmée
 * Exemple : "DK-4821-AB" -> "DK-48**-AB"
 */
export function maskPlate(plate: string): string {
  const parts = plate.split('-');
  if (parts.length !== 3) return '••-••••-••';
  const middle = parts[1];
  const maskedMid = middle.length >= 2 ? `${middle.slice(0, 2)}**` : '**';
  return `${parts[0]}-${maskedMid}-${parts[2]}`;
}

/**
 * Formate une date ISO complète (createdAt) en date courte lisible
 */
export function formatDateTimeShort(isoStr: string): string {
  try {
    const d = new Date(isoStr);
    return format(d, "d MMM 'à' HH 'h' mm", { locale: fr });
  } catch {
    return isoStr;
  }
}

/**
 * Génère les initiales d'un utilisateur
 */
export function getInitials(firstName: string, lastName: string): string {
  const f = firstName.trim().charAt(0).toUpperCase();
  const l = lastName.trim().charAt(0).toUpperCase();
  return `${f}${l}` || 'BK';
}

/**
 * Retourne un YYYY-MM-DD décalé de N jours à partir d'aujourd'hui
 */
export function getOffsetDateISO(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return format(d, 'yyyy-MM-dd');
}

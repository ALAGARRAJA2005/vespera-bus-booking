import { TN_38_DISTRICTS } from '../data/tnDistricts.js';
import { DEFAULT_FLEET_SERVICES } from '../db.js';

function addMinutesToTime(hhmm, deltaMin) {
  const [h, m] = hhmm.split(':').map(Number);
  const total = (((h * 60 + m + deltaMin) % 1440) + 1440) % 1440;
  const nh = Math.floor(total / 60);
  const nm = total % 60;
  return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`;
}

function calcDistanceKm(a, b) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const sinDLat = Math.sin(dLat / 2);
  const sinDLon = Math.sin(dLon / 2);
  const h =
    sinDLat * sinDLat +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * sinDLon * sinDLon;
  const straight = 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return Math.max(65, Math.round(straight * 1.24));
}

function formatReadableDate(isoDate) {
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function generateServerBuses(
  originCode,
  destCode,
  travelDateISO,
  districts = TN_38_DISTRICTS,
  services = DEFAULT_FLEET_SERVICES
) {
  const findDistrict = (key) => {
    const k = String(key || '').trim().toUpperCase();
    return (
      districts.find((c) => c.code.toUpperCase() === k) ||
      districts.find((c) => c.city.toUpperCase() === k)
    );
  };
  const origin = findDistrict(originCode) ?? districts[0];
  const dest = findDistrict(destCode) ?? districts[1];

  const distKm = calcDistanceKm(origin, dest);
  const baseMinutes = Math.max(60, Math.round((distKm / 58) * 60));
  const dateLabel = formatReadableDate(travelDateISO);
  const distanceRatio = Math.max(0.45, Math.min(1.55, distKm / 420));

  return services.map((svc, idx) => {
    const durMin = baseMinutes + (idx % 3) * 15;
    const hrs = Math.floor(durMin / 60);
    const mins = durMin % 60;
    const arrival = addMinutesToTime(svc.departure, durMin);
    const highwayText = `${origin.highway.split('•')[0].trim()} → ${dest.highway.split('•')[0].trim()}`;

    return {
      id: `${origin.code}-${dest.code}-${travelDateISO}-${svc.suffix}`,
      code: `TN-EXP ${svc.suffix}`,
      regNumber: svc.regNumber,
      operator: svc.operator,
      busTypeLabel: svc.busTypeLabel,
      isPrimo: svc.isPrimo,
      isAC: svc.isAC,
      hasSleeper: svc.hasSleeper,
      hasSeater: svc.hasSeater,
      rating: svc.rating,
      reviewCount: svc.reviewCount,
      departureSlot: svc.departureSlot,
      amenities: svc.amenities,
      originCode: origin.code,
      originCity: origin.city,
      originTamil: origin.tamil,
      originTerminal: origin.terminal,
      destCode: dest.code,
      destCity: dest.city,
      destTamil: dest.tamil,
      destTerminal: dest.terminal,
      departure: svc.departure,
      arrival,
      duration: `${String(hrs).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m`,
      durationMinutes: durMin,
      distance: `${distKm} km`,
      highway: highwayText,
      liveSpeedKmh: svc.speed,
      liveLocation: `Cruising ${origin.city} Highway`,
      nextToll: `${dest.city} Bypass Toll (26 min)`,
      gate: svc.gate,
      coachName: svc.coachName,
      dateLabel,
      travelDateISO,
      priceMultiplier: distanceRatio * (svc.mult ?? 1),
      boardingPoints: origin.boardingStops.map((s) => ({
        name: s.name,
        time: addMinutesToTime(svc.departure, s.offsetMin),
        landmark: s.landmark,
      })),
      droppingPoints: dest.boardingStops.map((s) => ({
        name: s.name,
        time: addMinutesToTime(arrival, s.offsetMin),
        landmark: s.landmark,
      })),
    };
  });
}

import type { TripState } from '../types/trip';
import { getDefaultState } from './defaultTripData';

/**
 * Dev-only realistic worst-case fixtures for Stage 3 `break-ui` stress testing.
 * Never ships to production UI (gated behind import.meta.env.DEV).
 */
export function getWorstCaseState(): TripState {
  const base = getDefaultState();
  return {
    ...base,
    emergency: [
      {
        id: 'em_wc1',
        label: 'POLITUR Policía de Turismo Delegación Central San Salvador & Ruta de las Flores',
        number: '+503 2511-8302 / +503 2511-8300',
        note: 'Asistencia bilingüe 24/7 para turistas internacionales en carreteras y centros históricos',
      },
      {
        id: 'em_wc2',
        label: 'Avis SAL',
        number: '',
        note: '',
      },
      {
        id: 'em_wc3',
        label: 'A',
        number: '911',
        note: '',
      },
    ],
    bases: base.bases.map((b, idx) =>
      idx === 0
        ? {
            ...b,
            title: 'Residencial Boutique Mirador Panorámico Volcán de San Salvador & San Benito',
            area: 'Colonia San Benito / Antiguo Cuscatlán / Boulevard del Hipódromo',
            hotel: 'Hotel Boutique & Apartamentos Ejecutivos La Cumbre del Volcán San Salvador',
            conf: 'CONF-2027-ELSALVADOR-AVIS-AIRBNB-99887766554433221100XYZ',
            address:
              'https://maps.google.com/maps?q=Boulevard+del+Hipodromo+Colonia+San+Benito+Antiguo+Cuscatlan+San+Salvador+El+Salvador',
          }
        : b
    ),
    itinerary: base.itinerary.map((d) => {
      if (d.day === 1) {
        return {
          ...d,
          title: 'Llegada Internacional, Recogida Avis & Cena Tradicional en Antiguo Cuscatlán',
          overnight: 'Colonia San Benito / Antiguo Cuscatlán',
          driving: '~2 hrs 45 mins (Los Chorros detour)',
          travelers: '2 Adults + Extra Luggage',
          stops: [
            {
              id: 'wc_st1',
              time: '04:30 PM – 06:45 PM',
              drive: '~1 hr 15 min via Autopista Comalapa',
              tag: 'International Flight & Car Rental',
              title:
                'Restaurante Mirador Panorámico Volcán de San Salvador & Pupusería Tradicional La Cumbre de Antiguo Cuscatlán',
              notes:
                '• Confirmation link: https://reservations.example-salvador-hospitality-group.com/booking/AVIS-SV-2027-998877665544332211\n• Watch for unpainted túmulos on Calle Principal near Colonia San Benito.',
              gmaps: 'San Benito, San Salvador',
              waze: 'San Benito, San Salvador',
              done: false,
            },
          ],
        };
      }
      if (d.day === 2) {
        return {
          ...d,
          stops: [],
          planB: [],
        };
      }
      return d;
    }),
  };
}

export function getEmptyState(): TripState {
  const base = getDefaultState();
  return {
    ...base,
    emergency: [],
    bases: [],
    route: [],
    itinerary: base.itinerary.map((d) => ({ ...d, stops: [], planB: [] })),
    lists: {
      pretrip: [],
      places: [],
      eat: [],
      foods: [],
      malls: [],
    },
  };
}

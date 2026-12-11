import { findPlace, type Place } from '../../shared/locations.js';
import { queryWords, type Intent, type SortMode } from '../../shared/types.js';

export interface ParsedQuery {
  intent: Intent;
  /** For stays: apartments only, hotels only, or both (generic "vacation"). */
  stayType: 'rental' | 'hotel' | 'any';
  place: Place | null;
  maxPrice: number | null;
  sort: SortMode;
  /** Meaningful words left after removing place, price, intent, filler and sort words. */
  rest: string[];
}

// Word stems (prefix match, lower-case). Georgian words take case endings, hence stems.
const RENTAL = ['ბინ', 'აპარტამენტ', 'კოტეჯ', 'აგარაკ', 'ვილა', 'სახლ', 'apartment', 'apart', 'flat', 'villa', 'cottage', 'house', 'квартир', 'апартамент'];
const HOTEL = ['სასტუმრ', 'ჰოსტელ', 'მოტელ', 'გესტჰაუს', 'hotel', 'hostel', 'motel', 'guesthouse', 'отел', 'гостиниц', 'хостел'];
const VACATION = ['დასვენ', 'დასასვენ', 'შვებულ', 'არდადეგ', 'ზღვა', 'ზღვის', 'ზღვაზე', 'ღამისთევ', 'დაბინავ', 'vacation', 'holiday', 'getaway', 'stay', 'отдых', 'отпуск'];
const CAR = ['მანქან', 'ავტომობილ', 'ავტომანქან', 'ჯიპ', 'car', 'cars', 'jeep', 'suv', 'машин', 'автомобил'];
const RENT = ['ქირა', 'ქირაობ', 'ქირავდ', 'გაქირავ', 'დაქირავ', 'rent', 'rental', 'аренд', 'прокат', 'снять'];
const CHEAP = ['იაფ', 'ეკონომ', 'ბიუჯეტ', 'დაბალ', 'ხელმისაწვდომ', 'cheap', 'budget', 'affordable', 'econom', 'low', 'дешев', 'недорог', 'бюджет'];
const LUXURY = ['ლუქს', 'ძვირ', 'პრემიუმ', 'ელიტ', 'მდიდრულ', 'luxury', 'premium', 'lux', 'elite', 'люкс', 'премиум'];
/** Filler words: they carry no search meaning. Exact match. */
const STOP = new Set([
  'მინდა', 'მინდ', 'გვინდა', 'ვეძებ', 'ვეძებთ', 'მჭირდება', 'გვჭირდება', 'მაინტერესებს', 'მოძებნე', 'მაჩვენე', 'რომ', 'და', 'ან', 'თუ',
  'ერთი', 'ერთ', 'სადმე', 'რამე', 'რაიმე', 'კარგი', 'კარგ', 'ძალიან', 'ცოტა', 'ჩემთვის', 'ჩვენთვის', 'ორი', 'ორ', 'ფასად', 'ფასი', 'ფასით',
  'ლარად', 'ლარი', 'ლარამდე', 'დღეში', 'ღამეში', 'დღე', 'ღამე', 'მდე', 'i', 'we', 'want', 'need', 'looking', 'look', 'for', 'a', 'an',
  'the', 'in', 'to', 'at', 'some', 'me', 'please', 'find', 'show', 'with', 'and', 'or', 'per', 'day', 'night', 'gel', 'lari', 'хочу',
  'нужна', 'нужен', 'нужно', 'ищу', 'в', 'на', 'и', 'для',
]);

const has = (w: string, stems: string[]) => stems.some((s) => w.startsWith(s));

export function parseQuery(query: string): ParsedQuery {
  const words = queryWords(query.replace(/[?!.,;:()]/g, ' '));
  const found = findPlace(words);
  let maxPrice: number | null = null;
  let intent: Intent = 'places';
  let stayType: ParsedQuery['stayType'] | null = null;
  let vacation = false;
  let sort: SortMode = null;
  const rest: string[] = [];

  for (const raw of words) {
    const w = raw.toLocaleLowerCase();
    // "80", "80₾", "80ლ", "80ლარამდე", "80-მდე"
    const price = /^(\d{2,5})(₾|ლ|ლარ\S*|gel|lari|-?მდე)?$/i.exec(w);
    if (price) {
      if (maxPrice === null) maxPrice = Number(price[1]);
      continue;
    }
    if (found && raw === found.word) continue;
    if (STOP.has(w)) continue;
    if (has(w, CAR)) {
      intent = 'cars';
      continue;
    }
    if (has(w, RENTAL)) {
      stayType = stayType === 'hotel' ? 'any' : 'rental';
      continue;
    }
    if (has(w, HOTEL)) {
      stayType = stayType === 'rental' ? 'any' : 'hotel';
      continue;
    }
    if (has(w, VACATION)) {
      vacation = true;
      continue;
    }
    if (has(w, CHEAP)) {
      sort = 'cheap';
      continue;
    }
    if (has(w, LUXURY)) {
      sort = 'luxury';
      continue;
    }
    if (has(w, RENT)) continue; // "rent" only qualifies another word
    rest.push(raw);
  }

  // Only a place / price / "cheap" with nothing else to look for (e.g. "ბათუმი", "ბათუმი იაფად")
  // → the visitor most likely needs somewhere to stay.
  const nothingElse = rest.length === 0 && intent === 'places';
  if (intent !== 'cars' && (stayType || vacation || nothingElse)) {
    intent = 'stays';
    stayType ??= 'any';
  }
  return { intent, stayType: stayType ?? 'any', place: found?.place ?? null, maxPrice, sort, rest };
}

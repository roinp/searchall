/**
 * Georgian destinations. `en` is the name sent to search providers; `ka` is shown
 * to users; lat/lng (approximate centre) focus map searches on the place.
 */
export interface Place {
  ka: string;
  en: string;
  region: string;
  lat: number;
  lng: number;
}

export const PLACES: Place[] = [
  { ka: 'თბილისი', en: 'Tbilisi', region: 'თბილისი', lat: 41.7151, lng: 44.8271 },
  { ka: 'ბათუმი', en: 'Batumi', region: 'აჭარა', lat: 41.6168, lng: 41.6367 },
  { ka: 'ქუთაისი', en: 'Kutaisi', region: 'იმერეთი', lat: 42.2679, lng: 42.6946 },
  { ka: 'გუდაური', en: 'Gudauri', region: 'მცხეთა-მთიანეთი', lat: 42.4777, lng: 44.4786 },
  { ka: 'ბაკურიანი', en: 'Bakuriani', region: 'სამცხე-ჯავახეთი', lat: 41.7497, lng: 43.5317 },
  { ka: 'ბორჯომი', en: 'Borjomi', region: 'სამცხე-ჯავახეთი', lat: 41.8426, lng: 43.3908 },
  { ka: 'მესტია', en: 'Mestia', region: 'სვანეთი', lat: 43.0455, lng: 42.727 },
  { ka: 'უშგული', en: 'Ushguli', region: 'სვანეთი', lat: 42.9167, lng: 43.0142 },
  { ka: 'სტეფანწმინდა', en: 'Stepantsminda', region: 'მცხეთა-მთიანეთი', lat: 42.6569, lng: 44.6433 },
  { ka: 'ყაზბეგი', en: 'Kazbegi', region: 'მცხეთა-მთიანეთი', lat: 42.6569, lng: 44.6433 },
  { ka: 'სიღნაღი', en: 'Sighnaghi', region: 'კახეთი', lat: 41.6196, lng: 45.922 },
  { ka: 'თელავი', en: 'Telavi', region: 'კახეთი', lat: 41.9198, lng: 45.4731 },
  { ka: 'ყვარელი', en: 'Kvareli', region: 'კახეთი', lat: 41.9472, lng: 45.8136 },
  { ka: 'ლაგოდეხი', en: 'Lagodekhi', region: 'კახეთი', lat: 41.8267, lng: 46.2767 },
  { ka: 'კახეთი', en: 'Kakheti', region: 'კახეთი', lat: 41.85, lng: 45.6 },
  { ka: 'მცხეთა', en: 'Mtskheta', region: 'მცხეთა-მთიანეთი', lat: 41.8454, lng: 44.7208 },
  { ka: 'ანანური', en: 'Ananuri', region: 'მცხეთა-მთიანეთი', lat: 42.1638, lng: 44.7031 },
  { ka: 'პასანაური', en: 'Pasanauri', region: 'მცხეთა-მთიანეთი', lat: 42.3497, lng: 44.6889 },
  { ka: 'ქობულეთი', en: 'Kobuleti', region: 'აჭარა', lat: 41.8214, lng: 41.7792 },
  { ka: 'ციხისძირი', en: 'Tsikhisdziri', region: 'აჭარა', lat: 41.7631, lng: 41.7547 },
  { ka: 'ჩაქვი', en: 'Chakvi', region: 'აჭარა', lat: 41.7192, lng: 41.7319 },
  { ka: 'მახინჯაური', en: 'Makhinjauri', region: 'აჭარა', lat: 41.6739, lng: 41.6969 },
  { ka: 'გონიო', en: 'Gonio', region: 'აჭარა', lat: 41.5683, lng: 41.5717 },
  { ka: 'კვარიათი', en: 'Kvariati', region: 'აჭარა', lat: 41.5481, lng: 41.5622 },
  { ka: 'სარფი', en: 'Sarpi', region: 'აჭარა', lat: 41.5222, lng: 41.5478 },
  { ka: 'ხულო', en: 'Khulo', region: 'აჭარა', lat: 41.6453, lng: 42.3044 },
  { ka: 'ბეშუმი', en: 'Beshumi', region: 'აჭარა', lat: 41.5603, lng: 42.4625 },
  { ka: 'ურეკი', en: 'Ureki', region: 'გურია', lat: 41.9958, lng: 41.7764 },
  { ka: 'შეკვეთილი', en: 'Shekvetili', region: 'გურია', lat: 41.9264, lng: 41.7742 },
  { ka: 'ბახმარო', en: 'Bakhmaro', region: 'გურია', lat: 41.8508, lng: 42.3233 },
  { ka: 'ფოთი', en: 'Poti', region: 'სამეგრელო', lat: 42.1462, lng: 41.6717 },
  { ka: 'ზუგდიდი', en: 'Zugdidi', region: 'სამეგრელო', lat: 42.5088, lng: 41.8709 },
  { ka: 'ანაკლია', en: 'Anaklia', region: 'სამეგრელო', lat: 42.3956, lng: 41.5622 },
  { ka: 'მარტვილი', en: 'Martvili', region: 'სამეგრელო', lat: 42.4142, lng: 42.3786 },
  { ka: 'წყალტუბო', en: 'Tskaltubo', region: 'იმერეთი', lat: 42.3256, lng: 42.6 },
  { ka: 'საირმე', en: 'Sairme', region: 'იმერეთი', lat: 41.905, lng: 42.7442 },
  { ka: 'ამბროლაური', en: 'Ambrolauri', region: 'რაჭა', lat: 42.5208, lng: 43.1625 },
  { ka: 'ონი', en: 'Oni', region: 'რაჭა', lat: 42.5794, lng: 43.4425 },
  { ka: 'შოვი', en: 'Shovi', region: 'რაჭა', lat: 42.7044, lng: 43.6858 },
  { ka: 'ლენტეხი', en: 'Lentekhi', region: 'ქვემო სვანეთი', lat: 42.7894, lng: 42.7247 },
  { ka: 'ახალციხე', en: 'Akhaltsikhe', region: 'სამცხე-ჯავახეთი', lat: 41.639, lng: 42.9826 },
  { ka: 'აბასთუმანი', en: 'Abastumani', region: 'სამცხე-ჯავახეთი', lat: 41.755, lng: 42.8297 },
  { ka: 'ვარძია', en: 'Vardzia', region: 'სამცხე-ჯავახეთი', lat: 41.3811, lng: 43.2847 },
  { ka: 'წაღვერი', en: 'Tsagveri', region: 'სამცხე-ჯავახეთი', lat: 41.8044, lng: 43.4836 },
  { ka: 'გორი', en: 'Gori', region: 'შიდა ქართლი', lat: 41.9847, lng: 44.1161 },
  { ka: 'რუსთავი', en: 'Rustavi', region: 'ქვემო ქართლი', lat: 41.5495, lng: 44.993 },
  { ka: 'მანგლისი', en: 'Manglisi', region: 'ქვემო ქართლი', lat: 41.6969, lng: 44.3792 },
  { ka: 'წალკა', en: 'Tsalka', region: 'ქვემო ქართლი', lat: 41.5958, lng: 44.0886 },
  { ka: 'კოჯორი', en: 'Kojori', region: 'თბილისი', lat: 41.66, lng: 44.7056 },
  { ka: 'შატილი', en: 'Shatili', region: 'მცხეთა-მთიანეთი', lat: 42.6597, lng: 45.1592 },
  { ka: 'ომალო', en: 'Omalo', region: 'თუშეთი', lat: 42.3742, lng: 45.6328 },
];

const norm = (s: string) => s.toLocaleLowerCase().trim();

/** Georgian case endings: "ბათუმში" → "ბათუმი", "თბილისიდან" → "თბილისი". */
const SUFFIXES = ['იდან', 'ამდე', 'ისკენ', 'ში', 'ზე', 'თან', 'ის', 'ით', 'დან', 'ს'];

function candidates(word: string): string[] {
  const w = norm(word);
  const out = [w];
  for (const s of SUFFIXES) {
    if (w.length > s.length + 2 && w.endsWith(s)) {
      const stem = w.slice(0, -s.length);
      out.push(stem, stem + 'ი');
    }
  }
  return out;
}

/** Finds a known place among the query words (Georgian with case endings, or English). */
export function findPlace(words: string[]): { place: Place; word: string } | null {
  for (const word of words) {
    const cands = candidates(word);
    const hit = PLACES.find((p) => cands.includes(norm(p.ka)) || cands.includes(norm(p.en)));
    if (hit) return { place: hit, word };
  }
  return null;
}

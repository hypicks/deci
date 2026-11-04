export type GooglePlacePhotoAttribution = {
  displayName?: string;
  uri?: string;
  photoUri?: string;
};

export type GooglePlacePhoto = {
  name: string;
  widthPx?: number;
  heightPx?: number;
  authorAttributions: GooglePlacePhotoAttribution[];
  googleMapsUri?: string;
  flagContentUri?: string;
};

export type GoogleBusinessStatus =
  | "BUSINESS_STATUS_UNSPECIFIED"
  | "OPERATIONAL"
  | "CLOSED_TEMPORARILY"
  | "CLOSED_PERMANENTLY"
  | "FUTURE_OPENING";

export type PlaceSearchInput = {
  latitude: number;
  longitude: number;
  radiusMeters?: number;
  includedTypes?: string[];
  maxResults?: number;
  rankPreference?: "DISTANCE" | "POPULARITY";
};

export type RestaurantSearchInput = {
  latitude: number;
  longitude: number;
  radiusMeters: number;
  priceLevels: string[];
  newOnly?: boolean;
  maxResults?: number;
};

export type FreeFoodSearchInput = {
  latitude: number;
  longitude: number;
  radiusMeters: number;
  maxResults?: number;
};

export type GooglePlace = {
  id: string;
  name: string;

  formattedAddress?: string;

  primaryType?: string;
  types: string[];

  latitude?: number;
  longitude?: number;

  rating?: number;
  userRatingCount?: number;

  priceLevel?: string;

  businessStatus?: GoogleBusinessStatus;

  openNow?: boolean;
  nextCloseTime?: string;
  nextOpenTime?: string;

  googleMapsUri?: string;
  websiteUri?: string;

  photos: GooglePlacePhoto[];
};

type GooglePlaceResponse = {
  id?: string;

  displayName?: {
    text?: string;
  };

  formattedAddress?: string;

  primaryType?: string;
  types?: string[];

  location?: {
    latitude?: number;
    longitude?: number;
  };

  rating?: number;
  userRatingCount?: number;

  priceLevel?: string;

  businessStatus?: GoogleBusinessStatus;

  currentOpeningHours?: {
    openNow?: boolean;
    nextCloseTime?: string;
    nextOpenTime?: string;
  };

  googleMapsUri?: string;
  websiteUri?: string;

  photos?: {
    name?: string;
    widthPx?: number;
    heightPx?: number;

    authorAttributions?: {
      displayName?: string;
      uri?: string;
      photoUri?: string;
    }[];

    googleMapsUri?: string;
    flagContentUri?: string;
  }[];
};

type PlacesResponse = {
  places?: GooglePlaceResponse[];
};

const GOOGLE_NEARBY_URL =
  "https://places.googleapis.com/v1/places:searchNearby";

const GOOGLE_TEXT_SEARCH_URL =
  "https://places.googleapis.com/v1/places:searchText";

const FIELD_MASK = [
  "places.id",
  "places.displayName",
  "places.formattedAddress",
  "places.primaryType",
  "places.types",
  "places.location",
  "places.rating",
  "places.userRatingCount",
  "places.priceLevel",
  "places.businessStatus",
  "places.currentOpeningHours",
  "places.googleMapsUri",
  "places.websiteUri",
  "places.photos",
].join(",");

function getApiKey(): string {
  const apiKey =
    process.env.EXPO_PUBLIC_GOOGLE_PLACES_API_KEY;

  if (!apiKey) {
    throw new Error(
      "Missing EXPO_PUBLIC_GOOGLE_PLACES_API_KEY in .env"
    );
  }

  return apiKey;
}

function normalizePlace(
  place: GooglePlaceResponse
): GooglePlace | null {
  const id = place.id;
  const name = place.displayName?.text;

  if (!id || !name) {
    return null;
  }

  const photos: GooglePlacePhoto[] =
    (place.photos ?? []).flatMap((photo) => {
      if (!photo.name) {
        return [];
      }

      return [
        {
          name: photo.name,
          widthPx: photo.widthPx,
          heightPx: photo.heightPx,
          authorAttributions:
            photo.authorAttributions ?? [],
          googleMapsUri: photo.googleMapsUri,
          flagContentUri: photo.flagContentUri,
        },
      ];
    });

  return {
    id,
    name,

    formattedAddress: place.formattedAddress,

    primaryType: place.primaryType,
    types: place.types ?? [],

    latitude: place.location?.latitude,
    longitude: place.location?.longitude,

    rating: place.rating,
    userRatingCount: place.userRatingCount,

    priceLevel: place.priceLevel,

    businessStatus: place.businessStatus,

    openNow: place.currentOpeningHours?.openNow,
    nextCloseTime:
      place.currentOpeningHours?.nextCloseTime,
    nextOpenTime:
      place.currentOpeningHours?.nextOpenTime,

    googleMapsUri: place.googleMapsUri,
    websiteUri: place.websiteUri,

    photos,
  };
}

function normalizePlaces(
  data: PlacesResponse
): GooglePlace[] {
  return (data.places ?? [])
    .map(normalizePlace)
    .filter(
      (place): place is GooglePlace =>
        place !== null
    );
}

/*
 * PHOTO SELECTION
 *
 * We randomize among the strongest
 * portrait-friendly Google photos.
 */

function getPhotoFitScore(
  photo: GooglePlacePhoto,
  targetAspectRatio = 9 / 19.5
): number {
  const width = photo.widthPx;
  const height = photo.heightPx;

  if (
    !width ||
    !height ||
    width <= 0 ||
    height <= 0
  ) {
    return 0;
  }

  const aspectRatio = width / height;

  const visibleFraction =
    aspectRatio > targetAspectRatio
      ? targetAspectRatio / aspectRatio
      : aspectRatio / targetAspectRatio;

  let score = visibleFraction * 100;

  if (aspectRatio < 0.9) {
    score += 22;
  }

  if (
    aspectRatio >= 0.9 &&
    aspectRatio <= 1.15
  ) {
    score += 4;
  }

  if (aspectRatio > 1.15) {
    score -= 25;
  }

  if (aspectRatio > 1.5) {
    score -= 35;
  }

  const megapixels =
    (width * height) / 1_000_000;

  score +=
    Math.min(megapixels, 12) * 1.5;

  if (height >= 1600) {
    score += 8;
  }

  if (width >= 1000) {
    score += 4;
  }

  return score;
}

export function chooseBestPlacePhoto(
  photos: GooglePlacePhoto[]
): GooglePlacePhoto | undefined {
  if (photos.length === 0) {
    return undefined;
  }

  const ranked = [...photos].sort(
    (a, b) =>
      getPhotoFitScore(b) -
      getPhotoFitScore(a)
  );

  const topCandidates = ranked.slice(
    0,
    Math.min(4, ranked.length)
  );

  const bestScore =
    getPhotoFitScore(ranked[0]);

  const strongCandidates =
    topCandidates.filter(
      (photo) =>
        getPhotoFitScore(photo) >=
        bestScore - 25
    );

  const randomPool =
    strongCandidates.length > 0
      ? strongCandidates
      : [ranked[0]];

  const selected =
    randomPool[
      Math.floor(
        Math.random() *
          randomPool.length
      )
    ];

  console.log(
    "Deci photo selected:",
    {
      width: selected.widthPx,
      height: selected.heightPx,
      candidateCount:
        randomPool.length,
    }
  );

  return selected;
}

export function getPlacePhotoUrl(
  photoName: string,
  maxWidthPx = 1600,
  maxHeightPx = 2800
): string {
  const apiKey = getApiKey();

  const safeWidth = Math.min(
    Math.max(maxWidthPx, 1),
    4800
  );

  const safeHeight = Math.min(
    Math.max(maxHeightPx, 1),
    4800
  );

  return (
    `https://places.googleapis.com/v1/${photoName}/media` +
    `?maxWidthPx=${safeWidth}` +
    `&maxHeightPx=${safeHeight}` +
    `&key=${encodeURIComponent(apiKey)}`
  );
}

/*
 * GENERIC TEXT SEARCH
 */

async function runTextSearch({
  textQuery,
  latitude,
  longitude,
  radiusMeters,
  priceLevels,
  includedType,
  strictTypeFiltering = false,
  openNow,
  maxResults = 20,
}: {
  textQuery: string;

  latitude: number;
  longitude: number;

  radiusMeters: number;

  priceLevels?: string[];

  includedType?: string;

  strictTypeFiltering?: boolean;

  openNow?: boolean;

  maxResults?: number;
}): Promise<GooglePlace[]> {
  const apiKey = getApiKey();

  const safeRadius = Math.min(
    Math.max(radiusMeters, 100),
    50000
  );

  const safeMaxResults = Math.min(
    Math.max(maxResults, 1),
    20
  );

  const body = {
    textQuery,

    pageSize: safeMaxResults,

    rankPreference: "RELEVANCE",

    includedType,

    strictTypeFiltering:
      includedType
        ? strictTypeFiltering
        : undefined,

    openNow,

    priceLevels:
      priceLevels &&
      priceLevels.length > 0
        ? priceLevels
        : undefined,

    locationBias: {
      circle: {
        center: {
          latitude,
          longitude,
        },

        radius: safeRadius,
      },
    },
  };

  const response = await fetch(
    GOOGLE_TEXT_SEARCH_URL,
    {
      method: "POST",

      headers: {
        "Content-Type":
          "application/json",

        "X-Goog-Api-Key":
          apiKey,

        "X-Goog-FieldMask":
          FIELD_MASK,
      },

      body: JSON.stringify(body),
    }
  );

  if (!response.ok) {
    const errorText =
      await response.text();

    console.error(
      "Google Text Search error:",
      response.status,
      errorText
    );

    throw new Error(
      `Google Text Search failed: ${response.status}`
    );
  }

  const data =
    (await response.json()) as PlacesResponse;

  return normalizePlaces(data);
}

/*
 * PAID RESTAURANTS
 *
 * Exact Google price bucket.
 */

export async function searchRestaurantsByPrice({
  latitude,
  longitude,
  radiusMeters,
  priceLevels,
  newOnly = false,
  maxResults = 20,
}: RestaurantSearchInput): Promise<
  GooglePlace[]
> {
  const places =
    await runTextSearch({
      textQuery: newOnly
        ? "new restaurants"
        : "restaurants",

      latitude,
      longitude,

      radiusMeters,

      priceLevels,

      includedType: "restaurant",
      strictTypeFiltering: true,

      /*
       * Paid restaurant recommendations
       * must be usable right now.
       */
      openNow: true,

      maxResults,
    });

  console.log(
    newOnly
      ? "Google NEW restaurants:"
      : "Google restaurants:",
    places.map((place) => ({
      name: place.name,
      price: place.priceLevel,
      rating: place.rating,
      open: place.openNow,
      closes: place.nextCloseTime,
    }))
  );

  return places;
}

/*
 * FREE FOOD
 *
 * Still a prototype discovery path.
 * Google Places is not a true events feed.
 */

const FREE_FOOD_QUERIES = [
  "free food event",
  "free tasting",
  "grand opening free food",
  "free food festival",
];

const ASSISTANCE_TERMS = [
  "food bank",
  "food pantry",
  "soup kitchen",
  "homeless shelter",
  "emergency food",
  "meal program",
  "meals on wheels",
];

function looksLikeAssistanceService(
  place: GooglePlace
): boolean {
  const name =
    place.name.toLowerCase();

  return ASSISTANCE_TERMS.some(
    (term) => name.includes(term)
  );
}

function shuffleStrings(
  values: string[]
): string[] {
  const shuffled = [...values];

  for (
    let index =
      shuffled.length - 1;
    index > 0;
    index--
  ) {
    const randomIndex =
      Math.floor(
        Math.random() *
          (index + 1)
      );

    [
      shuffled[index],
      shuffled[randomIndex],
    ] = [
      shuffled[randomIndex],
      shuffled[index],
    ];
  }

  return shuffled;
}

export async function searchFreeFoodOpportunities({
  latitude,
  longitude,
  radiusMeters,
  maxResults = 20,
}: FreeFoodSearchInput): Promise<
  GooglePlace[]
> {
  const queries =
    shuffleStrings(
      FREE_FOOD_QUERIES
    );

  const uniquePlaces =
    new Map<string, GooglePlace>();

  for (
    let index = 0;
    index < 2;
    index++
  ) {
    const query =
      queries[index];

    console.log(
      "Deci Free Food query:",
      query
    );

    const results =
      await runTextSearch({
        textQuery: query,

        latitude,
        longitude,

        radiusMeters,

        maxResults:
          Math.min(
            maxResults,
            12
          ),
      });

    results
      .filter(
        (place) =>
          !looksLikeAssistanceService(
            place
          )
      )
      .forEach((place) => {
        uniquePlaces.set(
          place.id,
          place
        );
      });

    if (
      uniquePlaces.size >= 6
    ) {
      break;
    }
  }

  return Array.from(
    uniquePlaces.values()
  );
}

/*
 * GENERAL NEARBY SEARCH
 */

export async function searchNearbyPlaces({
  latitude,
  longitude,
  radiusMeters = 5000,
  includedTypes = ["restaurant"],
  maxResults = 10,
  rankPreference = "DISTANCE",
}: PlaceSearchInput): Promise<
  GooglePlace[]
> {
  const apiKey = getApiKey();

  const safeRadius = Math.min(
    Math.max(radiusMeters, 100),
    50000
  );

  const safeMaxResults = Math.min(
    Math.max(maxResults, 1),
    20
  );

  const response = await fetch(
    GOOGLE_NEARBY_URL,
    {
      method: "POST",

      headers: {
        "Content-Type":
          "application/json",

        "X-Goog-Api-Key":
          apiKey,

        "X-Goog-FieldMask":
          FIELD_MASK,
      },

      body: JSON.stringify({
        includedPrimaryTypes:
          includedTypes,

        maxResultCount:
          safeMaxResults,

        rankPreference,

        locationRestriction: {
          circle: {
            center: {
              latitude,
              longitude,
            },

            radius:
              safeRadius,
          },
        },
      }),
    }
  );

  if (!response.ok) {
    const errorText =
      await response.text();

    console.error(
      "Google Nearby error:",
      response.status,
      errorText
    );

    throw new Error(
      `Google Nearby request failed: ${response.status}`
    );
  }

  const data =
    (await response.json()) as PlacesResponse;

  return normalizePlaces(data);
}
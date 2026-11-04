import type {
  EnvironmentContext,
} from "./environment";

import {
  searchFreeFoodOpportunities,
  searchNearbyPlaces,
  searchRestaurantsByPrice,

  type GooglePlace,
  type GooglePlacePhoto,
} from "./places";

type WeatherMood =
  EnvironmentContext["weather"];

export type WhoOption =
  | "Solo"
  | "Couple"
  | "Friends"
  | "Family";

export type TimeOption =
  | "1–2 hours"
  | "Half day"
  | "Full day";

export type BudgetOption =
  | "Free"
  | "$"
  | "$$"
  | "$$$";

export type MoodOption =
  | "Food"
  | "Explore"
  | "Relax"
  | "Active"
  | "Surprise me";

export type RadiusOption =
  | 5
  | 15
  | 30;

export type RecommendationContext = {
  who: WhoOption;
  time: TimeOption;
  budget: BudgetOption;
  mood: MoodOption;

  radiusMiles:
    RadiusOption;

  latitude: number;
  longitude: number;

  weather:
    WeatherMood;

  temperatureC?:
    number;
};

export type RecommendationCandidate = {
  id: string;
  name: string;

  rating?: number;
  userRatingCount?: number;

  priceLevel?: string;

  businessStatus?: GooglePlace["businessStatus"];

  openNow?: boolean;

  nextCloseTime?: string;
  nextOpenTime?: string;

  primaryType?: string;
  types: string[];

  formattedAddress?: string;

  latitude?: number;
  longitude?: number;

  googleMapsUri?: string;
  websiteUri?: string;

  photos: GooglePlacePhoto[];

  distanceMeters?: number;
  distanceMiles?: number;

  expectedDurationMin:
    number;

  expectedDurationMax:
    number;

  score: number;
};

export type RecommendationStopRole =
  | "Eat"
  | "Explore"
  | "Coffee / dessert"
  | "Free food";

export type RecommendationStop =
  RecommendationCandidate & {
    role:
      RecommendationStopRole;
  };

export type RecommendationPlan = {
  kind:
    | "single"
    | "itinerary";

  title: string;

  expectedDurationMin:
    number;

  expectedDurationMax:
    number;

  hero:
    RecommendationCandidate;

  stops:
    RecommendationStop[];
};

type DurationEstimate = {
  min: number;
  max: number;
};

type SearchPlan = {
  includedTypes:
    string[];
};

const TRANSITION_MINUTES =
  15;

function milesToMeters(
  miles: number
): number {
  return (
    miles *
    1609.344
  );
}

function metersToMiles(
  meters: number
): number {
  return (
    meters /
    1609.344
  );
}

/*
 * FOOD PRICE BUCKETS
 *
 * Exact buckets.
 *
 * $ does not leak into $$.
 * $$ does not leak into $$$.
 */

function getExactFoodPriceLevels(
  budget: BudgetOption
): string[] {
  switch (
    budget
  ) {
    case "Free":
      return [];

    case "$":
      return [
        "PRICE_LEVEL_INEXPENSIVE",
      ];

    case "$$":
      return [
        "PRICE_LEVEL_MODERATE",
      ];

    case "$$$":
      return [
        "PRICE_LEVEL_EXPENSIVE",
        "PRICE_LEVEL_VERY_EXPENSIVE",
      ];
  }
}

function matchesExactFoodBudget(
  place: GooglePlace,
  budget: BudgetOption
): boolean {
  if (
    budget === "Free"
  ) {
    return true;
  }

  if (
    !place.priceLevel
  ) {
    return false;
  }

  return (
    getExactFoodPriceLevels(
      budget
    ).includes(
      place.priceLevel
    )
  );
}

/*
 * NORMAL NON-FOOD BUDGET
 *
 * Keep this more forgiving because
 * Google price coverage for activities
 * is much less consistent.
 */

function fitsNonFoodBudget(
  place: GooglePlace,
  budget: BudgetOption
): boolean {
  const price =
    place.priceLevel;

  if (
    budget === "Free"
  ) {
    return (
      !price ||
      price ===
        "PRICE_LEVEL_FREE"
    );
  }

  if (
    !price
  ) {
    return true;
  }

  const priceRank:
    Record<
      string,
      number
    > = {
      PRICE_LEVEL_FREE:
        0,

      PRICE_LEVEL_INEXPENSIVE:
        1,

      PRICE_LEVEL_MODERATE:
        2,

      PRICE_LEVEL_EXPENSIVE:
        3,

      PRICE_LEVEL_VERY_EXPENSIVE:
        4,
    };

  const maxRank:
    Record<
      Exclude<
        BudgetOption,
        "Free"
      >,
      number
    > = {
      "$":
        1,

      "$$":
        2,

      "$$$":
        4,
    };

  const rank =
    priceRank[
      price
    ];

  if (
    rank === undefined
  ) {
    return true;
  }

  return (
    rank <=
    maxRank[
      budget
    ]
  );
}

/*
 * EXPECTED DURATION
 */

function getExpectedFoodDuration(
  place: GooglePlace,
  budget: BudgetOption
): DurationEstimate {
  const type =
    place.primaryType ??
    "";

  if (
    type ===
      "fast_food_restaurant" ||
    type ===
      "coffee_shop"
  ) {
    return {
      min: 30,
      max: 45,
    };
  }

  if (
    type === "cafe" ||
    type === "bakery"
  ) {
    return {
      min: 30,
      max: 60,
    };
  }

  /*
   * This is a Deci estimate.
   *
   * It gives fine dining enough room
   * to occasionally satisfy a Half-day
   * request as one long experience.
   *
   * Later AI/menu data can make this
   * much smarter.
   */
  if (
    type ===
      "fine_dining_restaurant" &&
    budget === "$$$"
  ) {
    return {
      min: 150,
      max: 210,
    };
  }

  if (
    budget === "Free"
  ) {
    return {
      min: 30,
      max: 90,
    };
  }

  if (
    budget === "$"
  ) {
    return {
      min: 45,
      max: 75,
    };
  }

  if (
    budget === "$$"
  ) {
    return {
      min: 60,
      max: 90,
    };
  }

  return {
    min: 90,
    max: 120,
  };
}

function getExpectedDuration(
  place: GooglePlace,
  context: RecommendationContext
): DurationEstimate {
  if (
    context.mood ===
    "Food"
  ) {
    return (
      getExpectedFoodDuration(
        place,
        context.budget
      )
    );
  }

  if (
    context.time ===
    "1–2 hours"
  ) {
    return {
      min: 60,
      max: 120,
    };
  }

  if (
    context.time ===
    "Half day"
  ) {
    return {
      min: 120,
      max: 240,
    };
  }

  return {
    min: 240,
    max: 480,
  };
}

/*
 * BUSINESS / HOURS
 */

function isOperational(
  place: GooglePlace
): boolean {
  if (
    !place.businessStatus
  ) {
    return true;
  }

  return (
    place.businessStatus ===
      "OPERATIONAL" ||
    place.businessStatus ===
      "BUSINESS_STATUS_UNSPECIFIED"
  );
}

function canFinishBeforeClosing(
  place: GooglePlace,
  duration:
    DurationEstimate,
  startOffsetMinutes = 0
): boolean {
  if (
    place.openNow ===
    false
  ) {
    return false;
  }

  if (
    !place.nextCloseTime
  ) {
    return true;
  }

  const closeTimestamp =
    Date.parse(
      place.nextCloseTime
    );

  if (
    !Number.isFinite(
      closeTimestamp
    )
  ) {
    return true;
  }

  const minutesRemaining =
    (
      closeTimestamp -
      Date.now()
    ) /
    60000;

  return (
    minutesRemaining >=
    startOffsetMinutes +
      duration.min
  );
}

/*
 * DISTANCE
 */

function degreesToRadians(
  degrees: number
): number {
  return (
    degrees *
    (
      Math.PI /
      180
    )
  );
}

function calculateDistanceMeters(
  latitude1: number,
  longitude1: number,
  latitude2: number,
  longitude2: number
): number {
  const earthRadiusMeters =
    6371000;

  const latitudeDelta =
    degreesToRadians(
      latitude2 -
      latitude1
    );

  const longitudeDelta =
    degreesToRadians(
      longitude2 -
      longitude1
    );

  const firstLatitude =
    degreesToRadians(
      latitude1
    );

  const secondLatitude =
    degreesToRadians(
      latitude2
    );

  const a =
    Math.sin(
      latitudeDelta /
      2
    ) ** 2 +
    Math.cos(
      firstLatitude
    ) *
      Math.cos(
        secondLatitude
      ) *
      Math.sin(
        longitudeDelta /
        2
      ) ** 2;

  const c =
    2 *
    Math.atan2(
      Math.sqrt(a),
      Math.sqrt(
        1 - a
      )
    );

  return (
    earthRadiusMeters *
    c
  );
}

function getPlaceDistance(
  place: GooglePlace,
  context:
    RecommendationContext
): number | undefined {
  if (
    place.latitude ===
      undefined ||
    place.longitude ===
      undefined
  ) {
    return undefined;
  }

  return (
    calculateDistanceMeters(
      context.latitude,
      context.longitude,
      place.latitude,
      place.longitude
    )
  );
}

function scoreDistance(
  distanceMeters: number,
  radiusMeters: number
): number {
  const ratio =
    distanceMeters /
    radiusMeters;

  if (
    ratio <= 0.1
  ) {
    return 25;
  }

  if (
    ratio <= 0.25
  ) {
    return 20;
  }

  if (
    ratio <= 0.5
  ) {
    return 12;
  }

  if (
    ratio <= 0.75
  ) {
    return 5;
  }

  return 0;
}

/*
 * QUALITY / WEATHER
 */

function scoreQuality(
  place: GooglePlace
): number {
  let score = 0;

  if (
    place.rating !==
    undefined
  ) {
    score +=
      Math.max(
        0,
        place.rating - 3
      ) * 10;
  }

  if (
    place.userRatingCount
  ) {
    if (
      place.userRatingCount >=
      1000
    ) {
      score += 10;
    } else if (
      place.userRatingCount >=
      300
    ) {
      score += 7;
    } else if (
      place.userRatingCount >=
      100
    ) {
      score += 4;
    }
  }

  return score;
}

function scoreOpen(
  place: GooglePlace
): number {
  if (
    place.openNow ===
    false
  ) {
    return -100;
  }

  if (
    place.openNow ===
    true
  ) {
    return 15;
  }

  return 0;
}

function scoreWeather(
  place: GooglePlace,
  weather: WeatherMood,
  temperatureC?: number
): number {
  const outdoorTypes = [
    "park",
    "city_park",
    "state_park",
    "national_park",
    "garden",
    "tourist_attraction",
    "historical_landmark",
  ];

  const isOutdoor =
    place.types.some(
      (
        type
      ) =>
        outdoorTypes.includes(
          type
        )
    );

  const badWeather =
    weather === "rain" ||
    weather === "snow" ||
    weather ===
      "thunderstorm";

  const extremeTemperature =
    temperatureC !==
      undefined &&
    (
      temperatureC <=
        2 ||
      temperatureC >=
        32
    );

  if (
    (
      badWeather ||
      extremeTemperature
    ) &&
    isOutdoor
  ) {
    return -25;
  }

  if (
    weather ===
      "clear" &&
    isOutdoor
  ) {
    return 8;
  }

  return 0;
}

function scoreCandidate(
  place: GooglePlace,
  context:
    RecommendationContext,
  radiusMeters: number,
  distanceMeters?:
    number
): number {
  let score =
    scoreQuality(
      place
    ) +
    scoreOpen(
      place
    ) +
    scoreWeather(
      place,
      context.weather,
      context.temperatureC
    );

  /*
   * Food:
   * radius is a boundary,
   * not the dominant ranking signal.
   */
  if (
    context.mood ===
    "Food"
  ) {
    return score;
  }

  if (
    distanceMeters !==
    undefined
  ) {
    score +=
      scoreDistance(
        distanceMeters,
        radiusMeters
      );
  }

  return score;
}

/*
 * SEARCH PLANS FOR NON-FOOD
 */

function getSearchPlan(
  mood: MoodOption
): SearchPlan {
  if (
    mood === "Explore"
  ) {
    return {
      includedTypes: [
        "tourist_attraction",
        "museum",
        "park",
        "historical_landmark",
      ],
    };
  }

  if (
    mood === "Relax"
  ) {
    return {
      includedTypes: [
        "spa",
        "cafe",
        "park",
      ],
    };
  }

  if (
    mood === "Active"
  ) {
    return {
      includedTypes: [
        "gym",
        "bowling_alley",
        "park",
      ],
    };
  }

  return {
    includedTypes: [
      "restaurant",
      "cafe",
      "tourist_attraction",
      "museum",
      "park",
      "spa",
      "bowling_alley",
    ],
  };
}

/*
 * RANDOMIZATION
 */

function shuffleCandidates<
  T
>(
  candidates: T[]
): T[] {
  const shuffled =
    [...candidates];

  for (
    let index =
      shuffled.length - 1;
    index > 0;
    index--
  ) {
    const randomIndex =
      Math.floor(
        Math.random() *
        (
          index +
          1
        )
      );

    [
      shuffled[index],
      shuffled[
        randomIndex
      ],
    ] = [
      shuffled[
        randomIndex
      ],
      shuffled[index],
    ];
  }

  return shuffled;
}

function isStrongPaidRestaurant(
  candidate:
    RecommendationCandidate
): boolean {
  if (
    candidate.rating ===
    undefined
  ) {
    return false;
  }

  return (
    candidate.rating >=
      4 &&
    (
      candidate.userRatingCount ??
      0
    ) >=
      15
  );
}

function isStrongFreeFoodCandidate(
  candidate:
    RecommendationCandidate
): boolean {
  if (
    candidate.rating ===
    undefined
  ) {
    return true;
  }

  return (
    candidate.rating >=
    4
  );
}

function randomizeFoodCandidates(
  candidates:
    RecommendationCandidate[],
  context:
    RecommendationContext
): RecommendationCandidate[] {
  if (
    candidates.length <=
    1
  ) {
    return candidates;
  }

  const strong =
    candidates.filter(
      (
        candidate
      ) => {
        if (
          context.budget ===
          "Free"
        ) {
          return (
            isStrongFreeFoodCandidate(
              candidate
            )
          );
        }

        return (
          isStrongPaidRestaurant(
            candidate
          )
        );
      }
    );

  const pool =
    strong.length >= 3
      ? strong
      : candidates;

  return (
    shuffleCandidates(
      pool
    )
  );
}

/*
 * BASE CANDIDATE SEARCH
 */

export async function getRecommendationCandidates(
  context:
    RecommendationContext
): Promise<
  RecommendationCandidate[]
> {
  const radiusMeters =
    milesToMeters(
      context.radiusMiles
    );

  let places:
    GooglePlace[];

  if (
    context.mood ===
    "Food"
  ) {
    if (
      context.budget ===
      "Free"
    ) {
      places =
        await searchFreeFoodOpportunities({
          latitude:
            context.latitude,

          longitude:
            context.longitude,

          radiusMeters,

          maxResults:
            20,
        });
    } else {
      places =
        await searchRestaurantsByPrice({
          latitude:
            context.latitude,

          longitude:
            context.longitude,

          radiusMeters,

          priceLevels:
            getExactFoodPriceLevels(
              context.budget
            ),

          /*
           * NEW is disabled.
           */
          newOnly:
            false,

          maxResults:
            20,
        });
    }
  } else {
    const searchPlan =
      getSearchPlan(
        context.mood
      );

    places =
      await searchNearbyPlaces({
        latitude:
          context.latitude,

        longitude:
          context.longitude,

        radiusMeters,

        includedTypes:
          searchPlan
            .includedTypes,

        maxResults:
          20,

        rankPreference:
          "DISTANCE",
      });
  }

  const operational =
    places.filter(
      isOperational
    );

  const prepared =
    operational.map(
      (
        place
      ) => {
        const distanceMeters =
          getPlaceDistance(
            place,
            context
          );

        const duration =
          getExpectedDuration(
            place,
            context
          );

        return {
          place,
          distanceMeters,
          duration,
        };
      }
    );

  const insideRadius =
    prepared.filter(
      ({
        distanceMeters,
      }) =>
        distanceMeters ===
          undefined ||
        distanceMeters <=
          radiusMeters
    );

  const budgetValid =
    insideRadius.filter(
      ({
        place,
      }) => {
        if (
          context.mood ===
          "Food"
        ) {
          return (
            matchesExactFoodBudget(
              place,
              context.budget
            )
          );
        }

        return (
          fitsNonFoodBudget(
            place,
            context.budget
          )
        );
      }
    );

  const timeValid =
    budgetValid.filter(
      ({
        place,
        duration,
      }) =>
        canFinishBeforeClosing(
          place,
          duration
        )
    );

  const candidates =
    timeValid
      .map(
        ({
          place,
          distanceMeters,
          duration,
        }): RecommendationCandidate => {
          const distanceMiles =
            distanceMeters !==
            undefined
              ? metersToMiles(
                  distanceMeters
                )
              : undefined;

          return {
            ...place,

            distanceMeters,
            distanceMiles,

            expectedDurationMin:
              duration.min,

            expectedDurationMax:
              duration.max,

            score:
              scoreCandidate(
                place,
                context,
                radiusMeters,
                distanceMeters
              ),
          };
        }
      )
      .sort(
        (
          a,
          b
        ) =>
          b.score -
          a.score
      );

  if (
    context.mood ===
    "Food"
  ) {
    return (
      randomizeFoodCandidates(
        candidates,
        context
      )
    );
  }

  return candidates;
}

/*
 * ITINERARY HELPERS
 */

const EXPLORE_TYPES = [
  "tourist_attraction",
  "museum",
  "park",
  "garden",
  "historical_landmark",
  "plaza",
];

const TREAT_TYPES = [
  "cafe",
  "coffee_shop",
  "bakery",
  "dessert_shop",
  "ice_cream_shop",
];

function companionFitsBudget(
  place: GooglePlace,
  role:
    RecommendationStopRole
): boolean {
  /*
   * Explore stops should generally be
   * free / unknown / inexpensive.
   *
   * This prevents a $$ restaurant +
   * several expensive activities from
   * turning into a $$$$ day.
   */
  if (
    role === "Explore"
  ) {
    return (
      !place.priceLevel ||
      place.priceLevel ===
        "PRICE_LEVEL_FREE" ||
      place.priceLevel ===
        "PRICE_LEVEL_INEXPENSIVE"
    );
  }

  if (
    role ===
    "Coffee / dessert"
  ) {
    return (
      !place.priceLevel ||
      place.priceLevel ===
        "PRICE_LEVEL_FREE" ||
      place.priceLevel ===
        "PRICE_LEVEL_INEXPENSIVE"
    );
  }

  return true;
}

function companionIsStrong(
  place: GooglePlace
): boolean {
  if (
    place.rating ===
    undefined
  ) {
    return true;
  }

  return (
    place.rating >=
    4
  );
}

function getCompanionDuration(
  role:
    RecommendationStopRole,
  fullDay:
    boolean
): DurationEstimate {
  if (
    role ===
    "Coffee / dessert"
  ) {
    return {
      min: 30,
      max: 60,
    };
  }

  if (
    fullDay
  ) {
    return {
      min: 90,
      max: 150,
    };
  }

  return {
    min: 45,
    max: 75,
  };
}

async function getCompanionCandidates({
  context,
  anchor,
  role,
  types,
  duration,
  startOffsetMinutes,
  excludedIds,
}: {
  context:
    RecommendationContext;

  anchor:
    RecommendationCandidate;

  role:
    RecommendationStopRole;

  types:
    string[];

  duration:
    DurationEstimate;

  startOffsetMinutes:
    number;

  excludedIds:
    string[];
}): Promise<
  RecommendationCandidate[]
> {
  const centerLatitude =
    anchor.latitude ??
    context.latitude;

  const centerLongitude =
    anchor.longitude ??
    context.longitude;

  const userRadiusMeters =
    milesToMeters(
      context.radiusMiles
    );

  /*
   * Keep itinerary stops clustered.
   * Full user radius is still enforced
   * afterward.
   */
  const localRadiusMeters =
    Math.min(
      userRadiusMeters,
      6500
    );

  const places =
    await searchNearbyPlaces({
      latitude:
        centerLatitude,

      longitude:
        centerLongitude,

      radiusMeters:
        localRadiusMeters,

      includedTypes:
        types,

      maxResults:
        20,

      rankPreference:
        "POPULARITY",
    });

  const candidates =
    places
      .filter(
        (
          place
        ) =>
          !excludedIds.includes(
            place.id
          )
      )
      .filter(
        isOperational
      )
      .filter(
        companionIsStrong
      )
      .filter(
        (
          place
        ) =>
          companionFitsBudget(
            place,
            role
          )
      )
      .map(
        (
          place
        ) => {
          const distanceMeters =
            getPlaceDistance(
              place,
              context
            );

          return {
            place,
            distanceMeters,
          };
        }
      )
      .filter(
        ({
          distanceMeters,
        }) =>
          distanceMeters ===
            undefined ||
          distanceMeters <=
            userRadiusMeters
      )
      .filter(
        ({
          place,
        }) =>
          canFinishBeforeClosing(
            place,
            duration,
            startOffsetMinutes
          )
      )
      .map(
        ({
          place,
          distanceMeters,
        }): RecommendationCandidate => ({
          ...place,

          distanceMeters,

          distanceMiles:
            distanceMeters !==
            undefined
              ? metersToMiles(
                  distanceMeters
                )
              : undefined,

          expectedDurationMin:
            duration.min,

          expectedDurationMax:
            duration.max,

          score:
            scoreQuality(
              place
            ) +
            scoreOpen(
              place
            ) +
            scoreWeather(
              place,
              context.weather,
              context.temperatureC
            ),
        })
      )
      .sort(
        (
          a,
          b
        ) =>
          b.score -
          a.score
      );

  /*
   * Randomize among the stronger
   * companion candidates rather than
   * returning the same park/cafe
   * every time.
   */
  return (
    shuffleCandidates(
      candidates.slice(
        0,
        8
      )
    )
  );
}

function calculatePlanDuration(
  stops:
    RecommendationStop[]
): DurationEstimate {
  const min =
    stops.reduce(
      (
        total,
        stop
      ) =>
        total +
        stop
          .expectedDurationMin,
      0
    );

  const max =
    stops.reduce(
      (
        total,
        stop
      ) =>
        total +
        stop
          .expectedDurationMax,
      0
    );

  const transitions =
    Math.max(
      0,
      stops.length - 1
    ) *
    TRANSITION_MINUTES;

  return {
    min:
      min +
      transitions,

    max:
      max +
      transitions,
  };
}

function asStop(
  candidate:
    RecommendationCandidate,
  role:
    RecommendationStopRole
): RecommendationStop {
  return {
    ...candidate,
    role,
  };
}

function isLongHalfDayFoodExperience(
  candidate:
    RecommendationCandidate
): boolean {
  return (
    candidate.primaryType ===
      "fine_dining_restaurant" &&
    candidate
      .expectedDurationMax >=
      180
  );
}

/*
 * FINAL RECOMMENDATION PLAN
 */

export async function getRecommendationPlan(
  context:
    RecommendationContext
): Promise<
  RecommendationPlan |
  null
> {
  const candidates =
    await getRecommendationCandidates(
      context
    );

  if (
    candidates.length ===
    0
  ) {
    return null;
  }

  const anchor =
    candidates[0];

  /*
   * Everything except Food keeps the
   * current single-place behavior for
   * this pass.
   */
  if (
    context.mood !==
    "Food"
  ) {
    return {
      kind:
        "single",

      title:
        anchor.name,

      expectedDurationMin:
        anchor
          .expectedDurationMin,

      expectedDurationMax:
        anchor
          .expectedDurationMax,

      hero:
        anchor,

      stops: [
        asStop(
          anchor,
          "Explore"
        ),
      ],
    };
  }

  /*
   * 1–2 HOURS = ONE DESTINATION.
   */
  if (
    context.time ===
    "1–2 hours"
  ) {
    return {
      kind:
        "single",

      title:
        anchor.name,

      expectedDurationMin:
        anchor
          .expectedDurationMin,

      expectedDurationMax:
        anchor
          .expectedDurationMax,

      hero:
        anchor,

      stops: [
        asStop(
          anchor,

          context.budget ===
            "Free"
            ? "Free food"
            : "Eat"
        ),
      ],
    };
  }

  /*
   * HALF DAY:
   *
   * A genuinely long fine-dining
   * experience may stand alone.
   *
   * We are NOT claiming Google knows
   * this is a 15-course tasting menu.
   * This is an early Deci heuristic.
   */
  if (
    context.time ===
      "Half day" &&
    context.budget !==
      "Free" &&
    isLongHalfDayFoodExperience(
      anchor
    )
  ) {
    return {
      kind:
        "single",

      title:
        anchor.name,

      expectedDurationMin:
        anchor
          .expectedDurationMin,

      expectedDurationMax:
        anchor
          .expectedDurationMax,

      hero:
        anchor,

      stops: [
        asStop(
          anchor,
          "Eat"
        ),
      ],
    };
  }

  /*
   * HALF DAY COMPOSITION
   *
   * Main meal / free-food anchor
   * + exploration
   * + optional coffee/dessert.
   */

  if (
    context.time ===
    "Half day"
  ) {
    const stops:
      RecommendationStop[] =
      [
        asStop(
          anchor,

          context.budget ===
            "Free"
            ? "Free food"
            : "Eat"
        ),
      ];

    let offsetMinutes =
      anchor
        .expectedDurationMax +
      TRANSITION_MINUTES;

    const exploreDuration =
      getCompanionDuration(
        "Explore",
        false
      );

    const exploreCandidates =
      await getCompanionCandidates({
        context,
        anchor,

        role:
          "Explore",

        types:
          EXPLORE_TYPES,

        duration:
          exploreDuration,

        startOffsetMinutes:
          offsetMinutes,

        excludedIds:
          stops.map(
            (
              stop
            ) =>
              stop.id
          ),
      });

    const explore =
      exploreCandidates[0];

    if (
      explore
    ) {
      stops.push(
        asStop(
          explore,
          "Explore"
        )
      );

      offsetMinutes +=
        explore
          .expectedDurationMax +
        TRANSITION_MINUTES;
    }

    if (
      context.budget !==
      "Free"
    ) {
      const treatDuration =
        getCompanionDuration(
          "Coffee / dessert",
          false
        );

      const treatCandidates =
        await getCompanionCandidates({
          context,
          anchor,

          role:
            "Coffee / dessert",

          types:
            TREAT_TYPES,

          duration:
            treatDuration,

          startOffsetMinutes:
            offsetMinutes,

          excludedIds:
            stops.map(
              (
                stop
              ) =>
                stop.id
            ),
        });

      const treat =
        treatCandidates[0];

      if (
        treat
      ) {
        stops.push(
          asStop(
            treat,
            "Coffee / dessert"
          )
        );
      }
    }

    /*
     * Don't pretend one 90-minute meal
     * is a half-day.
     */
    if (
      stops.length <
      2
    ) {
      return null;
    }

    const duration =
      calculatePlanDuration(
        stops
      );

    return {
      kind:
        "itinerary",

      title:
        "A food half-day",

      expectedDurationMin:
        duration.min,

      expectedDurationMax:
        duration.max,

      hero:
        anchor,

      stops,
    };
  }

  /*
   * FULL DAY
   *
   * Food stays the anchor, but most of
   * the extra time comes from actual
   * experiences — not forcing people
   * to eat for eight hours.
   */

  const stops:
    RecommendationStop[] =
    [
      asStop(
        anchor,

        context.budget ===
          "Free"
          ? "Free food"
          : "Eat"
      ),
    ];

  let offsetMinutes =
    anchor
      .expectedDurationMax +
    TRANSITION_MINUTES;

  const fullExploreDuration =
    getCompanionDuration(
      "Explore",
      true
    );

  const exploreCandidates =
    await getCompanionCandidates({
      context,
      anchor,

      role:
        "Explore",

      types:
        EXPLORE_TYPES,

      duration:
        fullExploreDuration,

      startOffsetMinutes:
        offsetMinutes,

      excludedIds:
        stops.map(
          (
            stop
          ) =>
            stop.id
        ),
    });

  const firstExplore =
    exploreCandidates[0];

  if (
    firstExplore
  ) {
    stops.push(
      asStop(
        firstExplore,
        "Explore"
      )
    );

    offsetMinutes +=
      firstExplore
        .expectedDurationMax +
      TRANSITION_MINUTES;
  }

  if (
    context.budget !==
    "Free"
  ) {
    const treatDuration =
      getCompanionDuration(
        "Coffee / dessert",
        true
      );

    const treatCandidates =
      await getCompanionCandidates({
        context,
        anchor,

        role:
          "Coffee / dessert",

        types:
          TREAT_TYPES,

        duration:
          treatDuration,

        startOffsetMinutes:
          offsetMinutes,

        excludedIds:
          stops.map(
            (
              stop
            ) =>
              stop.id
          ),
      });

    const treat =
      treatCandidates[0];

    if (
      treat
    ) {
      stops.push(
        asStop(
          treat,
          "Coffee / dessert"
        )
      );

      offsetMinutes +=
        treat
          .expectedDurationMax +
        TRANSITION_MINUTES;
    }
  }

  /*
   * Try to add a second different
   * experience.
   */

  const secondExplore =
    exploreCandidates.find(
      (
        candidate
      ) =>
        !stops.some(
          (
            stop
          ) =>
            stop.id ===
            candidate.id
        ) &&
        canFinishBeforeClosing(
          candidate,
          {
            min:
              candidate
                .expectedDurationMin,

            max:
              candidate
                .expectedDurationMax,
          },
          offsetMinutes
        )
    );

  if (
    secondExplore
  ) {
    stops.push(
      asStop(
        secondExplore,
        "Explore"
      )
    );
  }

  /*
   * Full day must actually look like
   * a full-day recommendation.
   *
   * No "one restaurant = full day."
   */
  const exploreCount =
    stops.filter(
      (
        stop
      ) =>
        stop.role ===
        "Explore"
    ).length;

  if (
    stops.length <
      3 ||
    exploreCount <
      1
  ) {
    return null;
  }

  const duration =
    calculatePlanDuration(
      stops
    );

  return {
    kind:
      "itinerary",

    title:
      "A day built around food",

    expectedDurationMin:
      duration.min,

    expectedDurationMax:
      duration.max,

    hero:
      anchor,

    stops,
  };
}
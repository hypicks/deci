import {
    DayPeriod,
    WeatherMood,
} from "./environment";

export type HeroImageContext = {
  city?: string;
  region?: string;
  country?: string;

  dayPeriod: DayPeriod;
  weather: WeatherMood;
};

export type HeroImageResult = {
  imageUrl: string;
  photographer?: string;
  photographerUrl?: string;
  pexelsUrl?: string;
};

type PexelsPhoto = {
  id: number;

  photographer: string;
  photographer_url: string;
  url: string;

  src: {
    original: string;
    large2x: string;
    large: string;
    portrait: string;
  };

  width: number;
  height: number;
};

type PexelsSearchResponse = {
  photos: PexelsPhoto[];
};

function resolveVisualRegion(
  city?: string,
  region?: string,
  country?: string
) {
  const normalizedCity =
    city?.trim().toLowerCase();

  const cityOverrides: Record<string, string> = {
    issaquah: "Seattle Washington",
    bellevue: "Seattle Washington",
    redmond: "Seattle Washington",
    kirkland: "Seattle Washington",
    renton: "Seattle Washington",
  };

  if (
    normalizedCity &&
    cityOverrides[normalizedCity]
  ) {
    return cityOverrides[normalizedCity];
  }

  return [city, region, country]
    .filter(Boolean)
    .join(" ");
}

function getTimePhrase(
  dayPeriod: DayPeriod
) {
  switch (dayPeriod) {
    case "morning":
      return "morning";

    case "afternoon":
      return "afternoon";

    case "goldenHour":
      return "golden hour sunset";

    case "evening":
      return "evening dusk";

    case "night":
      return "night";

    default:
      return "";
  }
}

function getWeatherPhrase(
  weather: WeatherMood
) {
  switch (weather) {
    case "clear":
      return "clear sunny";

    case "cloudy":
      return "cloudy overcast";

    case "fog":
      return "foggy misty";

    case "rain":
      return "rainy wet streets";

    case "snow":
      return "snowy winter";

    case "thunderstorm":
      return "storm clouds dramatic";

    default:
      return "";
  }
}

function getMoodPhrase(
  dayPeriod: DayPeriod,
  weather: WeatherMood
) {
  if (weather === "thunderstorm") {
    return "dramatic atmospheric";
  }

  if (weather === "rain") {
    return dayPeriod === "night"
      ? "moody cinematic reflections"
      : "cozy atmospheric";
  }

  if (weather === "snow") {
    return "calm winter atmosphere";
  }

  if (weather === "fog") {
    return "soft atmospheric";
  }

  if (dayPeriod === "morning") {
    return "bright fresh soft light";
  }

  if (dayPeriod === "afternoon") {
    return weather === "clear"
      ? "bright vibrant natural daylight"
      : "natural daylight";
  }

  if (dayPeriod === "goldenHour") {
    return "warm glowing cinematic light";
  }

  if (dayPeriod === "evening") {
    return "warm atmospheric city lights";
  }

  if (dayPeriod === "night") {
    return "cinematic city lights";
  }

  return "";
}

export function buildHeroImageQuery(
  context: HeroImageContext
) {
  const visualRegion =
    resolveVisualRegion(
      context.city,
      context.region,
      context.country
    );

  const timePhrase =
    getTimePhrase(
      context.dayPeriod
    );

  const weatherPhrase =
    getWeatherPhrase(
      context.weather
    );

  const moodPhrase =
    getMoodPhrase(
      context.dayPeriod,
      context.weather
    );

  return [
    visualRegion,
    timePhrase,
    weatherPhrase,
    moodPhrase,
    "scenic",
    "waterfront city",
    "travel editorial",
  ]
    .filter(Boolean)
    .join(" ");
}

function scorePhoto(
  photo: PexelsPhoto,
  index: number
) {
  let score = 0;

  if (photo.height > photo.width) {
    score += 100;
  }

  const aspectRatio =
    photo.height / photo.width;

  if (aspectRatio >= 1.3) {
    score += 20;
  }

  if (aspectRatio >= 1.5) {
    score += 25;
  }

  if (aspectRatio >= 1.7) {
    score += 15;
  }

  score += Math.max(
    0,
    50 - index * 3
  );

  if (
    photo.height >= 1600 &&
    photo.width >= 900
  ) {
    score += 20;
  }

  return score;
}

function chooseBestPhoto(
  photos: PexelsPhoto[]
) {
  if (!photos.length) {
    return null;
  }

  const ranked = photos
    .map((photo, index) => ({
      photo,
      score: scorePhoto(
        photo,
        index
      ),
    }))
    .sort(
      (a, b) =>
        b.score - a.score
    );

  return ranked[0]?.photo ?? null;
}

export async function fetchHeroImage(
  context: HeroImageContext
): Promise<HeroImageResult | null> {
  const apiKey =
    process.env.EXPO_PUBLIC_PEXELS_API_KEY;

  if (!apiKey) {
    console.warn(
      "Pexels API key is missing."
    );

    return null;
  }

  const query =
    buildHeroImageQuery(context);

  const params =
    new URLSearchParams({
      query,
      orientation: "portrait",
      size: "large",
      per_page: "30",
    });

  try {
    const response =
      await fetch(
        `https://api.pexels.com/v1/search?${params.toString()}`,
        {
          headers: {
            Authorization:
              apiKey,
          },
        }
      );

    if (!response.ok) {
      console.error(
        "Pexels request failed:",
        response.status
      );

      return null;
    }

    const data: PexelsSearchResponse =
      await response.json();

    if (!data.photos?.length) {
      console.warn(
        "No Pexels photos found for:",
        query
      );

      return null;
    }

    const photo =
      chooseBestPhoto(
        data.photos
      );

    if (!photo) {
      return null;
    }

    return {
      imageUrl:
        photo.src.portrait ||
        photo.src.large2x ||
        photo.src.large,

      photographer:
        photo.photographer,

      photographerUrl:
        photo.photographer_url,

      pexelsUrl:
        photo.url,
    };
  } catch (error) {
    console.error(
      "Pexels hero image error:",
      error
    );

    return null;
  }
}
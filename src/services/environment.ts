import { WeatherContext } from "./weather";

export type DayPeriod =
  | "morning"
  | "afternoon"
  | "goldenHour"
  | "evening"
  | "night";

export type WeatherMood =
  | "clear"
  | "cloudy"
  | "fog"
  | "rain"
  | "snow"
  | "thunderstorm";

export type EnvironmentContext = {
  dayPeriod: DayPeriod;
  weather: WeatherMood;
};

function getMinutesFromTime(value: string): number {
  const timePart = value.split("T")[1];

  if (!timePart) {
    return 0;
  }

  const [hours, minutes] = timePart.split(":").map(Number);

  return hours * 60 + minutes;
}

function resolveDayPeriod(weather: WeatherContext): DayPeriod {
  const now = getMinutesFromTime(weather.currentTime);
  const sunset = getMinutesFromTime(weather.sunset);

  // Sun is down.
  if (!weather.isDay) {
    const minutesAfterSunset = now - sunset;

    // Keep some warmth immediately after sunset.
    if (minutesAfterSunset >= 0 && minutesAfterSunset <= 90) {
      return "evening";
    }

    return "night";
  }

  // Morning daylight.
  if (now < 12 * 60) {
    return "morning";
  }

  // Final 90 minutes before sunset.
  if (now >= sunset - 90) {
    return "goldenHour";
  }

  return "afternoon";
}

function resolveWeatherMood(weather: WeatherContext): WeatherMood {
  const code = weather.weatherCode;

  // Thunderstorms
  if (code >= 95 && code <= 99) {
    return "thunderstorm";
  }

  // Snow / snow showers
  if (
    weather.snowfall > 0 ||
    (code >= 71 && code <= 77) ||
    (code >= 85 && code <= 86)
  ) {
    return "snow";
  }

  // Rain / drizzle / freezing rain / showers
  if (
    weather.rain > 0 ||
    weather.showers > 0 ||
    weather.precipitation > 0 ||
    (code >= 51 && code <= 67) ||
    (code >= 80 && code <= 82)
  ) {
    return "rain";
  }

  // Fog
  if (code === 45 || code === 48) {
    return "fog";
  }

  // Cloudy / overcast
  if (
    code === 2 ||
    code === 3 ||
    weather.cloudCover >= 45
  ) {
    return "cloudy";
  }

  return "clear";
}

export function resolveEnvironment(
  weather: WeatherContext
): EnvironmentContext {
  return {
    dayPeriod: resolveDayPeriod(weather),
    weather: resolveWeatherMood(weather),
  };
}
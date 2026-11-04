export type WeatherContext = {
  currentTime: string;

  temperature: number;
  apparentTemperature: number;

  isDay: boolean;

  precipitation: number;
  rain: number;
  showers: number;
  snowfall: number;

  weatherCode: number;
  cloudCover: number;

  sunrise: string;
  sunset: string;

  timezone: string;
};

type OpenMeteoResponse = {
  timezone: string;

  current: {
    time: string;

    temperature_2m: number;
    apparent_temperature: number;

    is_day: number;

    precipitation: number;
    rain: number;
    showers: number;
    snowfall: number;

    weather_code: number;
    cloud_cover: number;
  };

  daily: {
    sunrise: string[];
    sunset: string[];
  };
};

export async function getCurrentWeather(
  latitude: number,
  longitude: number
): Promise<WeatherContext> {
  const params = [
    `latitude=${latitude}`,
    `longitude=${longitude}`,
    "current=temperature_2m,apparent_temperature,is_day,precipitation,rain,showers,snowfall,weather_code,cloud_cover",
    "daily=sunrise,sunset",
    "timezone=auto",
    "forecast_days=1",
  ].join("&");

  const response = await fetch(
    `https://api.open-meteo.com/v1/forecast?${params}`
  );

  if (!response.ok) {
    throw new Error(`Weather request failed: ${response.status}`);
  }

  const data: OpenMeteoResponse = await response.json();

  return {
    currentTime: data.current.time,

    temperature: data.current.temperature_2m,
    apparentTemperature: data.current.apparent_temperature,

    isDay: data.current.is_day === 1,

    precipitation: data.current.precipitation,
    rain: data.current.rain,
    showers: data.current.showers,
    snowfall: data.current.snowfall,

    weatherCode: data.current.weather_code,
    cloudCover: data.current.cloud_cover,

    sunrise: data.daily.sunrise[0],
    sunset: data.daily.sunset[0],

    timezone: data.timezone,
  };
}
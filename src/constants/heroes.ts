import { ImageSourcePropType } from "react-native";
import {
  DayPeriod,
  WeatherMood,
} from "../services/environment";

export type HeroTheme = {
  image: ImageSourcePropType;

  overlayColor: string;

  topScrimColors: readonly [
    string,
    string,
    string
  ];

  bottomGradientColors: readonly [
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string
  ];

  titleColor: string;
  descriptionColor: string;

  buttonBackground: string;
  buttonText: string;

  statusBarStyle: "light" | "dark";
};

const LIGHT_HERO: HeroTheme = {
image: require("../../assets/images/Seattlehero.png"),
  overlayColor: "rgba(0,0,0,0.02)",

  topScrimColors: [
    "rgba(16,17,20,0.30)",
    "rgba(16,17,20,0.10)",
    "rgba(16,17,20,0)",
  ],

bottomGradientColors: [
  "rgba(16,17,20,0)",
  "rgba(16,17,20,0.02)",
  "rgba(16,17,20,0.06)",
  "rgba(16,17,20,0.14)",
  "rgba(16,17,20,0.30)",
  "rgba(16,17,20,0.52)",
  "rgba(16,17,20,0.76)",
  "#101114",
],

  titleColor: "#FFFFFF",
  descriptionColor: "rgba(255,255,255,0.82)",

  buttonBackground: "#FAF7F2",
  buttonText: "#101114",

  statusBarStyle: "light",
};

const DARK_HERO: HeroTheme = {
  image: require("../../assets/images/tokyo.png"),

  overlayColor: "rgba(0,0,0,0.08)",

  topScrimColors: [
    "rgba(16,17,20,0.38)",
    "rgba(16,17,20,0.18)",
    "rgba(16,17,20,0)",
  ],

  bottomGradientColors: [
    "rgba(16,17,20,0)",
    "rgba(16,17,20,0.04)",
    "rgba(16,17,20,0.12)",
    "rgba(16,17,20,0.28)",
    "rgba(16,17,20,0.52)",
    "rgba(16,17,20,0.78)",
    "rgba(16,17,20,0.94)",
    "#101114",
  ],

  titleColor: "#FFFFFF",
  descriptionColor: "rgba(255,255,255,0.78)",

  buttonBackground: "#FAF7F2",
  buttonText: "#101114",

  statusBarStyle: "light",
};

export function getHeroTheme(
  dayPeriod: DayPeriod,
  weather: WeatherMood
): HeroTheme {
  const badWeather =
    weather === "rain" ||
    weather === "snow" ||
    weather === "fog" ||
    weather === "thunderstorm";

  const darkTime =
    dayPeriod === "evening" ||
    dayPeriod === "night";

  if (badWeather || darkTime) {
    return DARK_HERO;
  }

  return LIGHT_HERO;
}
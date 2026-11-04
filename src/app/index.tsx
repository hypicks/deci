import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState } from "react";

import {
  Animated,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import type { ImageSourcePropType } from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import DeciWordmark from "../../assets/branding/deci-wordmark.svg";

import type { UserLocation } from "../services/location";
import { getUserLocation } from "../services/location";

import type { WeatherContext } from "../services/weather";
import { getCurrentWeather } from "../services/weather";

import type { EnvironmentContext } from "../services/environment";
import { resolveEnvironment } from "../services/environment";

import type { HeroTheme } from "../constants/heroes";
import { getHeroTheme } from "../constants/heroes";

import {
  buildHeroImageQuery,
  fetchHeroImage,
} from "../services/heroImage";

const COLORS = {
  charcoal: "#101114",
};

function formatTemperature(
  temperatureCelsius: number,
  country?: string
) {
  const useFahrenheit =
    country === "United States" ||
    country === "United States of America";

  if (useFahrenheit) {
    const fahrenheit =
      temperatureCelsius * (9 / 5) + 32;

    return `${Math.round(fahrenheit)}°`;
  }

  return `${Math.round(temperatureCelsius)}°`;
}

function formatWeatherLabel(
  weather: EnvironmentContext["weather"]
) {
  switch (weather) {
    case "clear":
      return "Clear";

    case "cloudy":
      return "Cloudy";

    case "fog":
      return "Fog";

    case "rain":
      return "Rain";

    case "snow":
      return "Snow";

    case "thunderstorm":
      return "Storm";

    default:
      return "";
  }
}

export default function HomeScreen() {
  const [location, setLocation] =
    useState<UserLocation | null>(null);

  const [weather, setWeather] =
    useState<WeatherContext | null>(null);

  const [environment, setEnvironment] =
    useState<EnvironmentContext | null>(null);

  const [hero, setHero] =
    useState<HeroTheme | null>(null);

  const [heroSource, setHeroSource] =
    useState<ImageSourcePropType | null>(null);

  const [photoCredit, setPhotoCredit] =
    useState<string | null>(null);

  const transitionOpacity = useRef(
    new Animated.Value(0)
  ).current;

  useEffect(() => {
    async function loadContext() {
      try {
        // 1. Location
        const locationResult =
          await getUserLocation();

        setLocation(locationResult);

        // 2. Weather
        const weatherResult =
          await getCurrentWeather(
            locationResult.latitude,
            locationResult.longitude
          );

        setWeather(weatherResult);

        // 3. Environment
        const environmentResult =
          resolveEnvironment(weatherResult);

        setEnvironment(environmentResult);

        // 4. Local fallback + visual treatment
        const heroResult =
          getHeroTheme(
            environmentResult.dayPeriod,
            environmentResult.weather
          );

        setHero(heroResult);
        setHeroSource(heroResult.image);

        setPhotoCredit(null);

        // 5. Build context for Pexels
        const heroContext = {
          city: locationResult.city,
          region: locationResult.region,
          country: locationResult.country,
          dayPeriod:
            environmentResult.dayPeriod,
          weather:
            environmentResult.weather,
        };

        console.log(
          "Hero image query:",
          buildHeroImageQuery(heroContext)
        );

        // 6. Fetch remote image
        const remoteHeroResult =
          await fetchHeroImage(heroContext);

        if (!remoteHeroResult) {
          console.log(
            "Using local hero fallback."
          );

          return;
        }

        console.log(
          "Pexels hero loaded:",
          remoteHeroResult.imageUrl
        );

        console.log(
          "Photographer:",
          remoteHeroResult.photographer
        );

        // 7. Preload remote image
        await Image.prefetch(
          remoteHeroResult.imageUrl
        );

        // 8. Fade darker before swapping
        Animated.timing(
          transitionOpacity,
          {
            toValue: 1,
            duration: 220,
            useNativeDriver: true,
          }
        ).start(() => {
          // 9. Swap the single background
          setHeroSource({
            uri: remoteHeroResult.imageUrl,
          });

          if (remoteHeroResult.photographer) {
            setPhotoCredit(
              `Photo by ${remoteHeroResult.photographer} · Pexels`
            );
          } else {
            setPhotoCredit("Photo · Pexels");
          }

          // 10. Fade back to normal
          Animated.timing(
            transitionOpacity,
            {
              toValue: 0,
              duration: 420,
              useNativeDriver: true,
            }
          ).start();
        });
      } catch (error) {
        console.error(
          "Environment loading error:",
          error
        );
      }
    }

    loadContext();
  }, [transitionOpacity]);

  const activeHero =
    hero ??
    getHeroTheme("night", "clear");

  const activeSource =
    heroSource ??
    activeHero.image;

  return (
    <View style={styles.screen}>
      <StatusBar
        style={activeHero.statusBarStyle}
      />

      <Image
        source={activeSource}
        style={styles.backgroundImage}
        resizeMode="cover"
      />

      <View
        pointerEvents="none"
        style={[
          styles.darkOverlay,
          {
            backgroundColor:
              activeHero.overlayColor,
          },
        ]}
      />

      <LinearGradient
        pointerEvents="none"
        colors={
          activeHero.topScrimColors
        }
        locations={[0, 0.55, 1]}
        style={styles.topScrim}
      />

      <LinearGradient
        pointerEvents="none"
        colors={
          activeHero.bottomGradientColors
        }
        locations={[
          0,
          0.16,
          0.3,
          0.44,
          0.58,
          0.72,
          0.86,
          1,
        ]}
        style={styles.bottomGradient}
      />

      <SafeAreaView
        style={styles.safeArea}
      >
        <View style={styles.header}>
          <View
            style={styles.headerGroup}
          >
            <View
              style={
                styles.wordmarkCrop
              }
            >
              <DeciWordmark
                width={60}
                height={36}
                style={
                  styles.wordmark
                }
              />
            </View>

            {location &&
              weather &&
              environment && (
                <Text
                  style={
                    styles.weatherText
                  }
                >
                  {location.city ??
                    "Local"}{" "}
                  ·{" "}
                  {formatTemperature(
                    weather.temperature,
                    location.country
                  )}{" "}
                  ·{" "}
                  {formatWeatherLabel(
                    environment.weather
                  )}
                </Text>
              )}
          </View>
        </View>

        <View style={styles.content}>
          <Text
            style={[
              styles.title,
              {
                color:
                  activeHero.titleColor,
              },
            ]}
          >
            Life is too short{"\n"}
            to spend it deciding.
          </Text>

          <Text
            style={[
              styles.description,
              {
                color:
                  activeHero.descriptionColor,
              },
            ]}
          >
            One confident recommendation
            for what to do next.
          </Text>

          <TouchableOpacity
            style={[
              styles.button,
              {
                backgroundColor:
                  activeHero.buttonBackground,
              },
            ]}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Decide for me"
            onPress={() =>
              router.push("/decide")
            }
          >
            <Text
              style={[
                styles.buttonText,
                {
                  color:
                    activeHero.buttonText,
                },
              ]}
            >
              Decide for me
            </Text>
          </TouchableOpacity>
        </View>

        {photoCredit && (
          <View
            pointerEvents="none"
            style={
              styles.photoCreditContainer
            }
          >
            <Text
              style={
                styles.photoCreditText
              }
            >
              {photoCredit}
            </Text>
          </View>
        )}
      </SafeAreaView>

      <Animated.View
        pointerEvents="none"
        style={[
          styles.transitionCover,
          {
            opacity:
              transitionOpacity,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor:
      COLORS.charcoal,
  },

  backgroundImage: {
    ...StyleSheet.absoluteFill,
  },

  darkOverlay: {
    ...StyleSheet.absoluteFill,
  },

  topScrim: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: "28%",
  },

  bottomGradient: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: "66%",
  },

  safeArea: {
    flex: 1,
  },

  header: {
    paddingTop: 8,
    paddingHorizontal: 24,
    alignItems: "flex-start",
  },

  headerGroup: {
    alignItems: "flex-start",
  },

  wordmarkCrop: {
    width: 64,
    height: 30,
    overflow: "hidden",
  },

  wordmark: {
    transform: [
      {
        translateY: -8,
      },
    ],
  },

  weatherText: {
    marginTop: 5,

    color:
      "rgba(255,255,255,0.88)",

    fontSize: 12.5,
    lineHeight: 16,
    fontWeight: "600",

    letterSpacing: -0.1,

    textShadowColor:
      "rgba(0,0,0,0.30)",

    textShadowOffset: {
      width: 0,
      height: 1,
    },

    textShadowRadius: 4,
  },

  content: {
    flex: 1,
    justifyContent: "flex-end",

    paddingHorizontal: 28,
    paddingBottom: 112,
  },

  title: {
    maxWidth: 360,

    fontSize: 43,
    lineHeight: 47,
    fontWeight: "700",

    letterSpacing: -1.2,

    textShadowColor:
      "rgba(0,0,0,0.12)",

    textShadowOffset: {
      width: 0,
      height: 1,
    },

    textShadowRadius: 3,
  },

  description: {
    maxWidth: 340,

    marginTop: 16,

    fontSize: 18,
    lineHeight: 27,
  },

  button: {
    height: 58,

    marginTop: 28,

    borderRadius: 18,

    alignItems: "center",
    justifyContent: "center",
  },

  buttonText: {
    fontSize: 17,
    fontWeight: "700",
  },

  photoCreditContainer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 8,

    alignItems: "center",
  },

  photoCreditText: {
    color:
      "rgba(255,255,255,0.20)",

    fontSize: 9,
    lineHeight: 11,
    fontWeight: "500",

    letterSpacing: 0.1,

    textShadowColor:
      "rgba(0,0,0,0.40)",

    textShadowOffset: {
      width: 0,
      height: 1,
    },

    textShadowRadius: 3,
  },

  transitionCover: {
    ...StyleSheet.absoluteFill,

    backgroundColor:
      "rgba(16,17,20,0.72)",
  },
});
import {
  router,
} from "expo-router";

import {
  StatusBar,
} from "expo-status-bar";

import * as Location from "expo-location";

import {
  useState,
} from "react";

import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import {
  SafeAreaView,
} from "react-native-safe-area-context";

import DeciHeader from "../components/DeciHeader";

import {
  getRecommendationPlan,

  type BudgetOption,
  type MoodOption,
  type RadiusOption,
  type TimeOption,
  type WhoOption,
} from "../services/recommendation";

import {
  chooseBestPlacePhoto,
} from "../services/places";

const COLORS = {
  cream:
    "#FAF7F2",

  charcoal:
    "#101114",

  textSecondary:
    "#66615B",

  white:
    "#FFFFFF",

  coral:
    "#FF6A5C",
};

type WeatherMood =
  | "clear"
  | "cloudy"
  | "fog"
  | "rain"
  | "snow"
  | "thunderstorm";

type WeatherResult = {
  weather:
    WeatherMood;

  temperatureC?:
    number;
};

const WHO_OPTIONS:
  WhoOption[] = [
    "Solo",
    "Couple",
    "Friends",
    "Family",
  ];

const TIME_OPTIONS:
  TimeOption[] = [
    "1–2 hours",
    "Half day",
    "Full day",
  ];

const BUDGET_OPTIONS:
  BudgetOption[] = [
    "Free",
    "$",
    "$$",
    "$$$",
  ];

const RADIUS_OPTIONS:
  RadiusOption[] = [
    5,
    15,
    30,
  ];

const MOOD_OPTIONS:
  MoodOption[] = [
    "Food",
    "Explore",
    "Relax",
    "Active",
    "Surprise me",
  ];

function weatherCodeToMood(
  code: number
): WeatherMood {
  if (
    code === 0
  ) {
    return "clear";
  }

  if (
    code === 1 ||
    code === 2 ||
    code === 3
  ) {
    return "cloudy";
  }

  if (
    code === 45 ||
    code === 48
  ) {
    return "fog";
  }

  if (
    [
      51,
      53,
      55,
      56,
      57,
      61,
      63,
      65,
      66,
      67,
      80,
      81,
      82,
    ].includes(
      code
    )
  ) {
    return "rain";
  }

  if (
    [
      71,
      73,
      75,
      77,
      85,
      86,
    ].includes(
      code
    )
  ) {
    return "snow";
  }

  if (
    [
      95,
      96,
      99,
    ].includes(
      code
    )
  ) {
    return "thunderstorm";
  }

  return "cloudy";
}

async function getCurrentWeather(
  latitude: number,
  longitude: number
): Promise<
  WeatherResult
> {
  try {
    const url =
      "https://api.open-meteo.com/v1/forecast" +
      `?latitude=${latitude}` +
      `&longitude=${longitude}` +
      "&current=temperature_2m,weather_code" +
      "&temperature_unit=celsius";

    const response =
      await fetch(
        url
      );

    if (
      !response.ok
    ) {
      throw new Error(
        `Weather request failed: ${response.status}`
      );
    }

    const data =
      await response.json();

    const weatherCode =
      typeof data
        ?.current
        ?.weather_code ===
      "number"
        ? data.current
            .weather_code
        : 3;

    const temperatureC =
      typeof data
        ?.current
        ?.temperature_2m ===
      "number"
        ? data.current
            .temperature_2m
        : undefined;

    return {
      weather:
        weatherCodeToMood(
          weatherCode
        ),

      temperatureC,
    };
  } catch (
    error
  ) {
    console.warn(
      "Could not load weather:",
      error
    );

    return {
      weather:
        "cloudy",
    };
  }
}

function getNoMatchMessage(
  time:
    TimeOption,

  budget:
    BudgetOption,

  mood:
    MoodOption,

  radiusMiles:
    RadiusOption
): string {
  if (
    mood ===
      "Food" &&
    budget ===
      "Free"
  ) {
    return (
      `Deci couldn't build a credible free-food ${time.toLowerCase()} within ${radiusMiles} mi right now. ` +
      "Try a larger radius or another budget."
    );
  }

  if (
    mood ===
      "Food" &&
    time ===
      "Half day"
  ) {
    return (
      `Deci couldn't build a coherent half-day around a ${budget} food option within ${radiusMiles} mi right now. ` +
      "Try a larger radius or another price level."
    );
  }

  if (
    mood ===
      "Food" &&
    time ===
      "Full day"
  ) {
    return (
      `Deci couldn't build a full-day plan around a ${budget} food option within ${radiusMiles} mi that still fits today's opening hours. ` +
      "Try a larger radius or another price level."
    );
  }

  if (
    mood === "Food"
  ) {
    return (
      `No strong open ${budget} restaurant matched within ${radiusMiles} mi right now. ` +
      "Try another price level or radius."
    );
  }

  return (
    `No strong match found within ${radiusMiles} mi. ` +
    "Try adjusting one option."
  );
}

export default function DecideScreen() {
  const [
    who,
    setWho,
  ] =
    useState<
      WhoOption |
      null
    >(
      null
    );

  const [
    time,
    setTime,
  ] =
    useState<
      TimeOption |
      null
    >(
      null
    );

  const [
    budget,
    setBudget,
  ] =
    useState<
      BudgetOption |
      null
    >(
      null
    );

  const [
    radiusMiles,
    setRadiusMiles,
  ] =
    useState<
      RadiusOption
    >(
      15
    );

  const [
    mood,
    setMood,
  ] =
    useState<
      MoodOption |
      null
    >(
      null
    );

  const [
    isDeciding,
    setIsDeciding,
  ] =
    useState(
      false
    );

  const [
    message,
    setMessage,
  ] =
    useState<
      string |
      null
    >(
      null
    );

  const allSelected =
    who !==
      null &&
    time !==
      null &&
    budget !==
      null &&
    mood !==
      null;

  function renderChip<
    T extends string
  >(
    option: T,

    selectedValue:
      T |
      null,

    onSelect:
      (
        value: T
      ) => void
  ) {
    const selected =
      selectedValue ===
      option;

    return (
      <TouchableOpacity
        key={
          option
        }
        style={[
          styles.chip,

          selected &&
            styles.chipSelected,
        ]}
        activeOpacity={
          0.8
        }
        disabled={
          isDeciding
        }
        onPress={() => {
          setMessage(
            null
          );

          onSelect(
            option
          );
        }}
      >
        <Text
          style={[
            styles.chipText,

            selected &&
              styles.chipTextSelected,
          ]}
        >
          {option}
        </Text>
      </TouchableOpacity>
    );
  }

  function renderRadiusChip(
    option:
      RadiusOption
  ) {
    const selected =
      radiusMiles ===
      option;

    return (
      <TouchableOpacity
        key={
          option
        }
        style={[
          styles.chip,

          selected &&
            styles.chipSelected,
        ]}
        activeOpacity={
          0.8
        }
        disabled={
          isDeciding
        }
        onPress={() => {
          setMessage(
            null
          );

          setRadiusMiles(
            option
          );
        }}
      >
        <Text
          style={[
            styles.chipText,

            selected &&
              styles.chipTextSelected,
          ]}
        >
          {option} mi
        </Text>
      </TouchableOpacity>
    );
  }

  async function handleRecommendation() {
    if (
      !who ||
      !time ||
      !budget ||
      !mood ||
      isDeciding
    ) {
      return;
    }

    setIsDeciding(
      true
    );

    setMessage(
      null
    );

    try {
      const permission =
        await Location
          .requestForegroundPermissionsAsync();

      if (
        permission.status !==
        "granted"
      ) {
        setMessage(
          "Deci needs your location to find something nearby."
        );

        return;
      }

      const position =
        await Location
          .getCurrentPositionAsync({
            accuracy:
              Location
                .Accuracy
                .Balanced,
          });

      const {
        latitude,
        longitude,
      } =
        position.coords;

      const weather =
        await getCurrentWeather(
          latitude,
          longitude
        );

      const plan =
        await getRecommendationPlan({
          who,
          time,
          budget,
          mood,

          radiusMiles,

          latitude,
          longitude,

          weather:
            weather.weather,

          temperatureC:
            weather.temperatureC,
        });

      if (
        !plan
      ) {
        setMessage(
          getNoMatchMessage(
            time,
            budget,
            mood,
            radiusMiles
          )
        );

        return;
      }

      console.log(
        "Deci plan:",
        plan
      );

      const winner =
        plan.hero;

      const winnerPhoto =
        chooseBestPlacePhoto(
          winner.photos ??
          []
        );

      const photoAuthor =
        winnerPhoto
          ?.authorAttributions
          ?.[0];

      const serializedStops =
        JSON.stringify(
          plan.stops.map(
            (
              stop
            ) => ({
              id:
                stop.id,

              role:
                stop.role,

              name:
                stop.name,

              formattedAddress:
                stop.formattedAddress ??
                "",

              googleMapsUri:
                stop.googleMapsUri ??
                "",

              primaryType:
                stop.primaryType ??
                "",

              distanceMiles:
                stop.distanceMiles,

              rating:
                stop.rating,

              openNow:
                stop.openNow,

              nextCloseTime:
                stop.nextCloseTime ??
                "",

              expectedDurationMin:
                stop.expectedDurationMin,

              expectedDurationMax:
                stop.expectedDurationMax,
            })
          )
        );

      router.push({
        pathname:
          "/recommendation",

        params: {
          who,
          time,
          budget,
          mood,

          radiusMiles:
            String(
              radiusMiles
            ),

          planKind:
            plan.kind,

          planTitle:
            plan.title,

          planExpectedDurationMin:
            String(
              plan
                .expectedDurationMin
            ),

          planExpectedDurationMax:
            String(
              plan
                .expectedDurationMax
            ),

          planStops:
            serializedStops,

          startMapsUri:
            plan.stops[0]
              ?.googleMapsUri ??
            winner
              .googleMapsUri ??
            "",

          placeId:
            winner.id,

          name:
            winner.name,

          rating:
            winner.rating !==
            undefined
              ? String(
                  winner.rating
                )
              : "",

          reviews:
            winner.userRatingCount !==
            undefined
              ? String(
                  winner.userRatingCount
                )
              : "",

          priceLevel:
            winner.priceLevel ??
            "",

          primaryType:
            winner.primaryType ??
            "",

          address:
            winner.formattedAddress ??
            "",

          googleMapsUri:
            winner.googleMapsUri ??
            "",

          distanceMiles:
            winner.distanceMiles !==
            undefined
              ? String(
                  winner.distanceMiles
                )
              : "",

          openNow:
            winner.openNow !==
            undefined
              ? String(
                  winner.openNow
                )
              : "",

          nextCloseTime:
            winner.nextCloseTime ??
            "",

          expectedDurationMin:
            String(
              winner
                .expectedDurationMin
            ),

          expectedDurationMax:
            String(
              winner
                .expectedDurationMax
            ),

          photoName:
            winnerPhoto
              ?.name ??
            "",

          photoAuthorName:
            photoAuthor
              ?.displayName ??
            "",

          photoAuthorUri:
            photoAuthor
              ?.uri ??
            "",

          photoAuthorAvatar:
            photoAuthor
              ?.photoUri ??
            "",

          photoGoogleMapsUri:
            winnerPhoto
              ?.googleMapsUri ??
            "",
        },
      });
    } catch (
      error
    ) {
      console.warn(
        "Deci request failed:",
        error
      );

      setMessage(
        "Something went wrong while Deci was deciding. Try again."
      );
    } finally {
      setIsDeciding(
        false
      );
    }
  }

  return (
    <View
      style={
        styles.screen
      }
    >
      <StatusBar
        style="dark"
      />

      <SafeAreaView
        style={
          styles.safeArea
        }
      >
        <ScrollView
          style={
            styles.scrollView
          }
          contentContainerStyle={
            styles.scrollContent
          }
          showsVerticalScrollIndicator={
            false
          }
        >
          <DeciHeader
            backOnLogo
          />

          <View
            style={
              styles.headingBlock
            }
          >
            <Text
              style={
                styles.eyebrow
              }
            >
              LET&apos;S DECIDE
            </Text>

            <Text
              style={
                styles.title
              }
            >
              What are we working
              with?
            </Text>

            <Text
              style={
                styles.description
              }
            >
              Tell us a little
              context. We&apos;ll
              handle the rest.
            </Text>
          </View>

          <View
            style={
              styles.section
            }
          >
            <Text
              style={
                styles.sectionTitle
              }
            >
              Who?
            </Text>

            <View
              style={
                styles.chipRow
              }
            >
              {WHO_OPTIONS.map(
                (
                  option
                ) =>
                  renderChip(
                    option,
                    who,
                    setWho
                  )
              )}
            </View>
          </View>

          <View
            style={
              styles.section
            }
          >
            <Text
              style={
                styles.sectionTitle
              }
            >
              Time?
            </Text>

            <View
              style={
                styles.chipRow
              }
            >
              {TIME_OPTIONS.map(
                (
                  option
                ) =>
                  renderChip(
                    option,
                    time,
                    setTime
                  )
              )}
            </View>
          </View>

          <View
            style={
              styles.section
            }
          >
            <Text
              style={
                styles.sectionTitle
              }
            >
              Budget?
            </Text>

            <View
              style={
                styles.chipRow
              }
            >
              {BUDGET_OPTIONS.map(
                (
                  option
                ) =>
                  renderChip(
                    option,
                    budget,
                    setBudget
                  )
              )}
            </View>
          </View>

          <View
            style={
              styles.section
            }
          >
            <Text
              style={
                styles.sectionTitle
              }
            >
              Radius?
            </Text>

            <View
              style={
                styles.chipRow
              }
            >
              {RADIUS_OPTIONS.map(
                renderRadiusChip
              )}
            </View>
          </View>

          <View
            style={
              styles.section
            }
          >
            <Text
              style={
                styles.sectionTitle
              }
            >
              Mood?
            </Text>

            <View
              style={
                styles.chipRow
              }
            >
              {MOOD_OPTIONS.map(
                (
                  option
                ) =>
                  renderChip(
                    option,
                    mood,
                    setMood
                  )
              )}
            </View>

            {mood ===
              "Food" &&
              budget ===
                "Free" && (
                <Text
                  style={
                    styles.helperText
                  }
                >
                  Deci will look for
                  free food events,
                  tastings, samples
                  and promotions —
                  not ordinary
                  restaurants.
                </Text>
              )}

            {mood ===
              "Food" &&
              time ===
                "Half day" && (
                <Text
                  style={
                    styles.helperText
                  }
                >
                  Deci can build a
                  short itinerary
                  instead of forcing
                  one restaurant to
                  fill half a day.
                </Text>
              )}

            {mood ===
              "Food" &&
              time ===
                "Full day" && (
                <Text
                  style={
                    styles.helperText
                  }
                >
                  Deci will build a
                  day around food
                  with complementary
                  things to do.
                </Text>
              )}
          </View>
        </ScrollView>

        <View
          style={
            styles.ctaArea
          }
        >
          {message && (
            <View
              style={
                styles.messageBox
              }
            >
              <Text
                style={
                  styles.messageText
                }
              >
                {message}
              </Text>
            </View>
          )}

          <TouchableOpacity
            style={[
              styles.decideButton,

              (
                !allSelected ||
                isDeciding
              ) &&
                styles.decideButtonDisabled,
            ]}
            disabled={
              !allSelected ||
              isDeciding
            }
            onPress={
              handleRecommendation
            }
          >
            {isDeciding ? (
              <View
                style={
                  styles.loadingRow
                }
              >
                <ActivityIndicator
                  size="small"
                  color={
                    COLORS.white
                  }
                />

                <Text
                  style={
                    styles.decideButtonText
                  }
                >
                  Deciding...
                </Text>
              </View>
            ) : (
              <Text
                style={[
                  styles.decideButtonText,

                  !allSelected &&
                    styles.decideButtonTextDisabled,
                ]}
              >
                Find my
                recommendation
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles =
  StyleSheet.create({
    screen: {
      flex: 1,

      backgroundColor:
        COLORS.cream,
    },

    safeArea: {
      flex: 1,

      backgroundColor:
        COLORS.cream,
    },

    scrollView: {
      flex: 1,
    },

    scrollContent: {
      paddingHorizontal:
        24,

      paddingTop:
        8,

      paddingBottom:
        32,
    },

    headingBlock: {
      marginTop:
        28,
    },

    eyebrow: {
      color:
        COLORS.coral,

      fontSize:
        12,

      fontWeight:
        "800",

      letterSpacing:
        1.2,
    },

    title: {
      marginTop:
        10,

      color:
        COLORS.charcoal,

      fontSize:
        38,

      lineHeight:
        42,

      fontWeight:
        "700",

      letterSpacing:
        -1,
    },

    description: {
      marginTop:
        14,

      maxWidth:
        350,

      color:
        COLORS.textSecondary,

      fontSize:
        17,

      lineHeight:
        25,
    },

    section: {
      marginTop:
        34,
    },

    sectionTitle: {
      color:
        COLORS.charcoal,

      fontSize:
        18,

      fontWeight:
        "700",
    },

    chipRow: {
      flexDirection:
        "row",

      flexWrap:
        "wrap",

      gap:
        10,

      marginTop:
        14,
    },

    chip: {
      paddingHorizontal:
        16,

      paddingVertical:
        12,

      borderRadius:
        999,

      backgroundColor:
        COLORS.white,

      borderWidth:
        1,

      borderColor:
        "rgba(16,17,20,0.08)",
    },

    chipSelected: {
      backgroundColor:
        COLORS.charcoal,

      borderColor:
        COLORS.charcoal,
    },

    chipText: {
      color:
        COLORS.charcoal,

      fontSize:
        15,

      fontWeight:
        "600",
    },

    chipTextSelected: {
      color:
        COLORS.white,
    },

    helperText: {
      marginTop:
        11,

      maxWidth:
        340,

      color:
        COLORS.textSecondary,

      fontSize:
        12,

      lineHeight:
        17,
    },

    ctaArea: {
      paddingHorizontal:
        24,

      paddingTop:
        12,

      paddingBottom:
        8,

      backgroundColor:
        COLORS.cream,

      borderTopWidth:
        1,

      borderTopColor:
        "rgba(16,17,20,0.05)",
    },

    messageBox: {
      marginBottom:
        12,

      paddingHorizontal:
        14,

      paddingVertical:
        12,

      borderRadius:
        14,

      backgroundColor:
        "rgba(255,106,92,0.08)",
    },

    messageText: {
      color:
        COLORS.coral,

      textAlign:
        "center",

      fontSize:
        13,

      lineHeight:
        18,

      fontWeight:
        "600",
    },

    decideButton: {
      height:
        58,

      borderRadius:
        18,

      backgroundColor:
        COLORS.charcoal,

      alignItems:
        "center",

      justifyContent:
        "center",
    },

    decideButtonDisabled: {
      backgroundColor:
        "rgba(16,17,20,0.10)",
    },

    decideButtonText: {
      color:
        COLORS.white,

      fontSize:
        17,

      fontWeight:
        "700",
    },

    decideButtonTextDisabled: {
      color:
        "rgba(16,17,20,0.35)",
    },

    loadingRow: {
      flexDirection:
        "row",

      alignItems:
        "center",

      gap:
        10,
    },
  });
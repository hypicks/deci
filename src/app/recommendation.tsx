import {
  router,
  useLocalSearchParams,
} from "expo-router";

import {
  StatusBar,
} from "expo-status-bar";

import {
  LinearGradient,
} from "expo-linear-gradient";

import {
  useState,
} from "react";

import {
  Image,
  ImageBackground,
  Linking,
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
  getPlacePhotoUrl,
} from "../services/places";

const COLORS = {
  cream:
    "#FAF7F2",

  charcoal:
    "#101114",

  white:
    "#FFFFFF",

  coral:
    "#FF6A5C",
};

type PlanStop = {
  id:
    string;

  role:
    string;

  name:
    string;

  formattedAddress?:
    string;

  googleMapsUri?:
    string;

  primaryType?:
    string;

  distanceMiles?:
    number;

  rating?:
    number;

  openNow?:
    boolean;

  nextCloseTime?:
    string;

  expectedDurationMin:
    number;

  expectedDurationMax:
    number;
};

function getFirstParam(
  value:
    | string
    | string[]
    | undefined
): string {
  if (
    Array.isArray(
      value
    )
  ) {
    return (
      value[0] ??
      ""
    );
  }

  return value ?? "";
}

function priceLevelToLabel(
  priceLevel: string
): string {
  switch (
    priceLevel
  ) {
    case "PRICE_LEVEL_FREE":
      return "Free";

    case "PRICE_LEVEL_INEXPENSIVE":
      return "$";

    case "PRICE_LEVEL_MODERATE":
      return "$$";

    case "PRICE_LEVEL_EXPENSIVE":
    case "PRICE_LEVEL_VERY_EXPENSIVE":
      return "$$$";

    default:
      return "";
  }
}

function formatPlaceType(
  type: string
): string {
  if (!type) {
    return "";
  }

  return type
    .replace(
      /_/g,
      " "
    )
    .replace(
      /\b\w/g,
      (
        letter
      ) =>
        letter.toUpperCase()
    );
}

function normalizeExternalUri(
  uri: string
): string {
  if (
    uri.startsWith(
      "//"
    )
  ) {
    return `https:${uri}`;
  }

  return uri;
}

function formatCloseTime(
  value: string
): string {
  if (!value) {
    return "";
  }

  const date =
    new Date(
      value
    );

  if (
    Number.isNaN(
      date.getTime()
    )
  ) {
    return "";
  }

  return (
    new Intl.DateTimeFormat(
      undefined,
      {
        hour:
          "numeric",

        minute:
          "2-digit",
      }
    ).format(
      date
    )
  );
}

function formatDuration(
  minMinutes: number,
  maxMinutes: number
): string {
  function formatMinutes(
    minutes: number
  ): string {
    if (
      minutes < 60
    ) {
      return `${minutes} min`;
    }

    const hours =
      minutes /
      60;

    if (
      Number.isInteger(
        hours
      )
    ) {
      return `${hours} hr`;
    }

    const rounded =
      Math.round(
        hours *
        2
      ) /
      2;

    return `${rounded} hr`;
  }

  return (
    `${formatMinutes(
      minMinutes
    )}–${formatMinutes(
      maxMinutes
    )}`
  );
}

function parseStops(
  value: string
): PlanStop[] {
  if (!value) {
    return [];
  }

  try {
    const parsed =
      JSON.parse(
        value
      );

    if (
      !Array.isArray(
        parsed
      )
    ) {
      return [];
    }

    return parsed;
  } catch (
    error
  ) {
    console.warn(
      "Could not parse Deci itinerary:",
      error
    );

    return [];
  }
}

export default function RecommendationScreen() {
  const params =
    useLocalSearchParams();

  const [
    photoFailed,
    setPhotoFailed,
  ] =
    useState(
      false
    );

  const name =
    getFirstParam(
      params.name
    ) ||
    "Your recommendation";

  const planKind =
    getFirstParam(
      params.planKind
    );

  const planTitle =
    getFirstParam(
      params.planTitle
    );

  const planStops =
    parseStops(
      getFirstParam(
        params.planStops
      )
    );

  const planDurationMin =
    Number(
      getFirstParam(
        params.planExpectedDurationMin
      )
    );

  const planDurationMax =
    Number(
      getFirstParam(
        params.planExpectedDurationMax
      )
    );

  const startMapsUri =
    getFirstParam(
      params.startMapsUri
    );

  const ratingString =
    getFirstParam(
      params.rating
    );

  const reviewsString =
    getFirstParam(
      params.reviews
    );

  const priceLevel =
    getFirstParam(
      params.priceLevel
    );

  const primaryType =
    getFirstParam(
      params.primaryType
    );

  const address =
    getFirstParam(
      params.address
    );

  const googleMapsUri =
    getFirstParam(
      params.googleMapsUri
    );

  const distanceString =
    getFirstParam(
      params.distanceMiles
    );

  const openNowString =
    getFirstParam(
      params.openNow
    );

  const nextCloseTime =
    getFirstParam(
      params.nextCloseTime
    );

  const durationMin =
    Number(
      getFirstParam(
        params.expectedDurationMin
      )
    );

  const durationMax =
    Number(
      getFirstParam(
        params.expectedDurationMax
      )
    );

  const photoName =
    getFirstParam(
      params.photoName
    );

  const photoAuthorName =
    getFirstParam(
      params.photoAuthorName
    );

  const photoAuthorUri =
    getFirstParam(
      params.photoAuthorUri
    );

  const photoAuthorAvatar =
    getFirstParam(
      params.photoAuthorAvatar
    );

  const photoGoogleMapsUri =
    getFirstParam(
      params.photoGoogleMapsUri
    );

  const rating =
    ratingString
      ? Number(
          ratingString
        )
      : undefined;

  const reviews =
    reviewsString
      ? Number(
          reviewsString
        )
      : undefined;

  const distanceMiles =
    distanceString
      ? Number(
          distanceString
        )
      : undefined;

  const openNow =
    openNowString ===
      "true"
      ? true
      : openNowString ===
          "false"
        ? false
        : undefined;

  const price =
    priceLevelToLabel(
      priceLevel
    );

  const placeType =
    formatPlaceType(
      primaryType
    );

  const isItinerary =
    planKind ===
      "itinerary" &&
    planStops.length >
      1;

  const googlePhotoUrl =
    photoName
      ? getPlacePhotoUrl(
          photoName,
          1600,
          2800
        )
      : "";

  const useGooglePhoto =
    Boolean(
      googlePhotoUrl
    ) &&
    !photoFailed;

  const backgroundSource =
    useGooglePhoto
      ? {
          uri:
            googlePhotoUrl,
        }
      : require(
          "../../assets/images/Seattlehero.png"
        );

  const closeLabel =
    formatCloseTime(
      nextCloseTime
    );

  const metaItems:
    string[] = [];

  if (
    distanceMiles !==
      undefined &&
    Number.isFinite(
      distanceMiles
    )
  ) {
    metaItems.push(
      distanceMiles <
        0.1
        ? "Nearby"
        : `${distanceMiles.toFixed(
            1
          )} mi away`
    );
  }

  if (price) {
    metaItems.push(
      price
    );
  }

  if (
    rating !==
      undefined &&
    Number.isFinite(
      rating
    )
  ) {
    metaItems.push(
      `${rating.toFixed(
        1
      )}★`
    );
  }

  if (
    placeType
  ) {
    metaItems.push(
      placeType
    );
  }

  async function openUrl(
    uri: string
  ) {
    if (!uri) {
      return;
    }

    try {
      await Linking.openURL(
        normalizeExternalUri(
          uri
        )
      );
    } catch (
      error
    ) {
      console.warn(
        "Could not open URL:",
        error
      );
    }
  }

  async function handleLetsGo() {
    await openUrl(
      startMapsUri ||
      googleMapsUri
    );
  }

  function handleTryAnother() {
    router.back();
  }

  async function handlePhotoCredit() {
    await openUrl(
      photoGoogleMapsUri ||
      photoAuthorUri ||
      googleMapsUri
    );
  }

  return (
    <View
      style={
        styles.screen
      }
    >
      <StatusBar
        style="light"
      />

      <ImageBackground
        source={
          backgroundSource
        }
        style={
          styles.background
        }
        resizeMode="cover"
        onError={() => {
          if (
            useGooglePhoto
          ) {
            setPhotoFailed(
              true
            );
          }
        }}
      >
        <View
          style={
            styles.darkOverlay
          }
        />

        <LinearGradient
          colors={[
            "rgba(16,17,20,0.36)",
            "rgba(16,17,20,0.12)",
            "rgba(16,17,20,0)",
          ]}
          locations={[
            0,
            0.55,
            1,
          ]}
          style={
            styles.topGradient
          }
        />

        <LinearGradient
          colors={[
            "rgba(16,17,20,0)",
            "rgba(16,17,20,0.12)",
            "rgba(16,17,20,0.44)",
            "rgba(16,17,20,0.78)",
            "rgba(16,17,20,0.96)",
            COLORS.charcoal,
          ]}
          locations={[
            0,
            0.17,
            0.36,
            0.55,
            0.77,
            1,
          ]}
          style={
            styles.bottomGradient
          }
        />

        <SafeAreaView
          style={
            styles.safeArea
          }
        >
          <View
            style={
              styles.header
            }
          >
            <DeciHeader
              backOnLogo
              dark
            />
          </View>

          <View
            style={
              styles.content
            }
          >
            <Text
              style={
                styles.eyebrow
              }
            >
              THIS IS IT
            </Text>

            <Text
              style={
                styles.title
              }
            >
              {isItinerary
                ? planTitle
                : name}
            </Text>

            {isItinerary ? (
              <>
                <Text
                  style={
                    styles.planSummary
                  }
                >
                  {planStops.length} stops
                  {" · "}
                  {formatDuration(
                    planDurationMin,
                    planDurationMax
                  )}
                </Text>

                <View
                  style={
                    styles.stopList
                  }
                >
                  {planStops.map(
                    (
                      stop,
                      index
                    ) => {
                      const stopClose =
                        formatCloseTime(
                          stop.nextCloseTime ??
                          ""
                        );

                      const availability =
                        stop.openNow ===
                          true
                          ? stopClose
                            ? `Open until ${stopClose}`
                            : "Open now"
                          : "";

                      return (
                        <TouchableOpacity
                          key={
                            stop.id
                          }
                          style={
                            styles.stopRow
                          }
                          activeOpacity={
                            0.72
                          }
                          onPress={() =>
                            openUrl(
                              stop.googleMapsUri ??
                              ""
                            )
                          }
                        >
                          <View
                            style={
                              styles.stopNumber
                            }
                          >
                            <Text
                              style={
                                styles.stopNumberText
                              }
                            >
                              {index + 1}
                            </Text>
                          </View>

                          <View
                            style={
                              styles.stopContent
                            }
                          >
                            <Text
                              style={
                                styles.stopRole
                              }
                            >
                              {stop.role}
                            </Text>

                            <Text
                              style={
                                styles.stopName
                              }
                              numberOfLines={
                                1
                              }
                            >
                              {stop.name}
                            </Text>

                            <Text
                              style={
                                styles.stopMeta
                              }
                              numberOfLines={
                                1
                              }
                            >
                              {formatDuration(
                                stop.expectedDurationMin,
                                stop.expectedDurationMax
                              )}
                              {availability
                                ? ` · ${availability}`
                                : ""}
                            </Text>
                          </View>
                        </TouchableOpacity>
                      );
                    }
                  )}
                </View>
              </>
            ) : (
              <>
                <Text
                  style={
                    styles.reason
                  }
                >
                  A strong match for what
                  you told Deci.
                </Text>

                {address ? (
                  <Text
                    style={
                      styles.address
                    }
                  >
                    {address}
                  </Text>
                ) : null}

                <View
                  style={
                    styles.metaRow
                  }
                >
                  {metaItems.map(
                    (
                      item,
                      index
                    ) => (
                      <View
                        key={`${item}-${index}`}
                        style={
                          styles.metaItem
                        }
                      >
                        {index >
                          0 && (
                          <View
                            style={
                              styles.metaDot
                            }
                          />
                        )}

                        <Text
                          style={
                            styles.metaText
                          }
                        >
                          {item}
                        </Text>
                      </View>
                    )
                  )}
                </View>

                {openNow ===
                  true && (
                  <Text
                    style={
                      styles.availabilityText
                    }
                  >
                    {closeLabel
                      ? `Open · closes ${closeLabel}`
                      : "Open now"}
                  </Text>
                )}

                {Number.isFinite(
                  durationMin
                ) &&
                  Number.isFinite(
                    durationMax
                  ) && (
                    <Text
                      style={
                        styles.durationText
                      }
                    >
                      Expected{" "}
                      {formatDuration(
                        durationMin,
                        durationMax
                      )}
                    </Text>
                  )}

                {reviews !==
                  undefined &&
                  Number.isFinite(
                    reviews
                  ) && (
                    <Text
                      style={
                        styles.reviewText
                      }
                    >
                      {reviews.toLocaleString()}{" "}
                      Google ratings
                    </Text>
                  )}
              </>
            )}

            <TouchableOpacity
              style={
                styles.primaryButton
              }
              activeOpacity={
                0.86
              }
              onPress={
                handleLetsGo
              }
            >
              <Text
                style={
                  styles.primaryButtonText
                }
              >
                {isItinerary
                  ? "Start here"
                  : "Let’s go"}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={
                styles.secondaryButton
              }
              activeOpacity={
                0.75
              }
              onPress={
                handleTryAnother
              }
            >
              <Text
                style={
                  styles.secondaryButtonText
                }
              >
                Try another
              </Text>
            </TouchableOpacity>

            {useGooglePhoto && (
              <TouchableOpacity
                style={
                  styles.attributionRow
                }
                activeOpacity={
                  0.65
                }
                onPress={
                  handlePhotoCredit
                }
              >
                {photoAuthorAvatar ? (
                  <Image
                    source={{
                      uri:
                        normalizeExternalUri(
                          photoAuthorAvatar
                        ),
                    }}
                    style={
                      styles.attributionAvatar
                    }
                  />
                ) : null}

                <Text
                  style={
                    styles.photoCredit
                  }
                  numberOfLines={
                    1
                  }
                >
                  {photoAuthorName
                    ? `${photoAuthorName} · Google Maps`
                    : "Google Maps"}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </SafeAreaView>
      </ImageBackground>
    </View>
  );
}

const styles =
  StyleSheet.create({
    screen: {
      flex: 1,

      backgroundColor:
        COLORS.charcoal,
    },

    background: {
      flex: 1,

      backgroundColor:
        COLORS.charcoal,
    },

    darkOverlay: {
      ...StyleSheet.absoluteFill,

      backgroundColor:
        "rgba(0,0,0,0.18)",
    },

    topGradient: {
      position:
        "absolute",

      top: 0,
      left: 0,
      right: 0,

      height:
        180,
    },

    bottomGradient: {
      position:
        "absolute",

      left: 0,
      right: 0,
      bottom: 0,

      height:
        "90%",
    },

    safeArea: {
      flex: 1,
    },

    header: {
      paddingTop:
        8,

      paddingHorizontal:
        24,
    },

    content: {
      flex: 1,

      justifyContent:
        "flex-end",

      paddingHorizontal:
        28,

      paddingBottom:
        20,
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

      textShadowColor:
        "rgba(0,0,0,0.70)",

      textShadowOffset: {
        width: 0,
        height: 1,
      },

      textShadowRadius:
        3,
    },

    title: {
      marginTop:
        10,

      maxWidth:
        370,

      color:
        COLORS.white,

      fontSize:
        40,

      lineHeight:
        44,

      fontWeight:
        "700",

      letterSpacing:
        -1.1,

      textShadowColor:
        "rgba(0,0,0,0.82)",

      textShadowOffset: {
        width: 0,
        height: 2,
      },

      textShadowRadius:
        5,
    },

    planSummary: {
      marginTop:
        10,

      color:
        "rgba(255,255,255,0.90)",

      fontSize:
        14,

      fontWeight:
        "600",

      textShadowColor:
        "rgba(0,0,0,0.75)",

      textShadowOffset: {
        width: 0,
        height: 1,
      },

      textShadowRadius:
        3,
    },

    stopList: {
      marginTop:
        18,

      gap:
        12,
    },

    stopRow: {
      flexDirection:
        "row",

      alignItems:
        "center",

      minHeight:
        54,
    },

    stopNumber: {
      width:
        30,

      height:
        30,

      borderRadius:
        15,

      marginRight:
        12,

      alignItems:
        "center",

      justifyContent:
        "center",

      backgroundColor:
        "rgba(255,255,255,0.14)",

      borderWidth:
        1,

      borderColor:
        "rgba(255,255,255,0.24)",
    },

    stopNumberText: {
      color:
        COLORS.white,

      fontSize:
        12,

      fontWeight:
        "800",
    },

    stopContent: {
      flex:
        1,
    },

    stopRole: {
      color:
        COLORS.coral,

      fontSize:
        9.5,

      fontWeight:
        "800",

      letterSpacing:
        0.7,

      textTransform:
        "uppercase",
    },

    stopName: {
      marginTop:
        2,

      color:
        COLORS.white,

      fontSize:
        15,

      lineHeight:
        19,

      fontWeight:
        "700",

      textShadowColor:
        "rgba(0,0,0,0.75)",

      textShadowOffset: {
        width: 0,
        height: 1,
      },

      textShadowRadius:
        3,
    },

    stopMeta: {
      marginTop:
        2,

      color:
        "rgba(255,255,255,0.72)",

      fontSize:
        11.5,

      lineHeight:
        15,
    },

    reason: {
      marginTop:
        16,

      maxWidth:
        355,

      color:
        "rgba(255,255,255,0.96)",

      fontSize:
        17,

      lineHeight:
        25,

      textShadowColor:
        "rgba(0,0,0,0.78)",

      textShadowOffset: {
        width: 0,
        height: 1,
      },

      textShadowRadius:
        4,
    },

    address: {
      marginTop:
        12,

      color:
        "rgba(255,255,255,0.78)",

      fontSize:
        13,

      lineHeight:
        19,
    },

    metaRow: {
      marginTop:
        18,

      flexDirection:
        "row",

      alignItems:
        "center",

      flexWrap:
        "wrap",
    },

    metaItem: {
      flexDirection:
        "row",

      alignItems:
        "center",
    },

    metaText: {
      color:
        "rgba(255,255,255,0.96)",

      fontSize:
        14,

      fontWeight:
        "700",
    },

    metaDot: {
      width:
        3,

      height:
        3,

      marginHorizontal:
        8,

      borderRadius:
        999,

      backgroundColor:
        "rgba(255,255,255,0.60)",
    },

    availabilityText: {
      marginTop:
        9,

      color:
        "rgba(255,255,255,0.92)",

      fontSize:
        13,

      fontWeight:
        "600",
    },

    durationText: {
      marginTop:
        3,

      color:
        "rgba(255,255,255,0.76)",

      fontSize:
        12.5,
    },

    reviewText: {
      marginTop:
        6,

      color:
        "rgba(255,255,255,0.66)",

      fontSize:
        12,
    },

    primaryButton: {
      height:
        58,

      marginTop:
        22,

      borderRadius:
        18,

      backgroundColor:
        COLORS.cream,

      alignItems:
        "center",

      justifyContent:
        "center",
    },

    primaryButtonText: {
      color:
        COLORS.charcoal,

      fontSize:
        17,

      fontWeight:
        "700",
    },

    secondaryButton: {
      height:
        42,

      marginTop:
        7,

      alignItems:
        "center",

      justifyContent:
        "center",
    },

    secondaryButtonText: {
      color:
        "rgba(255,255,255,0.88)",

      fontSize:
        15,

      fontWeight:
        "600",
    },

    attributionRow: {
      alignSelf:
        "center",

      marginTop:
        1,

      minHeight:
        20,

      paddingHorizontal:
        6,

      paddingVertical:
        2,

      flexDirection:
        "row",

      alignItems:
        "center",

      gap:
        4,

      opacity:
        0.62,
    },

    attributionAvatar: {
      width:
        14,

      height:
        14,

      borderRadius:
        7,

      backgroundColor:
        "rgba(255,255,255,0.12)",
    },

    photoCredit: {
      maxWidth:
        240,

      color:
        "rgba(255,255,255,0.72)",

      fontSize:
        9.5,

      lineHeight:
        12,
    },
  });
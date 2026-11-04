import * as Location from "expo-location";

export type UserLocation = {
  latitude: number;
  longitude: number;
  city?: string;
  region?: string;
  country?: string;
};

export async function getUserLocation(): Promise<UserLocation> {
  const { status } = await Location.requestForegroundPermissionsAsync();

  if (status !== "granted") {
    throw new Error("Location permission was not granted.");
  }

  const position = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });

  const { latitude, longitude } = position.coords;

  const places = await Location.reverseGeocodeAsync({
    latitude,
    longitude,
  });

  const place = places[0];

  return {
    latitude,
    longitude,
    city: place?.city ?? place?.subregion ?? undefined,
    region: place?.region ?? undefined,
    country: place?.country ?? undefined,
  };
}
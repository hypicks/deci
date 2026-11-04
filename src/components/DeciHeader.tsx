import { router } from "expo-router";
import {
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

import DeciWordmark from "../../assets/branding/deci-wordmark.svg";

type DeciHeaderProps = {
  backOnLogo?: boolean;
  weatherText?: string;
  dark?: boolean;
};

export default function DeciHeader({
  backOnLogo = false,
  weatherText,
  dark = false,
}: DeciHeaderProps) {
  const secondaryColor = dark
    ? "rgba(255,255,255,0.88)"
    : "rgba(16,17,20,0.68)";

  const logo = (
    <View style={styles.wordmarkCrop}>
      <DeciWordmark
        width={60}
        height={36}
        style={styles.wordmark}
      />
    </View>
  );

  return (
    <View style={styles.container}>
      {backOnLogo ? (
        <TouchableOpacity
          activeOpacity={0.72}
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={styles.logoButton}
        >
          {logo}
        </TouchableOpacity>
      ) : (
        logo
      )}

      {weatherText && (
        <Text
          style={[
            styles.weatherText,
            {
              color: secondaryColor,
            },
          ]}
        >
          {weatherText}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "flex-start",
  },

  logoButton: {
    alignSelf: "flex-start",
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
    fontSize: 12.5,
    lineHeight: 16,
    fontWeight: "600",
    letterSpacing: -0.1,
  },
});
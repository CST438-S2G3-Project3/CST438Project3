import { SunsetBackground } from "@/components/sunset-art";
import { Redirect, Slot } from "expo-router";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { Navbar } from "@/components/navbar";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { useAuthSession } from "@/hooks/use-auth-session";

export default function AuthenticatedLayout() {
  const { isSignedIn, isAuthReady } = useAuthSession();

  if (!isAuthReady) {
    return (
      <ThemedView style={styles.loading}>
        <ActivityIndicator />

        <ThemedText>Loading...</ThemedText>
      </ThemedView>
    );
  }

  if (!isSignedIn) {
    return <Redirect href="/" />;
  }

  return (
    <SunsetBackground>
      <Navbar />

      <View style={styles.content}>
        <Slot />
      </View>
    </SunsetBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  content: {
    flex: 1,
  },

  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});

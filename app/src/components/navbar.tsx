import { PalmLogo } from "@/components/sunset-art";
import { SunsetPressable as Pressable } from "@/components/sunset-pressable";
import { Sunset, SunsetStyles } from "@/constants/sunset";
import { Link, router } from "expo-router";
import { StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { Spacing } from "@/constants/theme";
import { supabase } from "@/lib/supabase";

export function Navbar() {
  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error("Failed to sign out:", error);
      return;
    }

    router.replace("/");
  };

  return (
    <ThemedView style={styles.navbar}>
      <Link href="/home" asChild>
        <Pressable style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <PalmLogo />
          <ThemedText type="subtitle" style={styles.brand}>
            Trip Advisor
          </ThemedText>
        </Pressable>
      </Link>

      <View style={styles.links}>
        <Link href="/trips" asChild>
          <Pressable style={styles.link}>
            <ThemedText>Trips</ThemedText>
          </Pressable>
        </Link>

        <Link href="/ActivitiesScreen" asChild>
          <Pressable style={styles.link}>
            <ThemedText>Activities</ThemedText>
          </Pressable>
        </Link>

        <Link href="/destinations" asChild>
          <Pressable style={styles.link}>
            <ThemedText>Destinations</ThemedText>
          </Pressable>
        </Link>

        <Link href="/account" asChild>
          <Pressable style={styles.link}>
            <ThemedText>Account</ThemedText>
          </Pressable>
        </Link>

        <Pressable style={styles.logoutButton} onPress={handleLogout}>
          <ThemedText style={styles.logoutText}>Logout</ThemedText>
        </Pressable>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  navbar: {
    width: "100%",
    minHeight: 64,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing.four,
    backgroundColor: "rgba(25, 15, 36, 0.96)", borderBottomColor: Sunset.pink, borderBottomWidth: 2, gap: 12, paddingVertical: 14,
  },

  brand: {
    fontWeight: "700",
    fontSize: 25, lineHeight: 32, letterSpacing: -0.6,
  },

  links: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 6,
  },

  link: {
    paddingVertical: Spacing.two,
    minHeight: 44, paddingHorizontal: 12, justifyContent: "center", borderRadius: 10,
  },

  logoutButton: {
    ...SunsetStyles.button,
  },

  logoutText: {
    ...SunsetStyles.buttonText,
  },
});

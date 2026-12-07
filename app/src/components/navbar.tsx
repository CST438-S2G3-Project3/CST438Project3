import { Link, router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";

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
        <Pressable>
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
    paddingVertical: Spacing.two,

    borderBottomWidth: 1,
    borderBottomColor: "#333",
  },

  brand: {
    fontWeight: "700",
  },

  links: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: Spacing.three,
  },

  link: {
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.one,
  },

  logoutButton: {
    backgroundColor: "#dc2626",
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.two,
  },

  logoutText: {
    color: "#ffffff",
    fontWeight: "600",
  },
});

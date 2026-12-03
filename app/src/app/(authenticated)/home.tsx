import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { Spacing } from "@/constants/theme";
import { apiFetch } from "@/lib/api";

type Trip = {
  id: string;
  userId: string;
  name: string;
  startDate: string | null;
  endDate: string | null;
  createdAt: string | null;
};

export default function HomeScreen() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loadingTrips, setLoadingTrips] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ---------------------------------------------------------
  // GET ALL TRIPS
  // GET /api/v1/trips
  // ---------------------------------------------------------

  const fetchTrips = useCallback(async () => {
    try {
      setError(null);

      const response = await apiFetch("/api/v1/trips");

      if (!response.ok) {
        throw new Error(
          `Failed to load trips. Server returned ${response.status}.`,
        );
      }

      const data: Trip[] = await response.json();

      // The landing page should show upcoming trips only.
      // Trips without an end date are retained because they may
      // still represent upcoming/planned trips.
      const today = getToday();

      const upcomingTrips = data
        .filter((trip) => {
          if (trip.endDate) {
            return trip.endDate >= today;
          }

          if (trip.startDate) {
            return trip.startDate >= today;
          }

          return true;
        })
        .sort((a, b) => {
          if (!a.startDate && !b.startDate) {
            return 0;
          }

          if (!a.startDate) {
            return 1;
          }

          if (!b.startDate) {
            return -1;
          }

          return a.startDate.localeCompare(b.startDate);
        });

      setTrips(upcomingTrips);
    } catch (err) {
      console.error("Failed to fetch trips:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading trips.",
      );
    } finally {
      setLoadingTrips(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchTrips();
  }, [fetchTrips]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchTrips();
  };

  // ---------------------------------------------------------
  // PAGE
  // ---------------------------------------------------------

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.content}>
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
          }
        >
          {/* HEADER */}

          <View style={styles.header}>
            <View style={styles.headerText}>
              <ThemedText type="title">Upcoming Trips</ThemedText>

              <ThemedText style={styles.subtitle}>
                See where the community is headed next.
              </ThemedText>
            </View>

            <Pressable
              style={styles.refreshButton}
              onPress={handleRefresh}
              disabled={refreshing}
            >
              <ThemedText style={styles.buttonText}>
                {refreshing ? "Refreshing..." : "Refresh"}
              </ThemedText>
            </Pressable>
          </View>

          {/* TRIPS LOADING */}

          {loadingTrips ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" />

              <ThemedText>Loading upcoming trips...</ThemedText>
            </View>
          ) : null}

          {/* ERROR */}

          {!loadingTrips && error ? (
            <ThemedView type="backgroundElement" style={styles.messageCard}>
              <ThemedText type="subtitle">Unable to load trips</ThemedText>

              <ThemedText>{error}</ThemedText>

              <Pressable style={styles.retryButton} onPress={fetchTrips}>
                <ThemedText style={styles.buttonText}>Try Again</ThemedText>
              </Pressable>
            </ThemedView>
          ) : null}

          {/* EMPTY STATE */}

          {!loadingTrips && !error && trips.length === 0 ? (
            <ThemedView type="backgroundElement" style={styles.messageCard}>
              <ThemedText type="subtitle">No upcoming trips</ThemedText>

              <ThemedText style={styles.secondaryText}>
                There are no upcoming community trips yet.
              </ThemedText>
            </ThemedView>
          ) : null}

          {/* ALL USERS' UPCOMING TRIPS */}

          {!loadingTrips &&
            !error &&
            trips.map((trip) => <TripCard key={trip.id} trip={trip} />)}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

// =========================================================
// TRIP CARD
// =========================================================

function TripCard({ trip }: { trip: Trip }) {
  return (
    <ThemedView type="backgroundElement" style={styles.tripCard}>
      <ThemedText type="subtitle">{trip.name}</ThemedText>

      <View style={styles.tripDetails}>
        <View style={styles.detailRow}>
          <ThemedText style={styles.label}>Start</ThemedText>

          <ThemedText>{formatDate(trip.startDate)}</ThemedText>
        </View>

        <View style={styles.detailRow}>
          <ThemedText style={styles.label}>End</ThemedText>

          <ThemedText>{formatDate(trip.endDate)}</ThemedText>
        </View>
      </View>
    </ThemedView>
  );
}

// =========================================================
// DATE HELPERS
// =========================================================

function getToday() {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDate(date: string | null) {
  if (!date) {
    return "Not set";
  }

  const parsedDate = new Date(`${date}T00:00:00`);

  return parsedDate.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

// =========================================================
// STYLES
// =========================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  content: {
    flex: 1,
    width: "100%",
    maxWidth: 900,
    alignSelf: "center",
    paddingHorizontal: Spacing.four,
  },

  scrollView: {
    flex: 1,
  },

  scrollContent: {
    gap: Spacing.three,
    paddingTop: Spacing.four,
    paddingBottom: 40,
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: Spacing.three,
    marginBottom: Spacing.two,
  },

  headerText: {
    flex: 1,
  },

  subtitle: {
    marginTop: Spacing.one,
    opacity: 0.65,
  },

  refreshButton: {
    backgroundColor: "#2563eb",
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.two,
  },

  retryButton: {
    backgroundColor: "#2563eb",
    alignSelf: "flex-start",
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.two,
    marginTop: Spacing.one,
  },

  buttonText: {
    color: "#ffffff",
    fontWeight: "600",
  },

  loadingContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
    gap: Spacing.three,
  },

  messageCard: {
    padding: Spacing.four,
    borderRadius: Spacing.three,
    gap: Spacing.two,
  },

  secondaryText: {
    opacity: 0.65,
  },

  tripCard: {
    padding: Spacing.four,
    borderRadius: Spacing.three,
    gap: Spacing.three,
  },

  tripDetails: {
    gap: Spacing.two,
  },

  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: Spacing.three,
  },

  label: {
    opacity: 0.6,
    fontWeight: "600",
  },

  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.three,
  },
});

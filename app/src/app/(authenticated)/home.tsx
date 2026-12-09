import { SunsetPressable as Pressable } from "@/components/sunset-pressable";
import { Sunset, SunsetStyles } from "@/constants/sunset";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Modal,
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

type Destination = {
  id: string;
  tripId: string;
  name: string;
  location: string | null;
};
type Activity = {
  id: string;
  destinationId: string;
  title: string;
  scheduledAt: string | null;
  createdAt: string;
};
type ItineraryDestination = Destination & { activities: Activity[] };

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
  const [modalVisible, setModalVisible] = useState(false);
  const [itinerary, setItinerary] = useState<ItineraryDestination[]>([]);
  const [itineraryLoading, setItineraryLoading] = useState(false);
  const [itineraryError, setItineraryError] = useState<string | null>(null);

  const openItinerary = async () => {
    setModalVisible(true);
    setItineraryLoading(true);
    setItineraryError(null);
    try {
      const destinationResponse = await apiFetch(
        `/api/v1/trips/${encodeURIComponent(trip.id)}/destinations/public`,
      );
      if (!destinationResponse.ok)
        throw new Error(
          `Failed to load destinations. Server returned ${destinationResponse.status}.`,
        );
      const destinations: Destination[] = await destinationResponse.json();
      const data = await Promise.all(
        destinations.map(async (destination) => {
          const response = await apiFetch(
            `/api/v1/activities?destinationId=${encodeURIComponent(destination.id)}`,
          );
          if (!response.ok)
            throw new Error(
              `Failed to load activities for ${destination.name}. Server returned ${response.status}.`,
            );
          const activities: Activity[] = await response.json();
          return {
            ...destination,
            activities: [...activities].sort((a, b) => {
              if (!a.scheduledAt && !b.scheduledAt) return 0;
              if (!a.scheduledAt) return 1;
              if (!b.scheduledAt) return -1;
              return a.scheduledAt.localeCompare(b.scheduledAt);
            }),
          };
        }),
      );
      setItinerary(data);
    } catch (err) {
      console.error("Failed to load itinerary:", err);
      setItineraryError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading the itinerary.",
      );
    } finally {
      setItineraryLoading(false);
    }
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`View itinerary for ${trip.name}`}
        onPress={() => {
          void openItinerary();
        }}
      >
        <ThemedView type="backgroundElement" style={styles.tripCard}>
          <View>
            <ThemedText type="subtitle">{trip.name}</ThemedText>
          </View>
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
      </Pressable>
      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <ThemedView type="backgroundElement" style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleArea}>
                <ThemedText type="title">{trip.name}</ThemedText>
                <ThemedText style={styles.secondaryText}>
                  {formatDate(trip.startDate)} - {formatDate(trip.endDate)}
                </ThemedText>
              </View>
              <Pressable
                style={styles.closeButton}
                onPress={() => setModalVisible(false)}
              >
                <ThemedText style={styles.buttonText}>Close</ThemedText>
              </Pressable>
            </View>
            <ScrollView
              style={styles.modalScroll}
              contentContainerStyle={styles.modalContent}
            >
              {itineraryLoading ? (
                <View style={styles.modalLoading}>
                  <ActivityIndicator size="large" />
                  <ThemedText>Loading itinerary...</ThemedText>
                </View>
              ) : itineraryError ? (
                <View style={styles.modalMessage}>
                  <ThemedText style={styles.errorText}>
                    {itineraryError}
                  </ThemedText>
                  <Pressable
                    style={styles.retryButton}
                    onPress={() => {
                      void openItinerary();
                    }}
                  >
                    <ThemedText style={styles.buttonText}>Try Again</ThemedText>
                  </Pressable>
                </View>
              ) : itinerary.length === 0 ? (
                <ThemedText>
                  No destinations have been added to this trip yet.
                </ThemedText>
              ) : (
                itinerary.map((destination, index) => (
                  <View
                    key={destination.id}
                    style={styles.itineraryDestination}
                  >
                    <ThemedText style={styles.itineraryNumber}>
                      Destination {index + 1}
                    </ThemedText>
                    <ThemedText type="subtitle">{destination.name}</ThemedText>
                    {destination.location ? (
                      <ThemedText style={styles.secondaryText}>
                        {destination.location}
                      </ThemedText>
                    ) : null}
                    <View style={styles.activityList}>
                      {destination.activities.length === 0 ? (
                        <ThemedText style={styles.secondaryText}>
                          No activities scheduled.
                        </ThemedText>
                      ) : (
                        destination.activities.map((activity) => (
                          <View key={activity.id} style={styles.activityRow}>
                            <View style={styles.activityDot} />
                            <View style={styles.activityText}>
                              <ThemedText style={styles.activityTitle}>
                                {activity.title}
                              </ThemedText>
                              <ThemedText style={styles.secondaryText}>
                                {formatDateTime(activity.scheduledAt)}
                              </ThemedText>
                            </View>
                          </View>
                        ))
                      )}
                    </View>
                  </View>
                ))
              )}
            </ScrollView>
          </ThemedView>
        </View>
      </Modal>
    </>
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

function formatDateTime(date: string | null) {
  if (!date) return "Not scheduled";
  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return "Invalid date";
  return parsedDate.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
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
    flexWrap: "wrap",
  },

  headerText: {
    flex: 1,
  },

  subtitle: {
    marginTop: Spacing.one,
    opacity: 1,
    color: Sunset.muted,
  },

  refreshButton: {
    ...SunsetStyles.button,
  },

  retryButton: {
    alignSelf: "flex-start",
    marginTop: Spacing.one,
    ...SunsetStyles.button,
  },

  buttonText: {
    ...SunsetStyles.buttonText,
  },

  loadingContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
    gap: Spacing.three,
  },

  messageCard: {
    padding: Spacing.four,
    gap: Spacing.two,
    ...SunsetStyles.panel,
  },

  secondaryText: {
    opacity: 1,
    color: Sunset.muted,
  },

  tripCard: {
    padding: Spacing.four,
    gap: Spacing.three,
    ...SunsetStyles.panel,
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
    fontWeight: "600",
    opacity: 1,
    color: Sunset.muted,
  },

  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.68)",
    justifyContent: "center",
    padding: 20,
  },
  modalCard: {
    width: "100%",
    maxWidth: 720,
    maxHeight: "85%",
    alignSelf: "center",
    padding: 20,
    ...SunsetStyles.panel,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 16,
    marginBottom: 16,
  },
  modalTitleArea: { flex: 1 },
  closeButton: { ...SunsetStyles.button },
  modalScroll: { flexGrow: 0 },
  modalContent: { gap: 16, paddingBottom: 8 },
  modalLoading: { alignItems: "center", paddingVertical: 40, gap: 12 },
  modalMessage: { gap: 12 },
  errorText: { color: "#ffa9c1" },
  itineraryDestination: { gap: 6, padding: 16, ...SunsetStyles.panel },
  itineraryNumber: { color: Sunset.muted, fontWeight: "600", fontSize: 12 },
  activityList: { gap: 12, marginTop: 10 },
  activityRow: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  activityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Sunset.peach,
    marginTop: 7,
  },
  activityText: { flex: 1, gap: 2 },
  activityTitle: { fontWeight: "600" },

  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.three,
  },
});

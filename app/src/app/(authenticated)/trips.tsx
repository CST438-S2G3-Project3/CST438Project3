import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { authenticatedFetch } from "@/lib/api";

// =========================================================
// TYPES
// =========================================================

type Trip = {
  id: string;
  userId: string;
  name: string;
  startDate: string | null;
  endDate: string | null;
  createdAt: string | null;
};

type CreateTripRequest = {
  name: string;
  startDate: string | null;
  endDate: string | null;
};

// =========================================================
// TRIPS SCREEN
// =========================================================

export default function TripsScreen() {
  const [trips, setTrips] = useState<Trip[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [creating, setCreating] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createMessage, setCreateMessage] = useState<string | null>(null);

  // ---------------------------------------------------------
  // Create Trip form state
  // ---------------------------------------------------------

  const [name, setName] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // ---------------------------------------------------------
  // GET current user's trips
  // GET /api/v1/trips/me
  // ---------------------------------------------------------

  const fetchTrips = useCallback(async () => {
    try {
      setError(null);

      const response = await authenticatedFetch("/api/v1/trips/me");

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error(
            "Your login session has expired. Please sign in again.",
          );
        }

        throw new Error(
          `Failed to load trips. Server returned ${response.status}.`,
        );
      }

      const data: Trip[] = await response.json();

      setTrips(data);
    } catch (err) {
      console.error("Failed to fetch trips:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading trips.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchTrips();
  }, [fetchTrips]);

  // ---------------------------------------------------------
  // REFRESH
  // ---------------------------------------------------------

  const handleRefresh = () => {
    setRefreshing(true);
    fetchTrips();
  };

  // ---------------------------------------------------------
  // POST current user's trip
  // POST /api/v1/trips
  // ---------------------------------------------------------

  const handleCreateTrip = async () => {
    setCreateError(null);
    setCreateMessage(null);

    if (!name.trim()) {
      setCreateError("Trip name is required.");
      return;
    }

    if (startDate.trim() && !isValidDate(startDate.trim())) {
      setCreateError("Start date must use the format YYYY-MM-DD.");
      return;
    }

    if (endDate.trim() && !isValidDate(endDate.trim())) {
      setCreateError("End date must use the format YYYY-MM-DD.");
      return;
    }

    if (
      startDate.trim() &&
      endDate.trim() &&
      endDate.trim() < startDate.trim()
    ) {
      setCreateError("End date cannot be before the start date.");
      return;
    }

    const request: CreateTripRequest = {
      name: name.trim(),
      startDate: startDate.trim() || null,
      endDate: endDate.trim() || null,
    };

    try {
      setCreating(true);

      const response = await authenticatedFetch("/api/v1/trips", {
        method: "POST",
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error(
            "Your login session has expired. Please sign in again.",
          );
        }

        throw new Error(
          `Failed to create trip. Server returned ${response.status}.`,
        );
      }

      const createdTrip: Trip = await response.json();

      setCreateMessage(`Created "${createdTrip.name}".`);

      // Clear the form after a successful POST.
      setName("");
      setStartDate("");
      setEndDate("");

      // Reload the current user's trips so the newly created
      // trip appears immediately.
      await fetchTrips();
    } catch (err) {
      console.error("Failed to create trip:", err);

      setCreateError(
        err instanceof Error
          ? err.message
          : "Something went wrong while creating the trip.",
      );
    } finally {
      setCreating(false);
    }
  };

  // ---------------------------------------------------------
  // INITIAL LOADING SCREEN
  // ---------------------------------------------------------

  if (loading) {
    return (
      <ThemedView style={styles.container}>
        <SafeAreaView style={styles.centered}>
          <ActivityIndicator size="large" />

          <ThemedText style={styles.loadingText}>
            Loading your trips...
          </ThemedText>
        </SafeAreaView>
      </ThemedView>
    );
  }

  // ---------------------------------------------------------
  // PAGE
  // ---------------------------------------------------------

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          style={styles.tripList}
          contentContainerStyle={styles.tripListContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
          }
        >
          {/* -------------------------------------------------
              HEADER
          -------------------------------------------------- */}

          <View style={styles.header}>
            <View>
              <ThemedText type="title">My Trips</ThemedText>

              <ThemedText style={styles.subtitle}>
                Your upcoming and saved trips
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

          {/* -------------------------------------------------
              CREATE TRIP FORM
          -------------------------------------------------- */}

          <ThemedView type="backgroundElement" style={styles.createContainer}>
            <ThemedText type="subtitle">Create a Trip</ThemedText>

            <ThemedText style={styles.formDescription}>
              Add a new trip to your account.
            </ThemedText>

            {/* Trip name */}

            <View style={styles.formGroup}>
              <ThemedText style={styles.formLabel}>Trip Name</ThemedText>

              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="Paris Vacation"
                placeholderTextColor="#888"
                editable={!creating}
              />
            </View>

            {/* Dates */}

            <View style={styles.dateRow}>
              <View style={styles.dateField}>
                <ThemedText style={styles.formLabel}>Start Date</ThemedText>

                <TextInput
                  style={styles.input}
                  value={startDate}
                  onChangeText={setStartDate}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor="#888"
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!creating}
                />
              </View>

              <View style={styles.dateField}>
                <ThemedText style={styles.formLabel}>End Date</ThemedText>

                <TextInput
                  style={styles.input}
                  value={endDate}
                  onChangeText={setEndDate}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor="#888"
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!creating}
                />
              </View>
            </View>

            {/* Create error */}

            {createError ? (
              <ThemedText style={styles.errorText}>{createError}</ThemedText>
            ) : null}

            {/* Create success */}

            {createMessage ? (
              <ThemedText style={styles.successText}>
                {createMessage}
              </ThemedText>
            ) : null}

            {/* Create button */}

            <Pressable
              style={[styles.createButton, creating && styles.disabledButton]}
              onPress={handleCreateTrip}
              disabled={creating}
            >
              {creating ? (
                <View style={styles.creatingContent}>
                  <ActivityIndicator />

                  <ThemedText style={styles.buttonText}>Creating...</ThemedText>
                </View>
              ) : (
                <ThemedText style={styles.buttonText}>Create Trip</ThemedText>
              )}
            </Pressable>
          </ThemedView>

          {/* -------------------------------------------------
              GET ERROR
          -------------------------------------------------- */}

          {error ? (
            <View style={styles.errorContainer}>
              <ThemedText style={styles.errorTitle}>
                Unable to load trips
              </ThemedText>

              <ThemedText>{error}</ThemedText>

              <Pressable style={styles.retryButton} onPress={fetchTrips}>
                <ThemedText style={styles.buttonText}>Try Again</ThemedText>
              </Pressable>
            </View>
          ) : null}

          {/* -------------------------------------------------
              EMPTY STATE
          -------------------------------------------------- */}

          {!error && trips.length === 0 ? (
            <View style={styles.emptyContainer}>
              <ThemedText type="subtitle">No trips yet</ThemedText>

              <ThemedText style={styles.emptyText}>
                Create your first trip using the form above.
              </ThemedText>
            </View>
          ) : null}

          {/* -------------------------------------------------
              TRIP LIST
          -------------------------------------------------- */}

          {!error &&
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
      <View style={styles.tripCardHeader}>
        <ThemedText type="subtitle">{trip.name}</ThemedText>
      </View>

      <Pressable
        accessibilityRole="button"
        style={[styles.refreshButton, { alignSelf: "flex-start", marginBottom: 16 }]}
        onPress={() => router.push({
          pathname: "/destinations",
          params: { tripId: trip.id },
        })}
      >
        <ThemedText style={styles.buttonText}>Destinations</ThemedText>
      </Pressable>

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

function isValidDate(date: string) {
  // Validate YYYY-MM-DD format first.
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return false;
  }

  const parsedDate = new Date(`${date}T00:00:00`);

  if (Number.isNaN(parsedDate.getTime())) {
    return false;
  }

  // Make sure JavaScript did not silently normalize an
  // invalid date such as 2026-02-31.
  const [year, month, day] = date.split("-").map(Number);

  return (
    parsedDate.getFullYear() === year &&
    parsedDate.getMonth() + 1 === month &&
    parsedDate.getDate() === day
  );
}

// =========================================================
// STYLES
// =========================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  safeArea: {
    flex: 1,
    width: "100%",
    maxWidth: 900,
    alignSelf: "center",
    paddingHorizontal: 24,
  },

  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  loadingText: {
    marginTop: 16,
  },

  // -------------------------------------------------------
  // HEADER
  // -------------------------------------------------------

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 24,
    paddingBottom: 24,
    gap: 16,
  },

  subtitle: {
    marginTop: 6,
    opacity: 0.65,
  },

  refreshButton: {
    backgroundColor: "#2196F3",
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 8,
  },

  buttonText: {
    color: "#ffffff",
    fontWeight: "600",
  },

  // -------------------------------------------------------
  // SCROLL VIEW
  // -------------------------------------------------------

  tripList: {
    flex: 1,
  },

  tripListContent: {
    gap: 16,
    paddingBottom: 40,
  },

  // -------------------------------------------------------
  // CREATE FORM
  // -------------------------------------------------------

  createContainer: {
    padding: 20,
    borderRadius: 14,
    gap: 16,
  },

  formDescription: {
    opacity: 0.65,
  },

  formGroup: {
    gap: 6,
  },

  formLabel: {
    fontWeight: "600",
    opacity: 0.75,
  },

  input: {
    borderWidth: 1,
    borderColor: "#555",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    color: "#ffffff",
    backgroundColor: "#181818",
  },

  dateRow: {
    flexDirection: "row",
    gap: 12,
  },

  dateField: {
    flex: 1,
    gap: 6,
  },

  createButton: {
    backgroundColor: "#2196F3",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 8,
  },

  disabledButton: {
    opacity: 0.5,
  },

  creatingContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  errorText: {
    color: "#ff6b6b",
  },

  successText: {
    color: "#6fcf97",
  },

  // -------------------------------------------------------
  // TRIP CARDS
  // -------------------------------------------------------

  tripCard: {
    padding: 20,
    borderRadius: 14,
  },

  tripCardHeader: {
    marginBottom: 16,
  },

  tripDetails: {
    gap: 10,
  },

  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 20,
  },

  label: {
    opacity: 0.6,
    fontWeight: "600",
  },

  // -------------------------------------------------------
  // EMPTY / ERROR STATES
  // -------------------------------------------------------

  emptyContainer: {
    alignItems: "center",
    paddingVertical: 80,
  },

  emptyText: {
    marginTop: 8,
    opacity: 0.6,
  },

  errorContainer: {
    padding: 24,
    borderRadius: 14,
    gap: 12,
  },

  errorTitle: {
    fontWeight: "700",
  },

  retryButton: {
    backgroundColor: "#2196F3",
    alignSelf: "flex-start",
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 8,
    marginTop: 8,
  },
});

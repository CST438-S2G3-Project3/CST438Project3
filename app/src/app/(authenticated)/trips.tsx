import { SunsetPressable as Pressable } from "@/components/sunset-pressable";
import { Sunset, SunsetStyles } from "@/constants/sunset";
import DateTimePicker, {
  DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import { router } from "expo-router";
import { createElement, useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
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

type ItineraryDestination = Destination & {
  activities: Activity[];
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
  const [startDate, setStartDate] = useState(() => getTodayDateString());
  const [endDate, setEndDate] = useState(() => getTodayDateString());
  const [showStartDatePicker, setShowStartDatePicker] = useState(false);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);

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

    const today = getTodayDateString();

    const request: CreateTripRequest = {
      name: name.trim(),
      startDate: startDate.trim() || today,
      endDate: endDate.trim() || today,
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
      const today = getTodayDateString();
      setStartDate(today);
      setEndDate(today);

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

                {Platform.OS === "web" ? (
                  <WebDateInput
                    value={startDate}
                    onChange={setStartDate}
                    disabled={creating}
                    ariaLabel="Start date"
                  />
                ) : (
                  <>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Choose start date"
                      style={styles.datePickerButton}
                      disabled={creating}
                      onPress={() => setShowStartDatePicker(true)}
                    >
                      <ThemedText
                        style={
                          startDate
                            ? styles.datePickerText
                            : styles.datePickerPlaceholder
                        }
                      >
                        {startDate
                          ? formatDate(startDate)
                          : "Choose start date"}
                      </ThemedText>
                    </Pressable>

                    {showStartDatePicker ? (
                      <DateTimePicker
                        value={dateStringToDate(startDate)}
                        mode="date"
                        display="default"
                        onChange={(
                          event: DateTimePickerEvent,
                          selectedDate?: Date,
                        ) => {
                          setShowStartDatePicker(Platform.OS === "ios");
                          if (event.type === "set" && selectedDate) {
                            setStartDate(dateToDateString(selectedDate));
                          }
                        }}
                      />
                    ) : null}
                  </>
                )}
              </View>

              <View style={styles.dateField}>
                <ThemedText style={styles.formLabel}>End Date</ThemedText>

                {Platform.OS === "web" ? (
                  <WebDateInput
                    value={endDate}
                    onChange={setEndDate}
                    disabled={creating}
                    min={startDate || undefined}
                    ariaLabel="End date"
                  />
                ) : (
                  <>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Choose end date"
                      style={styles.datePickerButton}
                      disabled={creating}
                      onPress={() => setShowEndDatePicker(true)}
                    >
                      <ThemedText
                        style={
                          endDate
                            ? styles.datePickerText
                            : styles.datePickerPlaceholder
                        }
                      >
                        {endDate ? formatDate(endDate) : "Choose end date"}
                      </ThemedText>
                    </Pressable>

                    {showEndDatePicker ? (
                      <DateTimePicker
                        value={dateStringToDate(endDate || startDate)}
                        mode="date"
                        display="default"
                        minimumDate={
                          startDate ? dateStringToDate(startDate) : undefined
                        }
                        onChange={(
                          event: DateTimePickerEvent,
                          selectedDate?: Date,
                        ) => {
                          setShowEndDatePicker(Platform.OS === "ios");
                          if (event.type === "set" && selectedDate) {
                            setEndDate(dateToDateString(selectedDate));
                          }
                        }}
                      />
                    ) : null}
                  </>
                )}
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
            trips.map((trip) => (
              <TripCard key={trip.id} trip={trip} onDeleted={fetchTrips} />
            ))}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

// =========================================================
// TRIP CARD
// =========================================================

function TripCard({
  trip,
  onDeleted,
}: {
  trip: Trip;
  onDeleted: () => Promise<void>;
}) {
  const [modalVisible, setModalVisible] = useState(false);
  const [itinerary, setItinerary] = useState<ItineraryDestination[]>([]);
  const [itineraryLoading, setItineraryLoading] = useState(false);
  const [itineraryError, setItineraryError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const deleteTrip = async () => {
    try {
      setDeleting(true);
      setDeleteError(null);

      const response = await authenticatedFetch(
        `/api/v1/trips/${encodeURIComponent(trip.id)}`,
        { method: "DELETE" },
      );

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error(
            "Your login session has expired. Please sign in again.",
          );
        }
        if (response.status === 403 || response.status === 404) {
          throw new Error(
            "This trip is not available to delete from your account.",
          );
        }
        if (response.status === 409) {
          throw new Error(
            "This trip cannot be deleted until its destinations or activities are removed.",
          );
        }
        throw new Error(
          `Failed to delete trip. Server returned ${response.status}.`,
        );
      }

      setModalVisible(false);
      await onDeleted();
    } catch (err) {
      console.error("Failed to delete trip:", err);
      setDeleteError(
        err instanceof Error
          ? err.message
          : "Something went wrong while deleting the trip.",
      );
    } finally {
      setDeleting(false);
    }
  };

  const confirmDeleteTrip = () => {
    const message = `Delete "${trip.name}"? This cannot be undone.`;

    if (Platform.OS === "web") {
      if (typeof window !== "undefined" && window.confirm(message)) {
        void deleteTrip();
      }
      return;
    }

    Alert.alert("Delete Trip", message, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          void deleteTrip();
        },
      },
    ]);
  };

  const openItinerary = async () => {
    setModalVisible(true);
    setItineraryLoading(true);
    setItineraryError(null);

    try {
      const destinationResponse = await authenticatedFetch(
        `/api/v1/trips/${encodeURIComponent(trip.id)}/destinations`,
      );

      if (!destinationResponse.ok) {
        throw new Error(
          `Failed to load destinations. Server returned ${destinationResponse.status}.`,
        );
      }

      const destinations: Destination[] = await destinationResponse.json();
      const destinationsWithActivities = await Promise.all(
        destinations.map(async (destination) => {
          const activityResponse = await authenticatedFetch(
            `/api/v1/activities?destinationId=${encodeURIComponent(destination.id)}`,
          );

          if (!activityResponse.ok) {
            throw new Error(
              `Failed to load activities for ${destination.name}. Server returned ${activityResponse.status}.`,
            );
          }

          const activities: Activity[] = await activityResponse.json();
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

      setItinerary(destinationsWithActivities);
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
      <ThemedView type="backgroundElement" style={styles.tripCard}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`View itinerary for ${trip.name}`}
          onPress={() => {
            void openItinerary();
          }}
          style={styles.tripCardMain}
        >
          <View style={styles.tripCardHeader}>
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
        </Pressable>

        <View style={styles.tripActions}>
          <Pressable
            accessibilityRole="button"
            style={styles.refreshButton}
            disabled={deleting}
            onPress={() =>
              router.push({
                pathname: "/destinations",
                params: { tripId: trip.id },
              })
            }
          >
            <ThemedText style={styles.buttonText}>Destinations</ThemedText>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Delete ${trip.name}`}
            style={[styles.deleteTripButton, deleting && styles.disabledButton]}
            disabled={deleting}
            onPress={confirmDeleteTrip}
          >
            <ThemedText style={styles.deleteTripButtonText}>
              {deleting ? "Deleting..." : "Delete Trip"}
            </ThemedText>
          </Pressable>
        </View>

        {deleteError ? (
          <ThemedText accessibilityRole="alert" style={styles.errorText}>
            {deleteError}
          </ThemedText>
        ) : null}
      </ThemedView>

      <ItineraryModal
        trip={trip}
        visible={modalVisible}
        loading={itineraryLoading}
        error={itineraryError}
        itinerary={itinerary}
        onClose={() => setModalVisible(false)}
        onRetry={() => {
          void openItinerary();
        }}
      />
    </>
  );
}

function ItineraryModal({
  trip,
  visible,
  loading,
  error,
  itinerary,
  onClose,
  onRetry,
}: {
  trip: Trip;
  visible: boolean;
  loading: boolean;
  error: string | null;
  itinerary: ItineraryDestination[];
  onClose: () => void;
  onRetry: () => void;
}) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.modalBackdrop}>
        <ThemedView type="backgroundElement" style={styles.modalCard}>
          <View style={styles.modalHeader}>
            <View style={styles.modalTitleArea}>
              <ThemedText type="title">{trip.name}</ThemedText>
              <ThemedText style={styles.subtitle}>
                {formatDate(trip.startDate)} - {formatDate(trip.endDate)}
              </ThemedText>
            </View>
            <Pressable
              accessibilityRole="button"
              style={styles.closeButton}
              onPress={onClose}
            >
              <ThemedText style={styles.buttonText}>Close</ThemedText>
            </Pressable>
          </View>

          <ScrollView
            style={styles.modalScroll}
            contentContainerStyle={styles.modalContent}
          >
            {loading ? (
              <View style={styles.modalLoading}>
                <ActivityIndicator size="large" />
                <ThemedText>Loading itinerary...</ThemedText>
              </View>
            ) : error ? (
              <View style={styles.modalMessage}>
                <ThemedText style={styles.errorText}>{error}</ThemedText>
                <Pressable style={styles.retryButton} onPress={onRetry}>
                  <ThemedText style={styles.buttonText}>Try Again</ThemedText>
                </Pressable>
              </View>
            ) : itinerary.length === 0 ? (
              <ThemedText>
                No destinations have been added to this trip yet.
              </ThemedText>
            ) : (
              itinerary.map((destination, index) => (
                <View key={destination.id} style={styles.itineraryDestination}>
                  <ThemedText style={styles.itineraryNumber}>
                    Destination {index + 1}
                  </ThemedText>
                  <ThemedText type="subtitle">{destination.name}</ThemedText>
                  {destination.location ? (
                    <ThemedText style={styles.subtitle}>
                      {destination.location}
                    </ThemedText>
                  ) : null}

                  <View style={styles.activityList}>
                    {destination.activities.length === 0 ? (
                      <ThemedText style={styles.subtitle}>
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
                            <ThemedText style={styles.subtitle}>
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
  );
}

// =========================================================
// WEB DATE INPUT
// =========================================================

function WebDateInput({
  value,
  onChange,
  disabled,
  min,
  ariaLabel,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  min?: string;
  ariaLabel: string;
}) {
  return createElement("input", {
    type: "date",
    value,
    min,
    disabled,
    "aria-label": ariaLabel,
    onChange: (event: any) => onChange(event.target.value),
    style: {
      width: "100%",
      boxSizing: "border-box",
      minHeight: 52,
      padding: "12px 14px",
      borderRadius: 12,
      border: `1px solid ${Sunset.border}`,
      backgroundColor: Sunset.panel,
      color: Sunset.text,
      fontSize: 16,
      fontFamily: "inherit",
      outline: "none",
      colorScheme: "dark",
    },
  });
}

// =========================================================
// DATE HELPERS
// =========================================================

function getTodayDateString() {
  return dateToDateString(new Date());
}

function dateToDateString(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function dateStringToDate(date: string) {
  if (!date || !isValidDate(date)) {
    return new Date();
  }

  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day);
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
    flexWrap: "wrap",
  },

  subtitle: {
    marginTop: 6,
    opacity: 1,
    color: Sunset.muted,
  },

  refreshButton: {
    ...SunsetStyles.button,
  },

  buttonText: {
    ...SunsetStyles.buttonText,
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
    gap: 16,
    ...SunsetStyles.panel,
  },

  formDescription: {
    opacity: 1,
    color: Sunset.muted,
  },

  formGroup: {
    gap: 6,
  },

  formLabel: {
    fontWeight: "600",
    opacity: 1,
    color: Sunset.muted,
  },

  input: {
    ...SunsetStyles.input,
  },

  dateRow: {
    flexDirection: "row",
    gap: 12,
  },

  dateField: {
    flex: 1,
    gap: 6,
  },

  datePickerButton: {
    ...SunsetStyles.input,
    justifyContent: "center",
    minHeight: 52,
  },

  datePickerText: {
    color: Sunset.text,
  },

  datePickerPlaceholder: {
    color: Sunset.muted,
  },

  createButton: {
    ...SunsetStyles.button,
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
    ...SunsetStyles.panel,
  },

  tripCardMain: {
    gap: 16,
  },

  tripCardHeader: {
    marginBottom: 0,
  },

  tripActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 12,
    marginTop: 16,
  },

  deleteTripButton: {
    ...SunsetStyles.button,
    ...SunsetStyles.danger,
  },

  deleteTripButtonText: {
    ...SunsetStyles.buttonText,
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

  // -------------------------------------------------------
  // EMPTY / ERROR STATES
  // -------------------------------------------------------

  emptyContainer: {
    alignItems: "center",
    paddingVertical: 80,
  },

  emptyText: {
    marginTop: 8,
    opacity: 1,
    color: Sunset.muted,
  },

  errorContainer: {
    padding: 24,
    gap: 12,
    ...SunsetStyles.panel,
  },

  errorTitle: {
    fontWeight: "700",
  },

  retryButton: {
    alignSelf: "flex-start",
    marginTop: 8,
    ...SunsetStyles.button,
  },
});

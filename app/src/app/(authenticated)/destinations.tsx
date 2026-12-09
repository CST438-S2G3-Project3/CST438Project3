import { SunsetPressable as Pressable } from "@/components/sunset-pressable";
import { SunsetStyles } from "@/constants/sunset";
import { useEffect, useRef, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import {
  ActivityIndicator, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { DestinationPhoto, DestinationPicker } from "@/components/destination-picker";
import { DESTINATION_PRESETS, findDestinationPreset } from "@/data/destination-presets";
import { authenticatedFetch } from "@/lib/api";

type Trip = { id: string; name: string };
type Destination = {
  id: string;
  tripId: string;
  name: string;
  location: string | null;
};

function message(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

async function checkResponse(response: Response): Promise<void> {
  if (response.ok) return;
  const problem: { detail?: unknown } = await response.json().catch(() => ({}));
  const fallback: Record<number, string> = {
    401: "Your request could not be authenticated. Please sign in again.",
    403: "You do not have permission to manage this trip.",
    404: "This trip or destination is no longer available to your account.",
    409: "Remove this destination's activities before deleting it.",
  };
  const detail = typeof problem?.detail === "string" ? problem.detail : null;
  throw new Error(detail || fallback[response.status] || `Request failed (${response.status}). Try again.`);
}

function Action({ label, onPress, disabled = false, danger = false }: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.button, danger && styles.danger, disabled && styles.disabled]}
    >
      <ThemedText style={[styles.buttonText, danger && { color: "#fff5ed" }]}>{label}</ThemedText>
    </Pressable>
  );
}

export default function DestinationsScreen() {
  const params = useLocalSearchParams<{ tripId?: string | string[] }>();
  const requestedTripId = Array.isArray(params.tripId) ? params.tripId[0] : params.tripId;
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const response = await authenticatedFetch("/api/v1/trips/me");
        await checkResponse(response);
        const data: Trip[] = await response.json();
        if (active) setTrips(data);
      } catch (err) {
        if (active) setError(message(err));
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, [retry]);

  const selectedTrip = trips.find((trip) => trip.id === requestedTripId);

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
          <ThemedText type="title">Destinations</ThemedText>
          <ThemedText>Choose one of your trips to manage its destinations.</ThemedText>
          {loading ? <ActivityIndicator accessibilityLabel="Loading trips" /> : error ? (
            <View style={styles.card}>
              <ThemedText accessibilityRole="alert" style={styles.error}>{error}</ThemedText>
              <Action label="Retry loading trips" onPress={() => { setLoading(true); setError(null); setRetry((value) => value + 1); }} />
            </View>
          ) : trips.length === 0 ? (
            <ThemedView type="backgroundElement" style={styles.card}>
              <ThemedText>No trips yet. Create a trip first.</ThemedText>
              <Action label="Go to My Trips" onPress={() => router.push("/trips")} />
            </ThemedView>
          ) : (
            <>
              <View style={styles.actions}>
                {trips.map((trip) => (
                  <Pressable
                    key={trip.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: selectedTrip?.id === trip.id }}
                    onPress={() => router.setParams({ tripId: trip.id })}
                    style={[styles.trip, selectedTrip?.id === trip.id && styles.selectedTrip]}
                  >
                    <ThemedText>{trip.name}</ThemedText>
                  </Pressable>
                ))}
              </View>
              {selectedTrip ? (
                <TripDestinations key={selectedTrip.id} trip={selectedTrip} />
              ) : (
                <ThemedText>
                  {requestedTripId
                    ? "That trip is not available in your account. Choose a trip above."
                    : "Select a trip above to get started."}
                </ThemedText>
              )}
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

function TripDestinations({ trip }: { trip: Trip }) {
  const endpoint = `/api/v1/trips/${encodeURIComponent(trip.id)}/destinations`;
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(null);
  const selectedPreset = DESTINATION_PRESETS.find((preset) => preset.id === selectedPresetId);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const mutationInProgress = useRef(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const response = await authenticatedFetch(endpoint);
        await checkResponse(response);
        const data: Destination[] = await response.json();
        if (active) setDestinations(data);
      } catch (err) {
        if (active) setLoadError(message(err));
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, [endpoint, retry]);

  function resetForm() {
    setEditingId(null);
    setSelectedPresetId(null);
  }

  async function save() {
    if (mutationInProgress.current) return;
    setActionError(null);
    setNotice(null);
    if (!selectedPreset) {
      setActionError("Choose a destination before saving.");
      return;
    }
    mutationInProgress.current = true;
    setBusy(true);
    try {
      const response = await authenticatedFetch(
        editingId ? `${endpoint}/${encodeURIComponent(editingId)}` : endpoint,
        {
          method: editingId ? "PUT" : "POST",
          body: JSON.stringify({ name: selectedPreset.name, location: selectedPreset.location }),
        },
      );
      await checkResponse(response);
      const saved: Destination = await response.json();
      setDestinations((current) => editingId
        ? current.map((item) => item.id === saved.id ? saved : item)
        : [...current, saved]);
      setNotice(editingId ? "Destination updated." : "Destination added.");
      resetForm();
    } catch (err) {
      setActionError(message(err));
    } finally {
      mutationInProgress.current = false;
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (mutationInProgress.current) return;
    mutationInProgress.current = true;
    setBusy(true);
    setActionError(null);
    setNotice(null);
    try {
      const response = await authenticatedFetch(`${endpoint}/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      await checkResponse(response);
      setDestinations((current) => current.filter((item) => item.id !== id));
      if (editingId === id) resetForm();
      setDeleteId(null);
      setNotice("Destination deleted.");
    } catch (err) {
      setActionError(message(err));
    } finally {
      mutationInProgress.current = false;
      setBusy(false);
    }
  }

  return (
    <View style={styles.section}>
      <View style={styles.actions}>
        <ThemedText type="subtitle">{trip.name}</ThemedText>
        <Action label="Refresh destinations" disabled={busy || loading} onPress={() => {
          setDeleteId(null);
          setLoading(true);
          setLoadError(null);
          setRetry((value) => value + 1);
        }} />
      </View>
      {loading ? <ActivityIndicator accessibilityLabel="Loading destinations" /> : loadError ? (
        <ThemedText accessibilityRole="alert" style={styles.error}>{loadError}</ThemedText>
      ) : (
        <>
          <ThemedView type="backgroundElement" style={styles.card}>
            <ThemedText type="subtitle">{editingId ? "Edit destination" : "Add destination"}</ThemedText>
            {editingId && !selectedPreset && (
              <ThemedText>
                {`Currently saved: ${destinations.find((item) => item.id === editingId)?.name ?? "Destination"}. Choose a preset to replace it, or cancel to keep it unchanged.`}
              </ThemedText>
            )}
            <DestinationPicker
              value={selectedPreset}
              disabled={busy}
              saveLabel={busy ? "Working..." : editingId ? "Save changes" : "Add destination"}
              saveDisabled={!selectedPreset}
              onSave={() => { void save(); }}
              onChange={(preset) => { setSelectedPresetId(preset.id); setActionError(null); setNotice(null); }}
            />
            {editingId && (
              <View style={styles.actions}>
                <Action label="Cancel edit" disabled={busy} onPress={resetForm} />
              </View>
            )}
          </ThemedView>
          {actionError && <ThemedText accessibilityRole="alert" style={styles.error}>{actionError}</ThemedText>}
          {notice && <ThemedText accessibilityLiveRegion="polite">{notice}</ThemedText>}
          {destinations.length === 0 && <ThemedText>No destinations yet. Add the first place you plan to visit.</ThemedText>}
          {destinations.map((item) => (
            <ThemedView key={item.id} type="backgroundElement" style={styles.card}>
              {findDestinationPreset(item.location) ? (
                <DestinationPhoto key={findDestinationPreset(item.location)!.id} preset={findDestinationPreset(item.location)!} />
              ) : (
                <ThemedText type="small">Custom destination</ThemedText>
              )}
              <ThemedText type="subtitle">{item.name}</ThemedText>
              <ThemedText>{item.location || "No location provided"}</ThemedText>
              <View style={styles.actions}>
                <Action label="Edit" disabled={busy} onPress={() => {
                  setEditingId(item.id);
                  setSelectedPresetId(findDestinationPreset(item.location)?.id ?? null);
                  setDeleteId(null);
                  setActionError(null);
                  setNotice(null);
                }} />
                <Action label="Activities" disabled={busy} onPress={() => router.push({
                  pathname: "/ActivitiesScreen",
                  params: { destinationId: item.id },
                })} />
                <Action label="Delete" danger disabled={busy} onPress={() => setDeleteId(item.id)} />
              </View>
              {deleteId === item.id && (
                <View style={styles.section}>
                  <ThemedText>{`Delete "${item.name}"? This cannot be undone. Destinations with activities cannot be deleted.`}</ThemedText>
                  <View style={styles.actions}>
                    <Action label={busy ? "Deleting..." : "Confirm delete"} danger disabled={busy}
                      onPress={() => { void remove(item.id); }} />
                    <Action label="Cancel" disabled={busy} onPress={() => setDeleteId(null)} />
                  </View>
                </View>
              )}
            </ThemedView>
          ))}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  page: { width: "100%", maxWidth: 900, alignSelf: "center", padding: 24, gap: 18, paddingBottom: 48 },
  section: { gap: 16 },
  card: {
    padding: 20,
    gap: 12,
    ...SunsetStyles.panel,
  },
  actions: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 12 },
  button: {
    ...SunsetStyles.button,
  },
  buttonText: {
    ...SunsetStyles.buttonText,
  },
  danger: {
    ...SunsetStyles.danger,
  },
  disabled: { opacity: 0.5 },
  trip: {
    padding: 12,
    ...SunsetStyles.panel, borderRadius: 12,
  },
  selectedTrip: {
    ...SunsetStyles.selected,
  },
  error: {
    color: "#ffa9c1",
  },
});

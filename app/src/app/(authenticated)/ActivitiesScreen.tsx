import { useLocalSearchParams } from "expo-router";
import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Platform,
} from "react-native";
import { authenticatedFetch } from "@/lib/api";

interface Activity {
  id: string;
  destinationId: string;
  title: string;
  scheduledAt: string | null;
  createdAt: string;
}

interface ScheduleInputs {
  date: string;
  time: string;
}

interface Destination {
  id: string;
  tripId: string;
  name: string;
  location?: string | null;
}

const getScheduleInputs = (scheduledAt: string | null): ScheduleInputs => {
  if (!scheduledAt) return { date: "", time: "" };

  const date = new Date(scheduledAt);
  if (Number.isNaN(date.getTime())) return { date: "", time: "" };

  const pad = (value: number) => value.toString().padStart(2, "0");
  return {
    date: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    time: `${pad(date.getHours())}:${pad(date.getMinutes())}`,
  };
};

const parseScheduleInputs = ({ date, time }: ScheduleInputs): string | null => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) {
    return null;
  }

  const scheduledAt = new Date(`${date}T${time}:00`);
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  if (
    Number.isNaN(scheduledAt.getTime()) ||
    scheduledAt.getFullYear() !== year ||
    scheduledAt.getMonth() !== month - 1 ||
    scheduledAt.getDate() !== day ||
    scheduledAt.getHours() !== hour ||
    scheduledAt.getMinutes() !== minute
  ) {
    return null;
  }

  return scheduledAt.toISOString();
};

export default function ActivitiesScreen() {
  const params = useLocalSearchParams<{ destinationId?: string | string[] }>();
  const destinationId = Array.isArray(params.destinationId)
    ? params.destinationId[0]
    : params.destinationId;

  return <ActivitiesContent key={destinationId ?? "all"} requestedDestinationId={destinationId} />;
}

function ActivitiesContent({ requestedDestinationId }: { requestedDestinationId?: string }) {
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [selectedDestinationId, setSelectedDestinationId] = useState<
    string | null
  >(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [newTitle, setNewTitle] = useState("");
  const [newSchedule, setNewSchedule] = useState<ScheduleInputs>(() =>
    getScheduleInputs(new Date().toISOString()),
  );
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editingActivityId, setEditingActivityId] = useState<string | null>(
    null,
  );
  const [editingTitle, setEditingTitle] = useState("");
  const [editingSchedule, setEditingSchedule] = useState<ScheduleInputs>({
    date: "",
    time: "",
  });
  const [updatingActivityId, setUpdatingActivityId] = useState<string | null>(
    null,
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Load available destinations and honor a destination selected on the previous page.
  useEffect(() => {
    let active = true;
    async function loadDestinations() {
      try {
        setErrorMessage(null);
        const response = await authenticatedFetch("/api/v1/activities/destinations");
        if (!response.ok) {
          throw new Error(`GET destinations failed with status: ${response.status}`);
        }
        const data: Destination[] = await response.json();
        if (!active) return;
        setDestinations(data);
        const selected = requestedDestinationId
          ? data.find((destination) => destination.id === requestedDestinationId)
          : data[0];
        if (requestedDestinationId && !selected) {
          setErrorMessage("This destination is no longer available. Choose another destination.");
          setLoading(false);
          return;
        }
        setSelectedDestinationId(selected?.id ?? null);
        if (!selected) setLoading(false);
      } catch (error) {
        if (!active) return;
        console.error("Error fetching destinations:", error);
        setErrorMessage("Could not load destinations. Is the API running?");
        setLoading(false);
      }
    }
    void loadDestinations();
    return () => { active = false; };
  }, [requestedDestinationId]);

  // Re-fetch activities whenever the selected destination changes.
  useEffect(() => {
    if (selectedDestinationId) {
      fetchActivities(selectedDestinationId);
    }
  }, [selectedDestinationId]);
  const fetchActivities = async (destinationId: string) => {
    try {
      setLoading(true);
      setErrorMessage(null);
      const response = await authenticatedFetch(
        `/api/v1/activities?destinationId=${destinationId}`,
      );

      if (!response.ok) {
        throw new Error(`GET failed with status: ${response.status}`);
      }

      const data: Activity[] = await response.json();
      setActivities(data);
    } catch (error) {
      console.error("Error fetching activities:", error);
      setErrorMessage("Could not load activities. Is the API running?");
    } finally {
      setLoading(false);
    }
  };

  const handleAddActivity = async () => {
    if (!newTitle.trim() || !selectedDestinationId) return;
    const scheduledAt = parseScheduleInputs(newSchedule);
    if (!scheduledAt) {
      setErrorMessage("Enter a valid date (YYYY-MM-DD) and time (HH:mm).");
      return;
    }

    try {
      setSubmitting(true);
      setErrorMessage(null);

      const payload = {
        destinationId: selectedDestinationId,
        title: newTitle.trim(),
        scheduledAt,
      };

      const response = await authenticatedFetch("/api/v1/activities", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`POST failed with status: ${response.status}`);
      }

      setNewTitle("");
      await fetchActivities(selectedDestinationId);
    } catch (error) {
      console.error("Error creating activity:", error);
      setErrorMessage(
        "Could not create activity. Check the console for details.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDeleteActivity = (activity: Activity) => {
    const message = `Are you sure you want to delete "${activity.title}"?`;

    if (Platform.OS === "web") {
      if (window.confirm(message)) {
        handleDeleteActivity(activity.id);
      }
    } else {
      Alert.alert("Delete Activity", message, [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => handleDeleteActivity(activity.id),
        },
      ]);
    }
  };

  const handleUpdateActivity = async (id: string) => {
    const title = editingTitle.trim();
    if (!title) return;
    const scheduledAt = parseScheduleInputs(editingSchedule);
    if (!scheduledAt) {
      setErrorMessage("Enter a valid date (YYYY-MM-DD) and time (HH:mm).");
      return;
    }

    try {
      setUpdatingActivityId(id);
      setErrorMessage(null);

      const response = await authenticatedFetch(`/api/v1/activities/${id}`, {
        method: "PUT",
        body: JSON.stringify({ title, scheduledAt }),
      });

      if (!response.ok) {
        throw new Error(`PUT failed with status: ${response.status}`);
      }

      const updatedActivity: Activity = await response.json();
      setActivities((previousActivities) =>
        previousActivities.map((activity) =>
          activity.id === id ? updatedActivity : activity,
        ),
      );
      setEditingActivityId(null);
      setEditingTitle("");
      setEditingSchedule({ date: "", time: "" });
    } catch (error) {
      console.error("Error updating activity:", error);
      setErrorMessage(
        "Could not update activity. Check the console for details.",
      );
    } finally {
      setUpdatingActivityId(null);
    }
  };

  const handleDeleteActivity = async (id: string) => {
    try {
      setDeletingId(id);
      setErrorMessage(null);

      const response = await authenticatedFetch(`/api/v1/activities/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error(`DELETE failed with status: ${response.status}`);
      }

      setActivities((prevActivities) =>
        prevActivities.filter((activity) => activity.id !== id),
      );
    } catch (error) {
      console.error("Error deleting activity:", error);
      setErrorMessage(
        "Could not delete activity. Check the console for details.",
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Trip Activities</Text>

      {/* Destination Picker */}
      <Text style={styles.label}>Select Destination:</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.pickerContainer}
        contentContainerStyle={styles.pickerContent}
      >
        {destinations.map((dest) => {
          const isSelected = dest.id === selectedDestinationId;
          return (
            <TouchableOpacity
              key={dest.id}
              style={[styles.chip, isSelected && styles.chipSelected]}
              onPress={() => setSelectedDestinationId(dest.id)}
            >
              <Text
                style={[styles.chipText, isSelected && styles.chipTextSelected]}
              >
                {dest.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Form to test the POST route */}
      <View style={styles.form}>
        <TextInput
          style={styles.input}
          placeholder="Enter a new activity (e.g., Beach Walk)"
          value={newTitle}
          onChangeText={setNewTitle}
        />
        <View style={styles.scheduleInputRow}>
          <View style={styles.scheduleField}>
            <Text style={styles.scheduleLabel}>Date</Text>
            <TextInput
              style={styles.input}
              placeholder="YYYY-MM-DD"
              value={newSchedule.date}
              onChangeText={(date) =>
                setNewSchedule((schedule) => ({ ...schedule, date }))
              }
              autoCapitalize="none"
            />
          </View>
          <View style={styles.scheduleField}>
            <Text style={styles.scheduleLabel}>Time</Text>
            <TextInput
              style={styles.input}
              placeholder="HH:mm"
              value={newSchedule.time}
              onChangeText={(time) =>
                setNewSchedule((schedule) => ({ ...schedule, time }))
              }
              autoCapitalize="none"
            />
          </View>
        </View>
        <TouchableOpacity
          style={[
            styles.button,
            (submitting || !selectedDestinationId) && styles.buttonDisabled,
          ]}
          onPress={handleAddActivity}
          disabled={submitting || !selectedDestinationId}
        >
          <Text style={styles.buttonText}>
            {submitting ? "Adding..." : "Add"}
          </Text>
        </TouchableOpacity>
      </View>

      {errorMessage && <Text style={styles.errorText}>{errorMessage}</Text>}

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#208AEF" />
        </View>
      ) : (
        <FlatList
          data={activities}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View
              style={[
                styles.card,
                editingActivityId === item.id && styles.cardEditing,
              ]}
            >
              <View
                style={[
                  styles.cardContent,
                  editingActivityId === item.id && styles.cardContentEditing,
                ]}
              >
                {editingActivityId === item.id ? (
                  <>
                    <TextInput
                      style={styles.editInput}
                      value={editingTitle}
                      onChangeText={setEditingTitle}
                      placeholder="Activity title"
                      autoFocus
                    />
                    <View style={styles.scheduleInputRow}>
                      <TextInput
                        style={[styles.editInput, styles.scheduleField]}
                        placeholder="YYYY-MM-DD"
                        value={editingSchedule.date}
                        onChangeText={(date) =>
                          setEditingSchedule((schedule) => ({
                            ...schedule,
                            date,
                          }))
                        }
                        autoCapitalize="none"
                      />
                      <TextInput
                        style={[styles.editInput, styles.scheduleField]}
                        placeholder="HH:mm"
                        value={editingSchedule.time}
                        onChangeText={(time) =>
                          setEditingSchedule((schedule) => ({
                            ...schedule,
                            time,
                          }))
                        }
                        autoCapitalize="none"
                      />
                    </View>
                  </>
                ) : (
                  <Text style={styles.title}>{item.title}</Text>
                )}
                <Text style={styles.date}>
                  Scheduled:{" "}
                  {item.scheduledAt
                    ? new Date(item.scheduledAt).toLocaleString()
                    : "Not scheduled"}
                </Text>
              </View>

              <View
                style={[
                  styles.cardActions,
                  editingActivityId === item.id && styles.cardActionsEditing,
                ]}
              >
                {editingActivityId === item.id ? (
                  <>
                    <TouchableOpacity
                      style={[
                        styles.editButton,
                        (updatingActivityId === item.id ||
                          !editingTitle.trim()) &&
                          styles.buttonDisabled,
                      ]}
                      onPress={() => handleUpdateActivity(item.id)}
                      disabled={
                        updatingActivityId === item.id || !editingTitle.trim()
                      }
                    >
                      <Text style={styles.buttonText}>
                        {updatingActivityId === item.id ? "Saving..." : "Save"}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.cancelButton}
                      onPress={() => {
                        setEditingActivityId(null);
                        setEditingTitle("");
                        setEditingSchedule({ date: "", time: "" });
                      }}
                      disabled={updatingActivityId === item.id}
                    >
                      <Text style={styles.cancelButtonText}>Cancel</Text>
                    </TouchableOpacity>
                  </>
                ) : (
                  <TouchableOpacity
                    style={styles.editButton}
                    onPress={() => {
                      setEditingActivityId(item.id);
                      setEditingTitle(item.title);
                      setEditingSchedule(getScheduleInputs(item.scheduledAt));
                    }}
                  >
                    <Text style={styles.buttonText}>Edit</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  style={[
                    styles.deleteButton,
                    deletingId === item.id && styles.buttonDisabled,
                  ]}
                  onPress={() => confirmDeleteActivity(item)}
                  disabled={deletingId === item.id}
                >
                  <Text style={styles.deleteButtonText}>
                    {deletingId === item.id ? "..." : "Delete"}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
          ListEmptyComponent={
            <Text style={styles.empty}>
              No activities for this destination yet. Add one above!
            </Text>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: "#f5f5f5",
    maxWidth: 600,
    width: "100%",
    alignSelf: "center",
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  header: {
    fontSize: 28,
    fontWeight: "bold",
    marginBottom: 12,
    marginTop: 20,
    color: "#222",
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#555",
    marginBottom: 8,
  },
  pickerContainer: {
    flexGrow: 0,
    marginBottom: 16,
  },
  pickerContent: {
    gap: 8,
    paddingRight: 8,
  },
  chip: {
    backgroundColor: "#fff",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#ddd",
  },
  chipSelected: {
    backgroundColor: "#208AEF",
    borderColor: "#208AEF",
  },
  chipText: {
    color: "#333",
    fontWeight: "500",
    fontSize: 14,
  },
  chipTextSelected: {
    color: "#fff",
    fontWeight: "700",
  },
  form: {
    flexDirection: "column",
    marginBottom: 16,
    gap: 8,
  },
  scheduleInputRow: {
    flexDirection: "row",
    gap: 8,
  },
  scheduleField: {
    flex: 1,
  },
  scheduleLabel: {
    color: "#555",
    fontSize: 13,
    marginBottom: 4,
  },
  input: {
    flex: 1,
    backgroundColor: "#fff",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ddd",
    fontSize: 16,
  },
  button: {
    backgroundColor: "#208AEF",
    paddingHorizontal: 20,
    minHeight: 40,
    alignSelf: "flex-start",
    justifyContent: "center",
    borderRadius: 8,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
  errorText: {
    color: "#d93025",
    marginBottom: 12,
    fontSize: 14,
  },
  card: {
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#eee",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  cardEditing: {
    flexDirection: "column",
    alignItems: "stretch",
  },
  cardContent: {
    flex: 1,
  },
  cardContentEditing: {
    flex: 0,
  },
  cardActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  cardActionsEditing: {
    alignSelf: "flex-end",
  },
  editInput: {
    backgroundColor: "#fff",
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#208AEF",
    fontSize: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: "600",
    color: "#111",
  },
  date: {
    fontSize: 14,
    color: "#666",
    marginTop: 4,
  },
  deleteButton: {
    backgroundColor: "#d93025",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
  },
  editButton: {
    backgroundColor: "#208AEF",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
  },
  cancelButton: {
    backgroundColor: "#e5e5e5",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
  },
  cancelButtonText: {
    color: "#333",
    fontWeight: "bold",
  },
  deleteButtonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 14,
  },
  empty: {
    textAlign: "center",
    marginTop: 30,
    color: "#666",
    fontSize: 16,
  },
});

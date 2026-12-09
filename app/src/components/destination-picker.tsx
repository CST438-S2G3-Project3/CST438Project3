import { SunsetPressable as Pressable } from "@/components/sunset-pressable";
import { Sunset, SunsetStyles } from "@/constants/sunset";
import { useState } from "react";
import { Image } from "expo-image";
import { Link } from "expo-router";
import { Modal, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { DESTINATION_PRESETS, type DestinationPreset } from "@/data/destination-presets";
import { useTheme } from "@/hooks/use-theme";

export function DestinationPhoto({ preset }: { preset: DestinationPreset }) {
  const [failed, setFailed] = useState(false);
  return (
    <View style={styles.photoBlock}>
      {failed ? (
        <ThemedView type="backgroundElement" style={styles.fallback}>
          <ThemedText>{preset.name}</ThemedText>
          <ThemedText>Photo unavailable</ThemedText>
        </ThemedView>
      ) : (
        <Image
          source={preset.image}
          accessibilityLabel={`${preset.landmark}, ${preset.location}`}
          contentFit="cover"
          style={styles.photo}
          onError={() => setFailed(true)}
        />
      )}
      <Link href={preset.sourceUrl} target="_blank" style={styles.credit}>
        {`Photo: ${preset.author} · ${preset.license}`}
      </Link>
    </View>
  );
}

export function DestinationPicker({ value, onChange, onSave, saveLabel, saveDisabled = false, disabled = false }: {
  value: DestinationPreset | undefined;
  onChange: (preset: DestinationPreset) => void;
  onSave: () => void;
  saveLabel: string;
  saveDisabled?: boolean;
  disabled?: boolean;
}) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const query = search.trim().toLocaleLowerCase();
  const matches = DESTINATION_PRESETS.filter((preset) =>
    `${preset.name} ${preset.location}`.toLocaleLowerCase().includes(query));

  function close() {
    setOpen(false);
    setSearch("");
  }

  return (
    <View style={styles.photoBlock}>
      {value ? (
        <>
          <DestinationPhoto key={value.id} preset={value} />
          <ThemedText type="subtitle">{value.name}</ThemedText>
          <ThemedText>{value.location}</ThemedText>
        </>
      ) : <ThemedText>Pick one of 30 destinations. Its name and location will be filled in for you.</ThemedText>}
      <View style={styles.formActions}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled }}
          disabled={disabled}
          onPress={() => setOpen(true)}
          style={[styles.button, styles.formActionButton, disabled && styles.disabled]}
        >
          <ThemedText style={styles.buttonText}>{value ? "Change destination" : "Choose destination"}</ThemedText>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: disabled || saveDisabled }}
          disabled={disabled || saveDisabled}
          onPress={onSave}
          style={[styles.button, styles.formActionButton, (disabled || saveDisabled) && styles.disabled]}
        >
          <ThemedText style={styles.buttonText}>{saveLabel}</ThemedText>
        </Pressable>
      </View>
      <Modal visible={open} animationType="slide" onRequestClose={close}>
        <ThemedView style={styles.fill}>
          <SafeAreaView style={styles.fill}>
            <View style={styles.modalContent}>
              <View style={styles.header}>
                <ThemedText type="subtitle">Choose a destination</ThemedText>
                <Pressable accessibilityRole="button" onPress={close} style={styles.button}>
                  <ThemedText style={styles.buttonText}>Close</ThemedText>
                </Pressable>
              </View>
              <TextInput
                accessibilityLabel="Search preset destinations"
                placeholder="Search city or country (optional)"
                placeholderTextColor={theme.textSecondary}
                value={search}
                onChangeText={setSearch}
                autoCorrect={false}
                style={[styles.search, { color: theme.text }]}
              />
              <ThemedText>{matches.length} of {DESTINATION_PRESETS.length} destinations</ThemedText>
              <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.grid}>
                {matches.length === 0 && <ThemedText>No matches. Try another city or country.</ThemedText>}
                {matches.map((preset) => (
                  <ThemedView key={preset.id} type="backgroundElement"
                    style={[styles.tile, value?.id === preset.id && styles.selected]}>
                    <DestinationPhoto preset={preset} />
                    <ThemedText type="smallBold">{preset.name}</ThemedText>
                    <ThemedText type="small">{preset.location}</ThemedText>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Select ${preset.location}`}
                      accessibilityState={{ selected: value?.id === preset.id, disabled }}
                      disabled={disabled}
                      style={[styles.button, disabled && styles.disabled]}
                      onPress={() => { onChange(preset); close(); }}
                    >
                      <ThemedText style={styles.buttonText}>{value?.id === preset.id ? "Selected — use this" : "Select"}</ThemedText>
                    </Pressable>
                  </ThemedView>
                ))}
              </ScrollView>
            </View>
          </SafeAreaView>
        </ThemedView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    backgroundColor: "#20162e",
  },
  modalContent: { flex: 1, width: "100%", maxWidth: 1100, alignSelf: "center", padding: 20, gap: 16 },
  header: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 16, paddingBottom: 32 },
  tile: {
    flexBasis: 260,
    flexGrow: 1,
    maxWidth: 520,
    padding: 12,
    gap: 10,
    ...SunsetStyles.panel,
  },
  selected: {
    borderColor: Sunset.peach,
  },
  photoBlock: { gap: 10 },
  photo: {
    width: "100%",
    height: 180,
    borderRadius: 14,
  },
  fallback: { height: 180, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  credit: {
    fontSize: 12,
    textDecorationLine: "underline",
    color: "#e4b7f5",
  },
  button: {
    padding: 12,
    ...SunsetStyles.button,
  },
  formActions: { flexDirection: "row", alignItems: "stretch", gap: 12 },
  formActionButton: { flex: 1, minWidth: 0, minHeight: 48, justifyContent: "center" },
  buttonText: {
    ...SunsetStyles.buttonText,
  },
  search: {
    padding: 12,
    ...SunsetStyles.input,
  },
  disabled: { opacity: 0.5 },
});

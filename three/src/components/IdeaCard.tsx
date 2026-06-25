import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import type { TextInput as TextInputType } from "react-native";
import type { RefObject } from "react";
import { Ionicons } from "@expo/vector-icons";
import { colors, layout, radius, space, typography } from "@/theme/tokens";

interface IdeaCardProps {
  index: number;
  value: string;
  placeholder?: string;
  editable?: boolean;
  selected?: boolean;
  source?: boolean;
  error?: string | undefined;
  onChangeText?: (value: string) => void;
  onPress?: () => void;
  inputRef?: RefObject<TextInputType | null>;
  autoFocus?: boolean;
  onSubmitEditing?: () => void;
  maxLength?: number;
}

export function IdeaCard({
  index,
  value,
  placeholder,
  editable = false,
  selected = false,
  source = false,
  error,
  onChangeText,
  onPress,
  inputRef,
  autoFocus = false,
  onSubmitEditing,
  maxLength = 80
}: IdeaCardProps) {
  const completed = value.trim().length > 0;
  const card = (
    <View
      style={[
        styles.card,
        completed && styles.complete,
        selected && styles.selected,
        source && styles.source,
        error && styles.error
      ]}
    >
      <View style={[styles.indexRail, selected && styles.selectedRail, source && styles.sourceRail]} />
      <View style={styles.topRow}>
        <Text style={styles.number}>Idea {index + 1}</Text>
        {selected ? (
          <View style={styles.stateLabel}>
            <Ionicons name="checkmark-circle" size={17} color={colors.accent} />
            <Text style={styles.stateText}>Chosen</Text>
          </View>
        ) : null}
        {source && !selected ? (
          <View style={styles.stateLabel}>
            <Ionicons name="layers-outline" size={17} color={colors.accent} />
            <Text style={styles.stateText}>Source</Text>
          </View>
        ) : null}
      </View>
      {editable ? (
        <TextInput
          ref={inputRef}
          accessibilityLabel={`Idea ${index + 1}`}
          accessibilityHint="Enter a short idea."
          style={styles.input}
          value={value}
          placeholder={placeholder}
          placeholderTextColor={colors.inkMuted}
          onChangeText={onChangeText}
          maxLength={maxLength}
          multiline
          returnKeyType={index < 2 ? "next" : "done"}
          blurOnSubmit={index === 2}
          autoFocus={autoFocus}
          onSubmitEditing={onSubmitEditing}
        />
      ) : (
        <Text style={[styles.value, !value && styles.placeholder]}>{value || placeholder || "Empty"}</Text>
      )}
      {editable && value.length > 60 ? <Text style={styles.count}>{value.length} / {maxLength}</Text> : null}
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );

  if (!onPress) return card;

  return (
    <Pressable
      accessible
      accessibilityRole="button"
      accessibilityLabel={`Idea ${index + 1}: ${value}`}
      accessibilityState={{ selected: selected || source }}
      accessibilityHint="Double tap to select or deselect this card."
      onPress={onPress}
      style={({ pressed }) => pressed && styles.pressed}
    >
      {card}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: layout.ideaCardMinHeight,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space[4],
    gap: space[2],
    overflow: "hidden"
  },
  indexRail: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
    backgroundColor: colors.border
  },
  complete: {
    backgroundColor: colors.surfaceRaised
  },
  selected: {
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft
  },
  selectedRail: {
    backgroundColor: colors.accent
  },
  source: {
    borderColor: colors.accent
  },
  sourceRail: {
    backgroundColor: colors.success
  },
  error: {
    borderColor: colors.twist
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space[2]
  },
  number: {
    color: colors.inkMuted,
    fontSize: typography.size.xs,
    lineHeight: typography.size.xs * typography.lineHeight.normal,
    fontWeight: "800"
  },
  stateLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: space[1]
  },
  stateText: {
    color: colors.accent,
    fontSize: typography.size.sm,
    lineHeight: typography.size.sm * typography.lineHeight.normal,
    fontWeight: "800"
  },
  input: {
    color: colors.ink,
    fontSize: typography.size.md,
    lineHeight: typography.size.md * typography.lineHeight.normal,
    minHeight: 48,
    padding: 0
  },
  value: {
    color: colors.ink,
    fontSize: typography.size.md,
    lineHeight: typography.size.md * typography.lineHeight.normal,
    fontWeight: "600"
  },
  placeholder: {
    color: colors.inkMuted,
    fontWeight: "400"
  },
  count: {
    color: colors.inkMuted,
    fontSize: typography.size.xs,
    lineHeight: typography.size.xs * typography.lineHeight.normal,
    alignSelf: "flex-end",
    fontWeight: "700"
  },
  errorText: {
    color: colors.twist,
    fontSize: typography.size.sm,
    lineHeight: typography.size.sm * typography.lineHeight.normal,
    fontWeight: "700"
  },
  pressed: {
    opacity: 0.78
  }
});

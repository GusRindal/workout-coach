import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, Text, View } from "react-native";
import { useAppData } from "@/data/AppData";
import { Card, Screen, SectionTitle, Squish, styles } from "@/ui/components";
import { colors, space, THEMES } from "@/ui/theme";

// Themes and the fun extras, moved off the main Settings page.
export default function AppearanceScreen() {
  const { settings, setTheme, setExtras } = useAppData();
  return (
    <Screen>
      <SectionTitle>Theme</SectionTitle>
      <View style={[styles.row, { flexWrap: "wrap", gap: space.sm }]}>
        {THEMES.map((t) => {
          const on = (settings.theme ?? "volt") === t.id;
          return (
            <Squish
              key={t.id}
              accessibilityLabel={`${t.name} theme`}
              accessibilityState={{ selected: on }}
              onPress={() => setTheme(t.id)}
              style={{
                width: 166,
                padding: 10,
                gap: 8,
                backgroundColor: t.colors.bg,
                borderRadius: Math.max(t.radius.lg, 4),
                borderWidth: on ? 3 : 1,
                borderColor: on ? t.colors.accent : t.colors.border,
              }}
            >
              <View
                style={{
                  backgroundColor: t.colors.card,
                  borderRadius: t.radius.md,
                  padding: 8,
                  gap: 6,
                  borderWidth: 1,
                  borderColor: t.colors.border,
                }}
              >
                <View
                  style={{
                    height: 6,
                    width: "60%",
                    borderRadius: 3,
                    backgroundColor: t.colors.muted,
                    opacity: 0.6,
                  }}
                />
                <View
                  style={{
                    height: 22,
                    borderRadius: Math.min(t.radius.button, 11),
                    backgroundColor: t.colors.accent,
                    borderBottomWidth: t.shape.buttonDepth,
                    borderBottomColor: "#00000055",
                  }}
                />
                <View style={{ flexDirection: "row", gap: 4 }}>
                  {[t.colors.good, t.colors.warn, t.colors.info].map((c) => (
                    <View
                      key={c}
                      style={{
                        flex: 1,
                        height: 6,
                        borderRadius: 3,
                        backgroundColor: c,
                      }}
                    />
                  ))}
                </View>
              </View>
              <Text
                style={{
                  color: t.colors.text,
                  fontWeight: "900",
                  fontSize: 15,
                  fontStyle: t.shape.italicTitles ? "italic" : "normal",
                  textTransform: t.shape.upper ? "uppercase" : "none",
                }}
              >
                {t.name}
              </Text>
              <Text
                style={{ color: t.colors.muted, fontSize: 12 }}
                numberOfLines={1}
              >
                {t.vibe}
              </Text>
            </Squish>
          );
        })}
      </View>

      <SectionTitle>Extras</SectionTitle>
      <Card>
        {(
          [
            ["confetti", "Confetti", "When you hit a target or set a record"],
            [
              "story",
              "Week story card",
              "A shareable recap of your last 7 days, from Today",
            ],
          ] as const
        ).map(([key, title, detail]) => (
          <Pressable
            key={key}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: settings.extras[key] }}
            onPress={() => setExtras({ [key]: !settings.extras[key] })}
            style={[styles.row, { paddingVertical: 4 }]}
          >
            <Ionicons
              name={settings.extras[key] ? "checkbox" : "square-outline"}
              size={22}
              color={settings.extras[key] ? colors.accent : colors.muted}
            />
            <View style={{ flex: 1 }}>
              <Text
                style={{ color: colors.text, fontSize: 15, fontWeight: "600" }}
              >
                {title}
              </Text>
              <Text style={{ color: colors.muted, fontSize: 12 }}>
                {detail}
              </Text>
            </View>
          </Pressable>
        ))}
      </Card>
    </Screen>
  );
}

import { DarkTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { AnimatedSplashOverlay } from "@/components/animated-icon";
import { SunsetBackground } from "@/components/sunset-art";

SplashScreen.preventAutoHideAsync();

const navigationTheme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: "transparent" },
};

export default function RootLayout() {
  return (
    <ThemeProvider value={navigationTheme}>
      <SunsetBackground>
        <AnimatedSplashOverlay />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: "transparent" } }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="(authenticated)" options={{ headerShown: false }} />
        </Stack>
      </SunsetBackground>
    </ThemeProvider>
  );
}

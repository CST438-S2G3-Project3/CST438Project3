import { DarkTheme, Stack, ThemeProvider } from "expo-router";

import * as SplashScreen from "expo-splash-screen";

import { AnimatedSplashOverlay } from "@/components/animated-icon";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <ThemeProvider value={DarkTheme}>
      <AnimatedSplashOverlay />

      <Stack>
        <Stack.Screen
          name="index"
          options={{
            title: "Login",
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="home"
          options={{
            title: "Home",
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="trips"
          options={{
            title: "Trips",
          }}
        />

        <Stack.Screen
          name="explore"
          options={{
            title: "Explore",
          }}
        />

        <Stack.Screen
          name="account"
          options={{
            title:"Account",
          }}
        />
      </Stack>
    </ThemeProvider>
  );
}

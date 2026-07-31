import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import { SessionProvider } from "./session";

export default function Layout() {
  const [loaded] = useFonts({
    VT323: require("../../assets/fonts/VT323-Regular.ttf"),
  });

  if (!loaded) return null;

  return (
    <SessionProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
        }}
      />
    </SessionProvider>
  );
}
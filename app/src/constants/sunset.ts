import { Fonts } from "@/constants/theme";
import { StyleSheet } from 'react-native';

export const Sunset = {
  ink: '#26132f', text: '#fff5ed', muted: '#d6bdd7',
  panel: 'rgba(36, 23, 49, 0.96)', field: '#21172f', border: '#73506f',
  peach: '#ffc18b', pink: '#ff83b5', lavender: '#bc9aef', danger: '#943054',
  gradient: 'linear-gradient(110deg, #ffc18b 0%, #ff83b5 100%)',
} as const;

export const SunsetStyles = StyleSheet.create({
  button: { backgroundColor: Sunset.peach, experimental_backgroundImage: Sunset.gradient,
    borderRadius: 12, minHeight: 46, paddingHorizontal: 18, paddingVertical: 12,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#ffc4d3' },
  buttonText: { color: Sunset.ink, fontWeight: '700', textAlign: 'center' },
  panel: { backgroundColor: Sunset.panel, borderWidth: 1, borderColor: Sunset.border, borderRadius: 20 },
  input: { backgroundColor: Sunset.field, color: Sunset.text, borderColor: Sunset.border,
    borderWidth: 1, borderRadius: 10, minHeight: 48, paddingHorizontal: 14, paddingVertical: 12 },
  danger: { backgroundColor: Sunset.danger, experimental_backgroundImage: 'none', borderColor: '#d96a92' },
  secondary: { backgroundColor: '#49304f', experimental_backgroundImage: 'none', borderColor: '#a77caa' },
  selected: { backgroundColor: '#65405f', borderColor: Sunset.peach, borderWidth: 2 },
  heading: { color: Sunset.text, fontFamily: Fonts.sans, fontSize: 36, lineHeight: 44, fontWeight: '600', letterSpacing: 0 },
});

import { PalmLogo } from "@/components/sunset-art";
import { SunsetPressable as Pressable } from "@/components/sunset-pressable";
import { SunsetStyles } from "@/constants/sunset";
import { useState } from 'react';
import { ActivityIndicator, Text, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { signInWithGitHub, handleGoogleSignIn } from '@/lib/githubAuth';
import { useAuthSession } from '@/hooks/use-auth-session';

export default function LoginScreen() {
    const { isAuthReady } = useAuthSession();

    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');

    async function signIn(
    signInFunction: () => Promise<unknown>,
    provider: string
) {
    setLoading(true);
    setMessage('');

    try {
        const session = await signInFunction();

        if (session) {
            router.replace('/home');
        }
    } catch (error) {
        setMessage(
            error instanceof Error
                ? error.message
                : `${provider} sign-in failed.`
        );
    } finally {
        setLoading(false);
    }
}

    if (!isAuthReady) {
        return (
            <ThemedView style={styles.centered}>
                <ActivityIndicator />
                <ThemedText>Checking authentication...</ThemedText>
            </ThemedView>
        );
    }

    return (
        <ThemedView style={styles.container}>
            <SafeAreaView style={styles.content}>
                <PalmLogo size={80} />
                <ThemedText type="title">Welcome</ThemedText>

                <ThemedText>
                    Sign in to start planning your trips.
                </ThemedText>

                <ThemedView type="backgroundElement" style={styles.card}>
                    <Pressable 
                    accessibilityRole="button"
                    accessibilityState={{ disabled: loading }}
                    disabled={loading}
                    style={styles.authButton}
                    onPress={() =>
                        signIn(signInWithGitHub, 'GitHub')
                    }>
                        <Text style={styles.authButtonText}>
                            {loading
                                ? 'Signing in...'
                                : 'Continue with GitHub'}
                        </Text>
                    </Pressable>

                    <Pressable 
                    accessibilityRole="button"
                    accessibilityState={{ disabled: loading }}
                    disabled={loading}
                    style={styles.authButton}
                    onPress={() =>
                        signIn(handleGoogleSignIn, 'Google')
                    }>
                        <Text style={styles.authButtonText}>
                            {loading
                                ? 'Signing in...'
                                : 'Continue with Google'}
                        </Text>
                    </Pressable>

                    {message ? (
                        <ThemedText accessibilityLiveRegion="polite">
                            {message}
                        </ThemedText>
                    ) : null}
                </ThemedView>
            </SafeAreaView>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    content: {
    flex: 1,
    width: '100%',
    alignSelf: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
    gap: Spacing.three,
    maxWidth: 560,
  },
    card: {
    padding: Spacing.four,
    gap: Spacing.three,
    ...SunsetStyles.panel,
  },
    centered: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: Spacing.three,
    },
    authButton: {
    ...SunsetStyles.button,
  },
    authButtonText: {
    fontSize: 16,
    ...SunsetStyles.buttonText,
  },
});
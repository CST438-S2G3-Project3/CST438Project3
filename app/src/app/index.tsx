import { useState } from 'react';
import { ActivityIndicator, Button, Pressable, Text, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { signInWithGitHub, handleGoogleSignIn } from '@/lib/githubAuth';
import { useAuthSession } from '@/hooks/use-auth-session';

export default function LoginScreen() {
    const { isSignedIn, isAuthReady } = useAuthSession();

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
                        signIn(signInWithGitHub, 'Google')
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
        maxWidth: 600,
        alignSelf: 'center',
        justifyContent: 'center',
        padding: Spacing.four,
        gap: Spacing.three,
    },
    card: {
        padding: Spacing.four,
        borderRadius: Spacing.three,
        gap: Spacing.three,
    },
    centered: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: Spacing.three,
    },
    authButton: {
        backgroundColor: '#005A9C',
        borderRadius: 6,
        paddingVertical: 12,
        paddingHorizontal: 16,
        alignItems: 'center',
    },
    authButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '600',
    },
});
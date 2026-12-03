import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';
import { Link, Redirect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useAuthSession } from '@/hooks/use-auth-session';

export default function HomeScreen() {
    const { isSignedIn, isAuthReady } = useAuthSession();

    if (!isAuthReady) {
        return (
            <ThemedView style={styles.centered}>
                <ActivityIndicator />
                <ThemedText>Loading...</ThemedText>
            </ThemedView>
        );
    }

    if (!isSignedIn) {
        return <Redirect href="/" />;
    }

    return (
        <ThemedView style={styles.container}>
            <SafeAreaView style={styles.content}>
                <ThemedText type="title">Home</ThemedText>
                <ThemedText>Welcome</ThemedText>
                <ThemedView type="backgroundElement" style={styles.card}>
                    <Link href="/trips" asChild>
                        <Pressable style={styles.button}>
                            <ThemedText type="smallBold">View my trips</ThemedText>
                        </Pressable>
                    </Link>

                    <Link href="/explore" asChild>
                        <Pressable style={styles.button}>
                            <ThemedText type="smallBold">Explore destinations</ThemedText>
                        </Pressable>
                    </Link>

                    <Link href="/account" asChild>
                        <Pressable style={styles.button}>
                            <ThemedText type="smallBold">Account</ThemedText>
                        </Pressable>
                    </Link>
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
        maxWidth: 700,
        alignSelf: 'center',
        padding: Spacing.four,
        justifyContent: 'center',
        gap: Spacing.three,
    },
    card: {
        padding: Spacing.four,
        borderRadius: Spacing.three,
        gap: Spacing.two,
    },
    button: {
        minHeight: 48,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: Spacing.two,
        paddingHorizontal: Spacing.three,
        backgroundColor: '#2563eb',
    },
    centered: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: Spacing.three,
    },
});
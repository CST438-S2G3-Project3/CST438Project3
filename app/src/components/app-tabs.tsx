import { NativeTabs } from 'expo-router/native-tabs';
import { useColorScheme } from 'react-native';

import { Colors } from '@/constants/theme';
import { useAuthSession } from '@/hooks/use-auth-session';

export default function AppTabs() {
    const scheme = useColorScheme();
    const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

    const { isSignedIn, isAuthReady } = useAuthSession();

    const protectedTabHidden = !isAuthReady || !isSignedIn;

    return (
        <NativeTabs
            backgroundColor={colors.background}
            indicatorColor={colors.backgroundElement}
            labelStyle={{
                selected: {
                    color: colors.text,
                },
            }}
        >
            <NativeTabs.Trigger
                name="home"
                hidden={protectedTabHidden}
            >
                <NativeTabs.Trigger.Label>
                    Home
                </NativeTabs.Trigger.Label>

                <NativeTabs.Trigger.Icon
                    src={require('@/assets/images/tabIcons/home.png')}
                    renderingMode="template"
                />
            </NativeTabs.Trigger>

            <NativeTabs.Trigger
                name="trips"
                hidden={protectedTabHidden}
            >
                <NativeTabs.Trigger.Label>
                    Trips
                </NativeTabs.Trigger.Label>

                <NativeTabs.Trigger.Icon sf="airplane" md="flight" />
            </NativeTabs.Trigger>

            <NativeTabs.Trigger name="explore">
                <NativeTabs.Trigger.Label>
                    Explore
                </NativeTabs.Trigger.Label>

                <NativeTabs.Trigger.Icon
                    src={require('@/assets/images/tabIcons/explore.png')}
                    renderingMode="template"
                />
            </NativeTabs.Trigger>

            <NativeTabs.Trigger
                name="account"
                hidden={protectedTabHidden}
            >
                <NativeTabs.Trigger.Label>
                    Account
                </NativeTabs.Trigger.Label>

                <NativeTabs.Trigger.Icon
                    sf="person.crop.circle"
                    md="account_circle"
                />
            </NativeTabs.Trigger>
        </NativeTabs>
    );
}
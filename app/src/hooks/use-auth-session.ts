import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export function useAuthSession() {
    const [isSignedIn, setIsSignedIn] = useState(false);
    const [isAuthReady, setIsAuthReady] = useState(false);

    useEffect(() => {
        let mounted = true;

        async function loadSession() {
            const {
                data: { session },
            } = await supabase.auth.getSession();

            if (mounted) {
                setIsSignedIn(Boolean(session));
                setIsAuthReady(true);
            }
        }

        void loadSession();

        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange((_event, session) => {
            if (mounted) {
                setIsSignedIn(Boolean(session));
                setIsAuthReady(true);
            }
        });

        return () => {
            mounted = false;
            subscription.unsubscribe();
        };
    }, []);

    return {
        isSignedIn,
        isAuthReady,
    };
}
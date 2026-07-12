import { createContext, PropsWithChildren, useContext, useEffect, useMemo, useState } from "react";
import type { AppRole, ModuleKey, Profile } from "@/types/gympro";
import { demoModules, demoProfiles } from "./demoData";
import { isSupabaseConfigured, supabase } from "./supabase";

type AuthContextValue = {
  profile: Profile | null;
  enabledModules: ModuleKey[];
  isLoading: boolean;
  isDemoMode: boolean;
  signInDemo: (role: AppRole) => void;
  signInWithPassword: (email: string, password: string) => Promise<void>;
  signUpWithPassword: (input: SignUpInput) => Promise<{ needsEmailConfirmation: boolean }>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

type SignUpInput = {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
  gymName: string;
};

async function loadProfile(userId: string) {
  if (!supabase) throw new Error("Supabase is not configured");

  const { data: profileRow, error } = await supabase.from("profiles").select("*").eq("id", userId).single();
  if (error) throw error;

  return profileRow as Profile;
}

async function loadEnabledModules(gymId: string | null) {
  if (!supabase || !gymId) return demoModules;

  const { data, error } = await supabase
    .from("gym_modules")
    .select("module_key")
    .eq("gym_id", gymId)
    .eq("enabled", true);

  if (error || !data?.length) return demoModules;
  return data.map((row) => row.module_key as ModuleKey);
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [enabledModules, setEnabledModules] = useState<ModuleKey[]>(demoModules);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    if (!isSupabaseConfigured || !supabase) {
      setIsLoading(false);
      return;
    }

    const client = supabase;

    async function loadSession() {
      const { data } = await client.auth.getSession();
      const userId = data.session?.user.id;

      if (!userId) {
        if (isMounted) setIsLoading(false);
        return;
      }

      const profileRow = await loadProfile(userId);
      const modules = await loadEnabledModules(profileRow?.gym_id ?? null);
      if (isMounted) {
        setProfile(profileRow);
        setEnabledModules(modules);
        setIsLoading(false);
      }
    }

    loadSession();

    const { data: authListener } = client.auth.onAuthStateChange(async (_event, session) => {
      if (!isMounted) return;

      if (!session?.user.id) {
        setProfile(null);
        setEnabledModules(demoModules);
        setIsLoading(false);
        return;
      }

      try {
        const profileRow = await loadProfile(session.user.id);
        setProfile(profileRow);
        setEnabledModules(await loadEnabledModules(profileRow.gym_id));
      } catch {
        setProfile(null);
      } finally {
        setIsLoading(false);
      }
    }) ?? { subscription: null };

    return () => {
      isMounted = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      profile,
      enabledModules,
      isLoading,
      isDemoMode: !isSupabaseConfigured,
      signInDemo(role) {
        setProfile(demoProfiles[role]);
        setEnabledModules(demoModules);
      },
      async signInWithPassword(email, password) {
        if (!supabase) {
          setProfile(demoProfiles.gym_admin);
          return;
        }

        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;

        const profileRow = await loadProfile(data.user.id);
        setProfile(profileRow);
        setEnabledModules(await loadEnabledModules(profileRow.gym_id));
      },
      async signUpWithPassword({ email, password, fullName, phone, gymName }) {
        if (!supabase) {
          setProfile(demoProfiles.gym_admin);
          setEnabledModules(demoModules);
          return { needsEmailConfirmation: false };
        }

        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName,
              gym_name: gymName,
              phone,
              role: "gym_admin"
            }
          }
        });

        if (error) throw error;

        if (!data.session || !data.user) {
          return { needsEmailConfirmation: true };
        }

        const profileRow = await loadProfile(data.user.id);
        setProfile(profileRow);
        setEnabledModules(await loadEnabledModules(profileRow.gym_id));
        return { needsEmailConfirmation: false };
      },
      async signOut() {
        if (supabase) {
          await supabase.auth.signOut();
        }
        setProfile(null);
      }
    }),
    [enabledModules, isLoading, profile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
}

export function homeForRole(role: AppRole) {
  if (role === "platform_owner" || role === "gym_admin") return "/(admin)/dashboard";
  if (role === "manager") return "/(manager)/dashboard";
  if (role === "trainer") return "/(trainer)/dashboard";
  return "/(member)/dashboard";
}

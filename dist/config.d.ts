import type { User } from "@supabase/supabase-js";
export type AuthProvider = "otp" | "google" | "github";
export type SignInContext = {
    user: {
        id: string;
        email: string;
        raw: User;
    };
    isNewUser: boolean;
};
export type SignInResult = {
    redirectTo?: string;
} | void;
export type AuthPaths = {
    /** Dove mandare chi non è autenticato. */
    signIn: string;
    /** Destinazione predefinita dopo un accesso riuscito. */
    afterSignIn: string;
    /** Destinazione dopo l'uscita. */
    afterSignOut: string;
    /** Prefissi di route che richiedono un utente. */
    protected: string[];
};
export type AuthConfig = {
    appName: string;
    providers: AuthProvider[];
    paths: AuthPaths;
    callbackPath: string;
    /**
     * Punto di estensione dell'app: crea il profilo, registra l'evento, decide
     * un redirect diverso. Il package non conosce il database dell'app.
     */
    onSignIn?: (ctx: SignInContext) => Promise<SignInResult> | SignInResult;
};
export type DefineAuthInput = Omit<AuthConfig, "callbackPath"> & {
    callbackPath?: string;
};
export declare function defineAuth(input: DefineAuthInput): AuthConfig;
export declare function isProtectedPath(pathname: string, protectedPaths: string[]): boolean;

import type { AuthProvider } from "../config";
import type { ActionState } from "../server/actions";
export declare function SignInCard({ providers, actions, next, title, hint, }: {
    providers: AuthProvider[];
    actions: {
        requestCode: (formData: FormData) => Promise<ActionState>;
        verifyCode: (formData: FormData) => Promise<ActionState>;
        startOAuth: (formData: FormData) => void | Promise<void>;
    };
    next?: string;
    title?: string;
    hint?: string;
}): import("react").JSX.Element;

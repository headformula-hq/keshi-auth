import type { AuthProvider } from "../config";
import type { ActionState } from "../server/actions";
export declare function SignInCard({ providers, actions, next, title, hint, emailIniziale, }: {
    providers: AuthProvider[];
    actions: {
        requestCode: (formData: FormData) => Promise<ActionState>;
        verifyCode: (formData: FormData) => Promise<ActionState>;
        startOAuth: (formData: FormData) => void | Promise<void>;
    };
    next?: string;
    title?: string;
    hint?: string;
    /**
     * Indirizzo già noto a chi mostra la card: il campo nasce compilato e chi
     * accede deve solo premere. Lo usa chi arriva da un link mandato a quello
     * stesso indirizzo — un invito, una proposta da firmare — dove richiedere
     * l'email significa chiedere di ricordare a quale casella abbiamo scritto.
     * Resta modificabile: è un valore iniziale, non un vincolo.
     */
    emailIniziale?: string;
}): import("react").JSX.Element;

export declare function ProviderButton({ provider, next, action, disabled, }: {
    provider: "google" | "github";
    next?: string;
    action: (formData: FormData) => void | Promise<void>;
    disabled?: boolean;
}): import("react").JSX.Element;

export { defineAuth, isProtectedPath } from "./config";
export type {
  AuthConfig,
  AuthPaths,
  AuthProvider,
  DefineAuthInput,
  SignInContext,
  SignInResult,
} from "./config";
export { safeRedirectPath, resolveOrigin } from "./redirect";
export { isNewUser } from "./user";
export { emailSchema, otpSchema } from "./schemas";

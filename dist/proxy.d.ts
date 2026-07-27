import { NextResponse, type NextRequest } from "next/server";
import { type AuthConfig } from "./config";
export declare const AUTH_PROXY_MATCHER: string[];
export declare function createAuthProxy(auth: AuthConfig): {
    proxy: (request: NextRequest) => Promise<NextResponse<unknown>>;
};

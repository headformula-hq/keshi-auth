import { NextResponse, type NextRequest } from "next/server";
import { type AuthConfig } from "./config";
export declare function createAuthProxy(auth: AuthConfig): {
    proxy: (request: NextRequest) => Promise<NextResponse<unknown>>;
    config: {
        matcher: string[];
    };
};

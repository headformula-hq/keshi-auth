import { NextResponse, type NextRequest } from "next/server";
import type { AuthConfig } from "./config";
export declare function createCallbackHandler(auth: AuthConfig): (request: NextRequest) => Promise<NextResponse>;

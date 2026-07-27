import { z } from "zod";
export declare const emailSchema: z.ZodEmail;
export declare const otpSchema: z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>;

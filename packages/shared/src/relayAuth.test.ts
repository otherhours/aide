import { describe, expect, it } from "vite-plus/test";

import {
  clerkFrontendApiHostnameFromPublishableKey,
  clerkFrontendApiUrlFromPublishableKey,
} from "./relayAuth.ts";

const clerkPublishableKey = (hostname: string): string => `pk_test_${btoa(`${hostname}$`)}`;

describe("Clerk relay auth", () => {
  it("derives a custom Frontend API hostname from a Clerk publishable key", () => {
    expect(clerkFrontendApiHostnameFromPublishableKey(clerkPublishableKey("platy.invalid"))).toBe(
      "platy.invalid",
    );
    expect(clerkFrontendApiUrlFromPublishableKey(clerkPublishableKey("platy.invalid"))).toBe(
      "https://platy.invalid",
    );
  });
});

import { afterEach, beforeEach, describe, expect, test, vi } from "@/test";

describe("anthropic-wif-credentials", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    vi.resetModules();
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.unstubAllGlobals();
  });

  describe("isAnthropicWifEnabled", () => {
    test("returns false when WIF is not configured", async () => {
      const { isAnthropicWifEnabled } = await import(
        "@/clients/anthropic-wif-credentials"
      );
      expect(isAnthropicWifEnabled()).toBe(false);
    });

    test("requires service account configuration", async () => {
      process.env.ARCHESTRA_ANTHROPIC_WIF_ENABLED = "true";
      process.env.ARCHESTRA_ANTHROPIC_WIF_FEDERATION_RULE_ID = "fdrl_test";
      process.env.ARCHESTRA_ANTHROPIC_WIF_ORGANIZATION_ID =
        "00000000-0000-0000-0000-000000000000";

      const { isAnthropicWifEnabled } = await import(
        "@/clients/anthropic-wif-credentials"
      );

      expect(isAnthropicWifEnabled()).toBe(false);
    });
  });

  describe("getAnthropicWifAccessToken", () => {
    test("exchanges an identity token with Anthropic's JSON token request", async () => {
      process.env.ARCHESTRA_ANTHROPIC_WIF_ENABLED = "true";
      process.env.ARCHESTRA_ANTHROPIC_WIF_FEDERATION_RULE_ID = "fdrl_test";
      process.env.ARCHESTRA_ANTHROPIC_WIF_ORGANIZATION_ID =
        "00000000-0000-0000-0000-000000000000";
      process.env.ARCHESTRA_ANTHROPIC_WIF_SERVICE_ACCOUNT_ID = "svac_test";
      process.env.ARCHESTRA_ANTHROPIC_WIF_WORKSPACE_ID = "wrkspc_test";
      process.env.ANTHROPIC_IDENTITY_TOKEN = "identity-jwt";

      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: vi.fn().mockResolvedValue({
          access_token: "sk-ant-oat01-token",
          token_type: "Bearer",
          expires_in: 3600,
          scope: "workspace:developer",
        }),
      });
      vi.stubGlobal("fetch", fetchMock);

      const { getAnthropicWifAccessToken } = await import(
        "@/clients/anthropic-wif-credentials"
      );

      await expect(getAnthropicWifAccessToken()).resolves.toBe(
        "sk-ant-oat01-token",
      );
      await expect(getAnthropicWifAccessToken()).resolves.toBe(
        "sk-ant-oat01-token",
      );

      expect(fetchMock).toHaveBeenCalledOnce();
      const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(url).toBe("https://api.anthropic.com/v1/oauth/token");
      expect(init.method).toBe("POST");
      expect(init.headers).toMatchObject({
        "Content-Type": "application/json",
        "anthropic-version": "2023-06-01",
      });
      expect(JSON.parse(init.body as string)).toEqual({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion: "identity-jwt",
        federation_rule_id: "fdrl_test",
        organization_id: "00000000-0000-0000-0000-000000000000",
        service_account_id: "svac_test",
        workspace_id: "wrkspc_test",
      });
    });
  });
});

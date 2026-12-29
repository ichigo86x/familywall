import { describe, expect, it, vi } from "vitest";
import type { CalDavClient } from "./caldav/caldav-client";
import type { CookidooClient } from "./cookidoo/cookidoo-client";
import type { GoogleClient } from "./google/google-client";
import { IcloudBridgeError, type IcloudBridge } from "./icloud-web/icloud-bridge";
import { ProvidersService } from "./providers.service";
import { createTestContext } from "../../test/test-context";

describe("iCloud provider verification", () => {
  const setup = (bridge: Partial<IcloudBridge>) => {
    const ctx = createTestContext();
    const account = ctx.accounts.insert({
      provider: "icloudweb",
      label: "Promemoria",
      username: "family@example.com",
      password: "secret",
      serverUrl: null
    });
    const service = new ProvidersService(
      ctx.accounts,
      {} as CalDavClient,
      {} as CookidooClient,
      {} as GoogleClient,
      bridge as IcloudBridge
    );
    return { account, service };
  };

  it("does not automatically send a code while reconnecting, and allows explicit resend", async () => {
    const bridge = {
      login: vi.fn(async () => ({ status: "2fa" as const })),
      requestCode: vi.fn(async () => ({ status: "sent" as const }))
    };
    const { account, service } = setup(bridge);

    expect((await service.reconnectIcloud(account.id)).status).toBe("verify");
    expect(bridge.requestCode).not.toHaveBeenCalled();

    await service.requestIcloudCode(account.id);
    await service.requestIcloudCode(account.id);
    expect(bridge.requestCode).toHaveBeenCalledTimes(2);
  });

  it("reopens a lost bridge session before explicitly requesting the code", async () => {
    const bridge = {
      requestCode: vi
        .fn()
        .mockRejectedValueOnce(new IcloudBridgeError("auth_required", "Sessione da aprire."))
        .mockResolvedValueOnce({ status: "sent" as const }),
      login: vi.fn(async () => ({ status: "2fa" as const }))
    };
    const { account, service } = setup(bridge);

    await service.requestIcloudCode(account.id);

    expect(bridge.login).toHaveBeenCalledWith(account.id, { appleId: account.username, password: "secret" });
    expect(bridge.requestCode).toHaveBeenCalledTimes(2);
  });
});

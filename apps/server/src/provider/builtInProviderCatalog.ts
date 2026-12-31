import type { ProviderDriverKind, ProviderInstanceId } from "@platy/contracts/providerInstance";
import type { ServerProvider } from "@platy/contracts/server";
import type * as Stream from "effect/Stream";
import type { ManagedServerProvider } from "@platy/provider-core/server/snapshot";

export type ProviderSnapshotSource = {
  readonly instanceId: ProviderInstanceId;
  readonly driverKind: ProviderDriverKind;
  readonly getSnapshot: ManagedServerProvider["getSnapshot"];
  readonly refresh: ManagedServerProvider["refresh"];
  readonly streamChanges: Stream.Stream<ServerProvider>;
};

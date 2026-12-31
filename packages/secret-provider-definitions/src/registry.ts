import { makeSecretProviderDefinitionRegistry } from "@platy/secret-provider-core/shared/definition";
import * as OnePassword from "@platy/secret-provider-onepassword/shared/definition";

export const builtInSecretProviderDefinitions = makeSecretProviderDefinitionRegistry([
  OnePassword.definition,
]);

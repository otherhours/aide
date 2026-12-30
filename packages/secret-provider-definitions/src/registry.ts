import { makeSecretProviderDefinitionRegistry } from "@aide/secret-provider-core/shared/definition";
import * as OnePassword from "@aide/secret-provider-onepassword/shared/definition";

export const builtInSecretProviderDefinitions = makeSecretProviderDefinitionRegistry([
  OnePassword.definition,
]);

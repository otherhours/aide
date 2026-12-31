import { makeSecretProviderDefinitionRegistry } from "@diffy/secret-provider-core/shared/definition";
import * as OnePassword from "@diffy/secret-provider-onepassword/shared/definition";

export const builtInSecretProviderDefinitions = makeSecretProviderDefinitionRegistry([
  OnePassword.definition,
]);

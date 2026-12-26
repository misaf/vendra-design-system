import type {ShellConfiguration, ShellProvider} from '../storefront/shell/shell-contract.ts';

export function createDemoShellProvider(configuration: ShellConfiguration): ShellProvider {
  return {
    async read() {
      return configuration;
    }
  };
}

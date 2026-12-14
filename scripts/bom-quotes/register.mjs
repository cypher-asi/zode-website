import { registerHooks } from "node:module";
const SRC = new URL("../../src/", import.meta.url);

// The app's TypeScript imports omit the extension and use the `@/` alias, as the bundler allows.
registerHooks({
  resolve(specifier, context, next) {
    const target = specifier.startsWith("@/") ? new URL(specifier.slice(2), SRC).href : specifier;
    try {
      return next(target, context);
    } catch (error) {
      if (/^(\.|file:)/.test(target) && !/\.[cm]?[jt]s$/.test(target)) return next(`${target}.ts`, context);
      throw error;
    }
  },
});

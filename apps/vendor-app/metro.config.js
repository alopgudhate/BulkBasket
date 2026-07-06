const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, '../..');

const config = getDefaultConfig(projectRoot);

// pnpm monorepo: watch the workspace root so Metro sees shared-types, and
// follow pnpm's symlinked node_modules (each package resolves its own deps
// from its own isolated node_modules via symlink realpath). Do NOT disable
// hierarchical lookup here — that setting is for hoisted (npm/yarn) layouts
// and breaks pnpm's per-package resolution (a package like expo resolving
// its own dependency expo-modules-core from its own node_modules).
config.watchFolders = [workspaceRoot];
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(workspaceRoot, 'node_modules'),
];
config.resolver.unstable_enableSymlinks = true;

module.exports = config;

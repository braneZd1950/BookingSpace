const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, '..');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(projectRoot);

// shared/platformLegal — isti tekstovi kao web
config.watchFolders = [path.resolve(workspaceRoot, 'shared')];

// Keep resolution inside mobile/node_modules (monorepo parent has no expo).
// Intentional: expo-doctor flags disableHierarchicalLookup !== false; required for this monorepo.
config.resolver.nodeModulesPaths = [path.resolve(projectRoot, 'node_modules')];
config.resolver.disableHierarchicalLookup = true;

module.exports = config;

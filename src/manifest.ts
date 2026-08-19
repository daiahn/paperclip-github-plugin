import { createRequire } from 'node:module';
import type { PaperclipPluginManifestV1 } from '@paperclipai/plugin-sdk';

import { GITHUB_AGENT_TOOLS } from './github-agent-tools.ts';
import {
  COMPANY_METRIC_API_ROUTE_KEY,
  COMPANY_METRIC_API_ROUTE_PATH,
  GITHUB_SYNC_PLUGIN_ID
} from './kpi-contract.ts';

const require = createRequire(import.meta.url);
const packageJson = require('../package.json') as { version?: unknown };
const SCHEDULE_TICK_CRON = '* * * * *';
const MANIFEST_VERSION =
  process.env.PLUGIN_VERSION?.trim()
  || (typeof packageJson.version === 'string' && packageJson.version.trim())
  || process.env.npm_package_version?.trim()
  || '0.0.0-dev';

export const manifest: PaperclipPluginManifestV1 = {
  id: GITHUB_SYNC_PLUGIN_ID,
  apiVersion: 1,
  version: MANIFEST_VERSION,
  displayName: 'GitHub Sync',
  description: 'Synchronize GitHub issues into Paperclip projects.',
  author: 'Álvaro Sánchez-Mariscal',
  categories: ['connector', 'ui'],
  capabilities: [
    'ui.sidebar.register',
    'ui.page.register',
    'ui.dashboardWidget.register',
    'ui.detailTab.register',
    'ui.action.register',
    'plugin.state.read',
    'plugin.state.write',
    'instance.settings.register',
    'projects.read',
    'execution.workspaces.read',
    'issues.read',
    'issues.checkout',
    'issues.create',
    'issues.update',
    'issues.wakeup',
    'issue.relations.read',
    'issue.comments.read',
    'issue.comments.create',
    'agents.read',
    'jobs.schedule',
    'api.routes.register',
    'http.outbound',
    'secrets.read-ref',
    'agent.tools.register',
    'webhooks.receive'
  ],
  instanceConfigSchema: {
    type: 'object',
    properties: {
      githubTokenRefs: {
        type: 'object',
        title: 'GitHub Token Secrets',
        additionalProperties: {
          type: 'string'
        }
      },
      paperclipBoardApiTokenRefs: {
        type: 'object',
        title: 'Paperclip Board Token Secrets',
        additionalProperties: {
          type: 'string'
        }
      },
      paperclipApiBaseUrl: {
        type: 'string',
        title: 'Trusted Paperclip API Origin'
      },
      mirrorIssueCommentsToGitHub: {
        type: 'boolean',
        title: 'Mirror Paperclip Issue Comments to GitHub',
        description:
          'When enabled, comments written on Paperclip issues that are linked to GitHub issues are posted to the linked GitHub issue. Disabled by default.',
        default: false
      },
      mirrorIssueCommentsToGitHubByCompanyId: {
        type: 'object',
        title: 'Mirror Paperclip Issue Comments to GitHub (per company)',
        additionalProperties: {
          type: 'boolean'
        }
      },
      deferManualSyncsToScheduler: {
        type: 'boolean',
        title: 'Defer Manual Syncs to the Scheduler',
        description:
          'Queue "Run sync" requests for the next scheduled job tick instead of running them inside the action invocation. Enable on hosts whose performAction RPC has a hard timeout that expires the invocation scope mid-sync. Disabled by default.',
        default: false
      }
    }
  },
  webhooks: [
    {
      endpointKey: 'github',
      displayName: 'GitHub Events',
      description:
        'Receives GitHub issue, comment, pull request, and check events (HMAC-verified) and queues near-real-time targeted syncs.'
    }
  ],
  jobs: [
    {
      jobKey: 'sync.github-issues',
      displayName: 'Sync GitHub issues',
      description: 'Checks for GitHub issue updates and syncs them on the configured cadence.',
      schedule: SCHEDULE_TICK_CRON
    }
  ],
  apiRoutes: [
    {
      routeKey: COMPANY_METRIC_API_ROUTE_KEY,
      method: 'POST',
      path: COMPANY_METRIC_API_ROUTE_PATH,
      auth: 'agent',
      capability: 'api.routes.register'
    }
  ],
  tools: GITHUB_AGENT_TOOLS,
  entrypoints: {
    worker: './dist/worker.js',
    ui: './dist/ui/'
  },
  ui: {
    slots: [
      {
        type: 'page',
        id: 'paperclip-github-plugin-project-pull-requests-page',
        displayName: 'Pull Requests',
        exportName: 'GitHubSyncProjectPullRequestsPage',
        routePath: 'github-pull-requests'
      },
      {
        type: 'projectSidebarItem',
        id: 'paperclip-github-plugin-project-pull-requests-sidebar-item',
        displayName: 'Pull Requests',
        exportName: 'GitHubSyncProjectPullRequestsSidebarItem',
        entityTypes: ['project'],
        order: 40
      },
      {
        type: 'dashboardWidget',
        id: 'paperclip-github-plugin-dashboard-widget',
        displayName: 'GitHub Sync',
        exportName: 'GitHubSyncDashboardWidget'
      },
      {
        type: 'dashboardWidget',
        id: 'paperclip-github-plugin-kpi-dashboard-widget',
        displayName: 'GitHub KPIs',
        exportName: 'GitHubSyncKpiDashboardWidget'
      },
      {
        type: 'taskDetailView',
        id: 'paperclip-github-plugin-issue-detail-tab',
        displayName: 'GitHub',
        exportName: 'GitHubSyncIssueTaskDetailView',
        entityTypes: ['issue']
      },
      {
        type: 'globalToolbarButton',
        id: 'paperclip-github-plugin-global-toolbar-button',
        displayName: 'GitHub Sync',
        exportName: 'GitHubSyncGlobalToolbarButton'
      },
      {
        type: 'toolbarButton',
        id: 'paperclip-github-plugin-toolbar-button',
        displayName: 'GitHub Sync',
        exportName: 'GitHubSyncEntityToolbarButton',
        entityTypes: ['project']
      },
      {
        type: 'settingsPage',
        id: 'paperclip-github-plugin-settings-page',
        displayName: 'GitHub Sync',
        exportName: 'GitHubSyncSettingsPage'
      }
    ]
  }
};

export default manifest;

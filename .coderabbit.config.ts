// CodeRabbit review configuration (V3, TypeScript).
//
// This file carries over the settings this repository used before it had a
// configuration file, with one change: automatic approvals (below), which the
// web settings carry too. Every value CodeRabbit attributed to the repository's
// web settings is pinned here; values it attributed to defaults are left to the
// V3 defaults, which match them.
// `inheritance: false` freezes these values so later changes to the web
// settings don't silently change reviews.
//
// Reference: https://docs.coderabbit.ai/reference/configuration-v3
import {defineConfig} from '@coderabbitai/config';

export default defineConfig({
  version: 3,
  inheritance: false,
  language: 'en-US',
  reviews: {
    behavior: {
      profile: 'chill',
      // The one deliberate change: approvals were off. Merges here go through
      // CodeRabbit's approval, which needs automatic approvals on. Authors can't
      // approve their own pull requests with the approve command. Keep these
      // values the same as the repository's web settings.
      auto_approvals: {
        enabled: true,
        allow_author_approval: false,
      },
      code_guidelines: {
        enabled: true,
      },
      status: {
        progress_updates: true,
        fail_on_error: false,
      },
    },
    auto_review: {
      enabled: true,
      incremental_review: true,
      drafts: false,
    },
    output: {
      summary: {
        placement: 'off',
        placeholder: '@coderabbitai summary',
      },
      walkthrough: {
        collapse: false,
        review_status: true,
        changed_files_summary: true,
        related_issues: true,
        related_prs: true,
      },
      metadata: {
        labels: {
          mode: 'suggest',
        },
        reviewers: {
          mode: 'suggest',
        },
      },
    },
    tools: {
      'ast-grep': {essential_rules: true},
      shellcheck: {enabled: true},
      ruff: {enabled: true},
      markdownlint: {enabled: true},
      'github-checks': {enabled: true},
      languagetool: {enabled: true, enabled_only: false, level: 'default'},
      biome: {enabled: true},
      hadolint: {enabled: true},
      swiftlint: {enabled: true},
      phpstan: {enabled: true, level: 'default'},
      phpmd: {enabled: true},
      phpcs: {enabled: true},
      'golangci-lint': {enabled: true},
      yamllint: {enabled: true},
      gitleaks: {enabled: true},
      checkov: {enabled: true},
      detekt: {enabled: true},
      eslint: {enabled: true},
      flake8: {enabled: true},
      rubocop: {enabled: true},
      buf: {enabled: true},
      regal: {enabled: true},
      actionlint: {enabled: true},
      pmd: {enabled: true},
      cppcheck: {enabled: true},
      semgrep: {enabled: true},
      circleci: {enabled: true},
      clippy: {enabled: true},
      sqlfluff: {enabled: true},
      prismaLint: {enabled: true},
      pylint: {enabled: true},
      oxc: {enabled: true},
      shopifyThemeCheck: {enabled: true},
      luacheck: {enabled: true},
      brakeman: {enabled: true},
      dotenvLint: {enabled: true},
      htmlhint: {enabled: true},
      checkmake: {enabled: true},
      osvScanner: {enabled: true},
    },
  },
  fun: {
    tone_instructions: '',
    art: true,
    // V2 turned fortunes on by default; V3 turns them off, so pin the old value.
    in_progress_fortune: true,
  },
});

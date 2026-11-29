// CodeRabbit review configuration (V3, TypeScript).
//
// Only deliberate choices live here; everything else is a V3 default.
// `inheritance: false` makes that literal: an unset value is the V3 default,
// never a value from the repository's web settings.
//
// Pre-merge checks live in .coderabbit/pre-merge-checks/.
//
// Reference: https://docs.coderabbit.ai/reference/configuration-v3
import {defineConfig} from '@coderabbitai/config';

export default defineConfig({
  version: 3,
  inheritance: false,
  reviews: {
    behavior: {
      // Merges here go through CodeRabbit's approval after a completed review.
      // Authors can't approve their own pull requests with the approve command.
      // Keep these values the same as the repository's web settings.
      auto_approvals: {
        enabled: true,
        allow_author_approval: false,
      },
    },
    auto_review: {
      // Review pull requests from the moment they open, drafts included.
      drafts: true,
      // Keep reviewing every push instead of pausing after five commits.
      pause_after_reviewed_commits: 0,
    },
    output: {
      // A release-notes summary in the walkthrough comment, leaving the
      // author's description as written.
      summary: {
        placement: 'walkthrough',
      },
    },
  },
  fun: {
    tone_instructions:
      'Treat authors, human or agent, as capable collaborators: give context and the outcome you want, leave the approach to them, and flag concrete risks or broken boundaries, not preferred process.',
  },
});

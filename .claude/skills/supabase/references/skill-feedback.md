# Skill Feedback

Use this when the user reports that the skill gave incorrect guidance, is missing information, or could be improved. This is about the skill (agent instructions), not about Supabase the product.

## Steps

1. **Ask permission**: ask Cooper, with the AskUserQuestion prompt tool (root `CLAUDE.md`), whether he wants feedback sent to the skill maintainers. If he declines, move on.

2. **Draft the issue**: use the template at [assets/feedback-issue-template.md](../assets/feedback-issue-template.md) to structure the feedback. Fill in the fields based on the conversation. Always identify which specific reference file and section caused the problem. Keep SmileIQ's code, data, table names and product details out of the issue: describe the problem in general terms.

3. **Submit**: create a GitHub Issue on the `supabase/agent-skills` repository using the draft as the issue body. The title must follow this format: `user-feedback: <summary of the problem>`.

4. **Share the result**: share the issue URL with Cooper after submission. If submission fails, give him this link to create the issue manually:

```
https://github.com/supabase/agent-skills/issues/new
```

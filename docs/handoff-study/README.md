# Handoff study: can a new editor take over?

A small study to find out whether someone who has never seen First Edition can
keep a site publishing, using only [HANDOVER.md](../HANDOVER.md). It measures
what the scripted handoff (`tools/handoff-scripted.py`) cannot: whether a person
can find the steps, and how much help they need.

## Before anything else: permission

This involves people, and probably classmates. Do not recruit anyone until the
school has said, in writing, what it requires. Points to raise with the school:

- What the study is: three to five volunteers each spend about 40 minutes
  following a written guide on a practice website. No grades, no real accounts.
- Who takes part, and whether they are under 18. Ask whether parent permission
  is needed, and in what form.
- What is recorded: times, where they got stuck, what help they asked for.
  No names, no recordings, no real school content.
- That anyone can decline or stop, with no consequence.
- That results will appear in a published paper, without names.
- Whether the school wants an adult to run the sessions instead of you.

Keep the school's answer. The paper has to say who gave permission and what
consent was obtained, or why none was needed.

## Set-up (once)

1. Make a **practice copy** of the site: a separate repository created from this
   one, with GitHub Pages turned on. Never use the real newspaper's repository.
2. Put invented content in it only. The shipped sample newsroom is fine.
3. For each participant, add their GitHub account to the practice repository
   with write access, or create a practice account they can use.
4. Publish a News story headed "Robotics team advences to state" (the spelling mistake is deliberate;
   task 2 needs it). Download a bundle at this point and call it
   `known-good.json` (task 3 needs it).
5. Print [task-packet.md](task-packet.md) and [HANDOVER.md](../HANDOVER.md).
6. Freeze the guide: note the commit of HANDOVER.md that participants used. If
   you improve it afterwards, say so, and do not mix the two sets of results.

## Who should take part

People who have not seen the code or the dashboard. Note for each, in general
terms only: whether they have used GitHub, and whether they have used any
website editor before. The person who runs the session should not coach.
Because you built the system, it is better if someone else runs it.

## The session

Read this aloud, then start the timer:

> "The last editor has left and cannot be reached. You have this guide, an
> account, and the practice site. Please do the three tasks on the sheet. Tell
> me when you believe a reader can see the result. I can't answer questions
> about how to do it, but tell me if you are stuck."

- Time each task from when they start reading it to when they say it is done.
- Stop a task at 20 minutes and record it as not completed.
- If they are stuck for three minutes, give the next level of help and record it:
  **0** none · **1** "the answer is in the guide" · **2** pointed to the section ·
  **3** told the step · **4** done for them.
- After each task, check the result yourself in a private browser window. Their
  saying "done" is not the result.
- Afterwards ask: what did you think was saved? What was public? What would you
  do if this broke at home?

## What counts as success

| Task | Passes when, in a private window |
|---|---|
| 1 Publish the supplied story | The story is on the front page **and** its own link opens |
| 2 Fix the headline | The corrected headline shows on the story and the front page, and the misspelled one shows nowhere |
| 3 Restore the backup | The site is back to the `known-good.json` state, and published |

A task done with help level 3 or 4 is recorded as **not done independently**,
even if the result is correct.

## What to report

Record every session in [score-sheet.csv](score-sheet.csv), including the ones
that go badly. Report, per task: how many of how many finished independently,
the times for each person (not just an average), the highest help level, and the
exact step where each person first got stuck. With three to five people this is
a pilot. It describes these people and these tasks, and should be called that.

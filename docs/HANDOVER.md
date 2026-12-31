# Taking over the paper's website

This guide is for the editor who inherits a First Edition site from someone who
has graduated or stepped down. It assumes the **standalone** setup: the site is
a folder in a GitHub repository, served by GitHub Pages. You do not need to
install anything, and you do not need to read code.

It is written to be followed without help from the person who set the site up.
If a step does not work as written, that is a fault in this guide: note where
you got stuck, and fix the guide for the next editor.

## 1. What you should have been given

Ask the adviser (not the outgoing editor's laptop) for these four things.

| Item | Why you need it |
|---|---|
| The site's public address | To check what readers see |
| Write access to the GitHub repository, on **your own** GitHub account | To publish. Never share or inherit someone else's login |
| The newest backup file (`...bundle.json`) | To recover if something goes wrong |
| The date this guide was last followed start to finish | To know how far to trust it |
| Who owns the web address, and when it renews (section 9) | If the address lapses, the site disappears even though nothing is broken |

The repository should belong to the school or the adviser, not to a student.
If it belongs to a student who is leaving, ask the adviser to have it
transferred before that student goes.

**What cannot be handed over:** anything the outgoing editor wrote but never
published or backed up. Drafts live in one browser on one computer. If that
computer is gone, those drafts are gone. Ask them to press **Download bundle
(.json)** and send you the file before they leave.

## 2. Your first fifteen minutes

1. Open the public address. Read the front page. Open one story.
2. Add `/editor.html` to the address to open the dashboard. How you sign in is
   described in [ADVISER.md](ADVISER.md#how-editors-sign-in).
3. Open the **Content** tab. Every published story should be listed.
4. Look at the line under **Publish & transfer**. On a browser that has never
   edited this site it should not say you have unpublished changes. If it does,
   stop and tell the adviser before publishing anything.
5. Press **Download bundle (.json)** and keep the file somewhere the next editor
   can reach. This is your first backup.

## 3. Publish a story

1. On the **Content** tab, press **+ Add new content** under the section the
   story belongs in. Write it, set its date, save.
2. Press **Download to publish**. Your browser saves a file named
   `published-content.js`.
3. On GitHub, open the repository, go into the `site` folder, choose
   **Add file → Upload files**, and upload that file. It replaces the old one.
4. Write a one-line description of what changed and press **Commit changes**.
5. Open the repository's **Actions** tab. Wait until **Story pages** and then
   **Deploy site** both show a green tick. This usually takes a few minutes.
6. Open the public address in a private window and find your story.

A story is not published until step 6 works. Saving in the dashboard only
changes your own browser.

## 4. Fix a mistake in a published story

1. On the **Content** tab, open the story, correct it, save.
2. Repeat steps 2 to 6 of "Publish a story".
3. In the private window, check both the story and the front-page headline.

Links already shared in messages may keep showing the old headline for a while.
That is the messaging app's copy, not the site.

## 5. Take a backup, and restore one

- **Back up:** Content tab → **Download bundle (.json)**. Do this after every
  issue and keep the file outside your own laptop.
- **Restore:** Content tab → **Load bundle…** → choose the file. This replaces
  what is in your browser with what is in the file. Then publish (section 3) if
  readers should see it.

## 6. Undo the last publish

1. On GitHub, open the `site` folder and click `published-content.js`.
2. Click **History**. Each line is one publish.
3. Open the version you want back, press the **⋯** menu, and choose **View
   file**, then **Download raw file**.
4. Upload that file to the `site` folder as in section 3, steps 3 to 6.

## 7. If something goes wrong

| What you see | What it means | What to do |
|---|---|---|
| Your story is in the dashboard but not on the site | It was saved but not published | Section 3, from step 2 |
| A red cross on the Actions tab | A check or the deploy failed | Open it, read the last lines, and send them to the adviser. The previous version of the site stays up |
| The story is on the front page but its own link is missing | The story page has not been built or deployed yet | Wait for both green ticks. If they are green and it is still missing, publish again |
| The dashboard says storage is full | Photos saved in the browser are too large | Use smaller images, or link to them instead |
| Two editors' work disagrees | Each browser holds its own copy | Decide whose copy is right, download that bundle, and have everyone else **Load bundle…** |
| The dashboard looks empty on a new computer | Nothing is wrong; that browser has no local edits | The published stories still appear. Load the newest bundle to continue unpublished work |

## 8. Before you leave

1. Publish anything that should be published.
2. Press **Download bundle (.json)** and give the file to the adviser.
3. Make sure your successor has their own GitHub access, then ask the adviser
   to remove yours.
4. Have your successor follow this guide once while you watch and say nothing.
   Fix whatever confused them, and write today's date here.

## 9. The web address: who owns it and how it is handed over

The site has three owners, and they are usually three different accounts. A
handover that passes on only the first one leaves the next editor unable to fix
the other two.

| What | Who should own it | What the next editor needs |
|---|---|---|
| The repository and its Pages settings | The school, club or adviser, as a GitHub organization | Their own account added with write access; one adult with admin access |
| The domain name (for example `ourpaper.org`), bought from a registrar | The adviser or the organization, never a student's personal account or card | To know who that is, and the renewal date |
| The DNS records that point the name at GitHub | Whoever owns the domain | Nothing day to day; the adviser needs the login |

If the site uses the free address GitHub gives it
(`name.github.io/repository/`), there is no domain to renew and no DNS to keep.
That address belongs to whoever owns the repository, so moving the repository to
another owner **changes the address** and breaks every link already shared.
Decide who owns the repository before the first story is published.

**Fill this in and keep it with the adviser, not in this file:**

- Address readers use:
- Registrar, and the name on that account:
- Renewal date, and whether auto-renew is on:
- Who pays, and from what:
- Where DNS is managed (often the registrar):
- GitHub owner of the repository, and who has admin access:
- Is the domain verified in that owner's GitHub settings? (yes / no)

Never write a password in this guide or in the repository.

**When the address is a custom domain, three things must agree:**

1. The custom domain entered under the repository's **Settings → Pages**.
   Enter it there first, then set the DNS records the way GitHub's guide
   "Managing a custom domain for your GitHub Pages site" describes. Only someone
   with admin access to the repository can do this.
2. The DNS records at the registrar.
3. `siteUrl` in `site/config.js`. Story pages carry their own address for link
   previews, and they get it from this line. If it is wrong, previews in
   messages point at the wrong place. After changing it, publish again so the
   story pages are rebuilt.

Ask the owner to **verify the domain** in their GitHub account settings. If a
Pages site is ever switched off while the domain still points at GitHub,
someone else could put their own site on your address; verifying prevents that.
The verification record has to stay in DNS.

**At handover:**

- The domain and the repository stay where they are. People are added and
  removed; ownership does not move with each editor.
- The adviser checks the renewal date and that auto-renew is on.
- If the owner really must change (a club moving to a new adviser), transfer
  the domain inside the registrar and the repository inside GitHub, then check
  all three items above still agree, and open one old story link to confirm it
  still works.

**If the address stops working but GitHub shows green ticks:** it is almost
always the domain. Check, in this order: has the registration lapsed, do the
DNS records still exist, is the custom domain still entered under Settings →
Pages. None of these can be fixed from the dashboard.

**Last followed start to finish:** _not yet_

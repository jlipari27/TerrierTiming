# Terrier Timing

Trackside stopwatch for St. Francis Prep. Runs in a phone browser (add it to the home screen); no server needed.

## Files
`index.html`, `app.mjs`, `engine.mjs`, `style.css`, `logo.png`, `icon-180.png` are the app. For GitHub Pages, upload those to the top level of the repo.
`standalone.html` is the same app as a single file. Rebuild it after any change with `node build.mjs`.
Run the engine checks with `node --test tests/engine.test.mjs`.

## What it does
- Planned workouts from plain text: `3200 tempo`, `4min rest`, `400-600-400-200 2min rest`, `5x150 90s rest`, `2 sets of 4x400 1min rest, 6min between sets`.
- Mid-run splits: add `split 400` or `splits every 200` to a line, then tap the flag beside a runner (or Split all).
- The written workout runs across the top with the current line highlighted; the timer's Next row shows as many upcoming runs as fit.
- Reset: stop or restart a rest, or clear the current rep and start over.
- Per-runner changes: a different distance or planned skips, set ahead of time or mid-workout (runner menu > Change this runner's workout).
- Timing packs: group runners to start, split, or finish together. Drag the grip to reorder or move runners between packs.
- Finished runners can drop to the bottom of the list (toggle in the Runners options).
- Start remaining: once one runner is started, the Start all button becomes "Start N remaining".
- Each finished runner shows their own rest clock beside their name; a running runner with splits shows a small live clock since the last split.
- Open rest: add `open rest` to a line (`4x400 open rest`, `open rest between sets`, `, open break`) or tick "Open rest" for free timing. It counts up until you tap Next rep.
- Packs can sit above, below or between individual runners (pack menu: Move up, Move down, To top, To bottom).
- New practice (button at the top of the Timer screen): Quick start (blank), Simple workout, or load today's practice. The current session is saved first. The app also offers this when it opens to a session from an earlier day.
- Group colors for the sheet: blue (distance), red (mid distance), yellow (freshmen), purple (sprinters).
- Slide a runner to the right to delete. Tap the active group tab again for group options, including delete.
- Export: CSV matches the Results screen (runners down, reps across). Detailed CSV has one row per time, in seconds.

## Practice text and the Google Sheet
Practice format (same text whether pasted or read from a sheet tab named `Plan MM-DD`, column A):

    Distance | blue   (colors: blue, red, yellow, purple)
    4x400 45s rest, 6min break
    2000, 6min break
    2x300 2.5min rest
    Johnny | 75, 6:40, 47
    Arthur | 77, 7:00, 50 | 2000 to 1600
    Nick | 77, 7:05, 52 | skip 300

Pack lines (`Pack Front: Johnny, Lorenzo`) go under the group name and preload timing packs.
Goals are one per distinct distance in order of first appearance. Changes: `2000 to 1600`, `skip 300`, `skip rep 3`.
`TerrierTiming-AppsScript.gs` is pasted into the existing Apps Script project; the app connects with a setup code `TT1|<web app url>|<team code>` that coaches paste once per phone. Never commit the url or code.

## v6 additions
- **Feedback:** vibration (Android) / tap haptic (iPhone Safari 17.4+ and Home Screen apps), optional click sound, screen stays awake while timing. All three are switches under the runner-list settings button.
- **Timer:** a Stop button (finish everyone still running, stop rest, reset rep), a `3/7` count on Capture finish, and a timer that shrinks when you scroll so names stay visible (or always, by setting).
- **Assigning times:** pick from the list, give one time to several runners ("Several"), or "Tap in order" (with a Tie switch).
- **Runners:** Add runner button under the list (mid-rep, with the group clock if you like), swipe a runner left to choose a pack, and move a runner to another group from the runner menu.
- **Offline:** `sw.js` caches the app after the first load on the https site. With no signal the app opens and times as normal; results queue and send when signal returns. Upload `sw.js` with the other files. When a new version is published, an "Update ready. Tap to reload." bar appears.
- **Stop at the last capture** (setting, on by default): when every runner has a captured finish, the rep ends, rest starts, and Capture finish turns off. Assign the times afterwards; rest is not restarted.
- **Assign finish times (6.4):** every captured time stays editable. Tap a time to give it to more runners, tap a runner's name again to take the time back, tap the big time to adjust it. **End workout early** is at the bottom of the settings sheet.

## Version 7.0 (Meet mode, part 1)
- **Practice | Meet switch** at the top. Meet has **Individual** and **Results** tabs (Group and Relay come in parts 2 and 3).
- **Individual:** pick event, split spacing and athlete (type, or pick from the Roster tab), then Start / Lap / Stop. Reset saves a finished race; a partial race asks Keep or Discard. 400m totals appear when you split every 100 or 200. Estimates are Smart (trend-aware) or Simple (set in the meet sheet).
- **Results:** grouped by meet, searchable, expandable splits, Compare an athlete's races in one event, Copy, Send, Delete.
- **Google Sheet:** Roster tab (Name, Grade, Gender, Group) is read by the app; each meet gets its own tab; each race can be emailed. **Re-deploy the Apps Script** (new version) after pasting the updated script.
- **Rest countdown:** last 3 seconds of rest beep (and buzz on Android), long beep plus flash at zero. **Auto-open assign screen** is now on by default.
- Files: meet.mjs is new and must be uploaded with the others.

## Version 7.1 (Group, Relay, capture split)
- **Group tab:** pick event, split spacing and runners (roster checkboxes plus typed names). One clock, a lap circle per runner that also shows the live lap time. Order is Auto (leader first) or Manual with arrows.
- **Relay tab:** presets or custom legs, up to 5 relays on one clock, 1st-4th leg buttons, athlete and optional goal per leg, estimated finish, auto-advance on exchanges.
- **Practice:** Capture split plus an Assign splits screen (ties allowed).
- Final 400 block now shows on the last lap, including the mile. Races carry their start time.

## Version 8.1 (Meet mode: Group, Relay, capture split)
- Capture split + Assign splits on Group and Relay. Relay: compact team rows (tap to expand), lap distance editable, new relays default to the last one, split chips beside each athlete, extra scroll room.
- Clear all on every Meet tab, and "Clear all times" in Practice settings.

## Version 8.2
- Dark mode: the round button at the top right cycles Auto (follows the phone), Light and Dark. Regenerate the dark rules with `python3 tools/darkgen.py` after editing style.css, then `node build.mjs`.
- Practice: add runners from the roster with checkboxes. Rest cue counts down from 5 seconds. Capture split now assigns in order, grays out runners who got a split, and closes when done (Tie button for ties).
- Relay: splits shown two per row under each athlete with the leg time under the name, laps left per leg, selectable per-leg split list with leg estimates (Hide splits toggle), compact rows show the current runner and leg distance, goal times entered as minutes and seconds.
- Individual: last split in big whole seconds beside "left".

## Version 8.3
- Duplicate / split group (tap the active group tab). Roster checkboxes in the group editor too. Relay teams default to "A team", "B team". Captured relay splits can go to several teams. Compact relay tiles show the last lap next to the total. Individual rows show the big whole-second split.

## 8.4

- Practice: the timer block now stays full size until it reaches the top of the screen, then shrinks.
- Practice: each group's timer block has a color (Blue, Maroon, Gold, Purple, Green, Teal, Orange, Slate, Pink, Brown). It follows the group's sheet color by default (blue distance, red mid distance, yellow freshmen, purple sprinters). Tap the active group tab, then Timer color, to change it.
- Practice: the workout sequence highlights the rest you are on, and a "Next rep: changes" note lists who skips or runs a different distance when a rest starts. It stays until tapped; Settings has a toggle to make it fade instead.
- Meet: swipe a Group row right to remove a runner; smaller, dimmer decimals on every big clock; long roster names shrink to fit; small relay tiles show the current runner's leg estimate and the full-relay estimate.
- Meet events: 5000m (finish-line or start-line laps), 8000m, 10,000m, and Open Distance (Individual only, runs until Stop).

## 8.5

- Results: a relay now lists each runner with their leg time and a table of Mark, Split, Indiv. (time since they got the baton) and Relay (time on the relay clock). Copy gives the same layout as text.
- Results: a "Picture" button on each meet draws a shareable image of a relay event's teams (navy and red card layout) and shares or saves it.
- Sheet and email: relay races are written to the Sheet by runner, and the email uses the same card style with a PDF copy attached. Requires the updated Apps Script (see TerrierTiming-MeetAddon.txt).

## 8.5 (picture per race)

- Every race in Results has a Picture button: one card for that race (relay by runner, or an individual's marks). The meet header keeps "All <relay> teams" buttons that draw every team of a relay event in one picture.

## 8.6 (results tab like the workout sheet)
- The Apps Script now writes each group's results with two rows per athlete (tall times row, thin row for splits / tempo pace / per-distance averages), a gray header, a colored AVG column and a bold line between sets.
- Sheet times round down to the whole second (reps of 500m or less are plain seconds; longer reps are m:ss). The email keeps the hundredths.
- The finish email uses the same layout. The app payload now sends `cols[].set` and per-cell `sp` (split seconds) instead of putting splits in the cell note.

## 9.0
- Results screen: an "Avg mile" column (mile pace from the reps each runner actually ran, modified distances included) with a small line of averages for each repeated distance.
- Workout sheet builder: optional Plan MM-DD tab for the app, built from the pasted workout (group, workout lines, runners, goals, and `skip` / `2400 to 1600` changes).

## 9.1
- Goals can carry a note such as the 400 pace: `Eddie | 1:55 (76)`. It shows with the goal on the runner tile, the Results screen and the Sheet's Goal column. A `-` skips a goal slot (`Eddie | 2:30, -, 70`).

## 9.2 (attendance)
- Attendance button (people icon) on the Timer screen: mark each runner Here or Out (with an optional reason). Workout runners are listed first; "Everyone else" lists the rest of the Roster. Out runners are skipped like a planned skip and sit greyed out at the bottom of the list; marking them Here brings them back.
- Apps Script: new `Attendance` tab (names down, dates across, P/A/S marks, attended / absent / rate). Strava posts from the "Week of" tabs count as present (S). Menu: Terrier Timing > Update attendance from Strava. Re-deploy the script.
- The finish email and Results tab show absent runners (Abs).

## 9.3
- Attendance only (New practice menu): a blank practice that opens attendance for the whole Roster, for days with no workout. Attendance is dated for the day it is saved, and a new day starts with a blank form.

## 9.4
- Attendance screen: search box plus Group and Grade dropdowns. "Everyone here" / "Clear" buttons act only on the runners currently shown, so you can mark a whole grade or group at once.
- Apps Script unchanged.

## 9.5
- Sending results no longer times out as easily: the app waits up to 75s (was 30s) and the Apps Script formats the results tab in a few batched calls instead of hundreds.
- If a send does time out and retries, the finish email is not sent twice.
- Apps Script changed: paste the new TerrierTiming-AppsScript.txt.

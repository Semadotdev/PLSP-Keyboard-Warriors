# Keyboard Warriors — Game Mechanics

## 1. Overview

Keyboard Warriors is a typing speed and accuracy competition game.
Players race to type words correctly within a time limit across multiple rounds.
It supports both **Global Matches** (open to everyone, fixed word bank) and
**Special Events** (admin-created, custom word bank, registration required).

---

## 2. Match Format

| Item | Value |
|---|---|
| Rounds per match | **3** |
| Words per round | **15** (randomly selected from the word bank) |
| Time limit per round | **30 seconds** (timer starts on first keystroke) |

A match always consists of exactly 3 rounds. The timer and word set reset each round.

---

## 3. How to Play

1. **Start** — Click "START GLOBAL MATCH" or "ENTER ARENA" (for events).
2. **Type** — Characters you type appear on screen. Each character is checked immediately.
   - **Correct** → White text with glow.
   - **Incorrect** → Orange text.
3. **Submit a word** — Press **Space** to finish the current word and move to the next.
   - Any untyped letters in the word are marked as skipped and count as errors.
4. **Correct mistakes** — Press **Backspace** to erase the last character.
5. **Round ends** when either:
   - The 30-second timer reaches 0, **or**
   - All 15 words are completed.
6. **Between rounds** — A transition overlay shows your round stats. Click "NEXT ROUND" to continue.
7. **Match ends** after round 3. The results modal displays your final scores and the top 5 leaderboard.

---

## 4. Scoring (Per Round)

### WPM (Words Per Minute)

```
WPM = Math.round((correctChars / 5) / timeElapsedInMinutes)
```

- `correctChars` — number of correctly typed characters in the round.
- `5` — industry standard: 1 word = 5 characters.
- `timeElapsedInMinutes` — `(30 - timer) / 60` (ranges from 0.0 to 0.5).

Example: 150 correct characters in 30 seconds → (150 / 5) / 0.5 = **60 WPM**.

### Accuracy

```
Accuracy = Math.round((correctChars / totalChars) * 100)
```

- `totalChars` — all characters typed (including errors, backspaces, and skipped letters).
- Displayed as a whole percentage (e.g. `96` means 96%).
- If no characters were typed, accuracy is shown as 100%.

---

## 5. Match Results Format

The final score is the **average of all 3 rounds**:

```
Final WPM   = Math.round((round1.wpm + round2.wpm + round3.wpm) / 3)
Final Acc   = Math.round((round1.acc + round2.acc + round3.acc) / 3)
```

### Database Record (scores table)

| Column | Type | Description |
|---|---|---|
| `user_id` | UUID | Player's Supabase auth ID |
| `wpm` | integer | Final average WPM |
| `accuracy` | integer | Final average accuracy (%) |
| `rounds_finished` | text | Comma-separated list, e.g. `"Round 1, Round 2, Round 3"` (only rounds where all 15 words were completed) |
| `created_at` | timestamptz | Auto-generated timestamp |

### Event Scores (event_scores table)

Same as above plus:

| Column | Type | Description |
|---|---|---|
| `event_id` | UUID | The event this score belongs to |

---

## 6. Leaderboard & Rankings

- **Sorting** — Players are ranked by WPM descending.
- **Results modal** — Shows **Top 5** with gold/silver/bronze medals for positions 1–3.
- **Global Leaderboard** — Paginated (10 per page), accessible from the Dashboard.
- **Admin** — Can view full leaderboard with global averages and peak records.
- **Banned users** are excluded from leaderboards.

---

## 7. Special Events

Events follow a lifecycle:

```
Upcoming → Registration Open → Waiting → LIVE NOW → Ended
```

| Phase | Condition | Player Action |
|---|---|---|
| Registration Open | Current time is between `reg_start` and `reg_end` | "Register Now" button |
| LIVE NOW | Current time is between `event_start` and `event_end` | "ENTER ARENA" button (registered players only) |
| Ended | Current time past `event_end` | "Standings" button (view-only) |

- **Word bank** — Admin uploads a `.txt` file. Words are lowercased, stripped of non-alpha characters, and deduplicated. Must contain at least 15 unique words.
- **Event scores** — Stored in a separate `event_scores` table, linked by `event_id`.
- **Registration** — Players click "Register Now" to insert a row in `event_registrations`.

---

## 8. Rules Summary

- A match always consists of exactly **3 rounds**.
- Each round has a **30-second** time limit starting from the first keystroke.
- Each round presents **15 random words** from the word bank.
- Pressing **Space** submits the current word (remaining letters are counted as errors).
- **Backspace** is allowed to correct mistakes.
- **Partial rounds** (timed out before completing all words) are included in the average.
- **Mobile support** — Tap the text area to bring up the keyboard; typing works the same way.
- **Login required** — Only authenticated users can play.
- **Admins** are identified by having "admin" in their email or first name (case-insensitive).

# Decisions

Why the project is the way it is, newest first. One entry per update, ten lines at most. The rules for writing one are in `CLAUDE.md`. Earlier versions are in `docs/history.md`.

```md
## YYYY-MM-DD: What changed, in a few words

- **Asked for:** what the request was, and the problem behind it.
- **Decided:** what we did, and why this way.
- **Turned down:** what else was considered, and why not.
- **Still open:** what nobody knows yet, or what comes next.
```

Leave out a line that has nothing to say.

---

## 2027-01-02: The new game is the only game

- **Asked for:** keep the new version, delete everything old, and keep what's useful as reference.
- **Decided:** the game moved from `launch/` to the main address, with a redirect left behind. Saved runs carry over.
- **Decided:** only the pictures the game shows were kept, renamed after what they now are. `docs/` was rewritten for this game, with `history.md` for the rest.
- **Turned down:** keeping old code around just in case. It's all in git, and left in the tree it misleads the next change.

## 2027-01-02: Keep a log of decisions in the repo

- **Asked for:** the context behind each update, kept in the repo itself. Until now most of it was only in chats.
- **Decided:** one file, with a rule in `CLAUDE.md` that every update adds to it. Entries are short, and the log is searched instead of read in full, so that it doesn't fill up every session with old context.

## 2027-01-02: A new, simpler game in `launch/` (pull request 22)

- **Asked for:** the simplicity and the depth of Balatro, with this game's humor. A rebuild of the old game with Balatro's ideas on top was too busy and confusing.
- **Decided:** a new game on its own page instead of another rebuild. People are the cards, executives are the jokers, and some executives are special, like Balatro's foil cards. English only, with the language support kept.
- **Decided:** the jokes sit in the details you tap for, so that nothing has to be read twice.
- **Turned down:** meetings as the core loop: boring, and too far from Revenue and Hype. Most old systems (Demand, morale, Curveballs, Staff Drama): they didn't add enough to be worth the complexity.
- **Still open:** whether only being able to fire people, with no discard, is fun. It's in to be tried.
- **Still open:** the rules for the other four CEOs. Ideas: Pivot King reorganizes instead of firing, Legacy Emperor has relatives who can't be fired and always take the credit, Technoking fires everybody in front of you at once but people can work twice, Contrarian Patriarch scores low levels highest.
- **Still open:** whether it replaces the main game. If so, the old code and docs get cleaned up.

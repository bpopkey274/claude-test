# Languages

The game is written in English, and the English text is the key. A language is one file in `js/lang/` that maps English to a translation. Only the screens translate. The rules, saves, seeds and the log stay in English, so you can switch language in the middle of a run and the same seed is the same game everywhere.

The page starts in the language the player picked. If they never picked one, it uses the browser's language if we have it, or else English. You change it on the start screen or at the bottom of Stats. `?lang=ko` opens any page in a language for that visit, test links included. The gallery is a work tool and stays in English.

## When you write or change English text

- **In a screen** (`main.js`, `screens.js`, `results.js`, `ui.js`): wrap it, `` t`Fire ${name}` ``. The key becomes `Fire {0}`. Keep a whole sentence in one `t`, because other languages have another word order. Translate names before they go in: `t(e.name)`.
- **In the rules**: just write it. The screen that shows it calls `t(text)`, which finds the sentence it was made from and translates what was filled in too.
- **Effects are translated sentence by sentence**: "+5 rep. −4 morale." needs only "+{0} rep." and "−{0} morale." So reuse the sentences that are there ("It earns {0}% more, all run."), and end each effect with a full stop. "Fine for 2 quarters, then −{0} rep" is a new sentence in every language.
- **The same word with two meanings**: `tIn('money', 'OUT')`, with the key `money|OUT`.
- Then add it to every file in `js/lang/`. `node tests/evals.js --quick` lists what's missing and what's no longer used. `node tests/screenshots.js` finds English left on a Korean screen.

## Adding a language

1. Copy `js/lang/ko.js`, translate the right-hand side and change `name` to what its speakers call it. `finish` is for grammar that depends on the word before it, like Korean particles. Leave it out if you don't need it.
2. Add it to `LANGUAGES` in `js/i18n.js`. The picker, the browser check and the evals pick it up from there.
3. If Anton and Barlow don't have its letters, add a font to `art/paper/theme.css` with a `unicode-range`, so that nobody else downloads it.
4. Add its screens to `tests/screenshots.js` and look at them on a phone.

## Korean

A Korean company notice: -습니다, dry, and very polite to a CEO who hasn't earned it. The CEO is 귀하. Choices end in -다, effects are clipped ("매출 +8%"). When the CEO speaks, it's casual and smug. If a pun doesn't survive, write a new joke for the same picture.

| English | Korean | | English | Korean |
|---|---|---|---|---|
| Run | 런 | | Product | 제품 |
| Quarter | 분기 | | Launch / Boom / Steady / Fading | 출시 / 전성기 / 안정기 / 쇠퇴기 |
| Plan / Run / After | 계획 / 실행 / 결산 | | Relaunch | 재출시 |
| Target | 목표 | | Graveyard | 묘지 |
| Revenue × Hype | 매출 × 거품 | | Your people | 핵심 인력 |
| Strike | 경고 | | Headcount | 인원, 일반 인원 |
| Board Meeting | 이사회 | | Tech / Sales / Ops | 기술 / 영업 / 운영 |
| Director | 이사 | | Level | 레벨 |
| Patience | 인내심 | | Vice President | 부사장 |
| Action | 결단 | | Morale / rep | 사기 / 평판 |
| CEO Power | CEO 권한 | | Skeleton risk | 해골 위험 |
| Perk / Expense | 특전 / 경비 | | Buzz | 화제성 |
| Playstyle | 경영 스타일 | | Brand Loyalty | 브랜드 충성도 |
| Curveball | 돌발 상황 | | Regulatory Heat | 규제 압박 |
| Staff Drama | 직원 사연 | | Influence | 영향력 |
| Quirk | 특이사항 | | Burned out | 번아웃 |
| Agenda | 안건 | | Combo | 콤보 |
| Matching set | 같은 제품군 | | Multiplier | 배수 |
| Collection | 컬렉션 | | Unlocked | 해금 |
| Hand / Hold / Swap | 손에 든 결단 / 보류 / 교환 | | Release | 출시권 |
| Play | 작전 | | Board Rule | 이사회 규칙 |
| Shop / Budget | 상점 / 예산 | | Payroll limit | 급여 한도 |
| Common / Rare / Epic | 일반 / 희귀 / 에픽 | | Duo Perk | 듀오 특전 |
| Demand / needs | 수요 / 요구 | | Skill / Specialty | 역량 / 전문 분야 |

Money stays "$1.5M", company names stay in English, and people's names are spelled in Hangul. Words inside the pictures ("ROOM 2") are part of the drawing and stay in English.

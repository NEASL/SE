# The design: calm and clear

This page says why things look the way they do. The values are in `design/tokens.yml`, and the area colours are in `content/areas.yml`. No colour, size or space is written anywhere else.

## The feeling

Calm, modern and quiet. A deep, warm dark is the default, and warm paper is the light theme. Soft ink, one accent, one font, lots of space, thin lines, almost no boxes.
It is made for a phone in one hand, then for a tablet, then for a computer.

## The principles

1. One view at a time, like an app.
2. Size, colour and space show what matters. Bold is for titles and a rare key word.
3. Space first, then a thin line, then a box. A box is rare, and never inside another box. Drawings are the exception.
4. One accent, used little: links, the active tab, and the one main button.
5. Never colour alone. A word, a line or a shape always says the same.
6. No shadows, no gradients, no capitals, no smooth scroll.
7. Nothing on a page that does not help the reader. No welcome text, no news, no numbers for their own sake.

## Area colours

Each area has one colour, so the reader builds a map in the head: pink is the browser, blue is where apps run.

- **They appear** in the marks, in small icons, and in the line next to the area name. They also colour the shape on the map and the drawings of a lesson.
- **They never appear** as a big fill, as a button, or alone without the name or the icon of the area.

## The parts of a lesson

Every part begins in the same way: a thin line, an icon and the title. So the eye finds the next part at once, also in a long lesson.

1. A line over the whole width has one meaning: a new part begins here. Inside a part, space splits the things. Only the rows of a list, a table or a closed block have their own lines.
2. The icons are next to the titles in `site/names.ts`, and their shapes are in `site/icons/icons.ts`. They have the colour of the area. "On this page" shows the same icons, smaller.
3. An icon shows one thing that everybody knows, like a cup for the example from the coffee shop. The title says the rest.
4. Only "In short" looks different, because it is the first thing to read. Its line is on the left, and it has the accent colour.

## Marks

| Mark | Meaning |
|---|---|
| Filled dot | Now |
| Open ring | Later |
| Dashed ring | Not written yet |
| Half-filled dot | Read |
| Check mark | Known |

The shape says Now or Later, and the colour says the area. The word is always next to the mark. On the map, the legend explains it.

## Drawings

All drawings use the parts in `site/viz/kit.ts`, so they look like one family.

| Shape | Meaning |
|---|---|
| Box with round corners | A thing: a program, a machine, a file |
| Box inside a box | Something runs inside something else |
| Solid arrow | Data or a request moves this way |
| Dashed line | Optional, empty, or "instead of" |
| Area colour | The topic of this lesson. Everything else is grey |
| Accent colour | The one thing to look at right now |

"See it" is always one of six kinds:

| Kind | Good for | Example |
|---|---|---|
| Steps | Things that happen in order | What happens after you press Enter, in `tools/terminal` |
| Switch | With and without, this or that | Who knows a new line in your settings, in `tools/zshrc` |
| Layers | Things inside things | Open an image, layer by layer |
| Slider | Cause and effect | More guests, more copies of the order service |
| Build it | Parts that fit together | From your code to a running container, in `containers/docker` |
| Break it | What goes wrong, and how it heals | Stop one copy, and see a new one start |

1. One idea per drawing. It already says something before the first tap.
2. "Start again" is always there. Every button always answers, also in a strange order.
3. One or two sentences under the drawing say the same in words.
4. Text in a drawing has at least 13 px. No line covers it, and nothing is cut off at 320 px.
5. Does the device ask for less motion? Then the drawing changes without movement.

### Steps: a sequence that the reader can play

Does the idea live in an order, like "first this, then that"? Then it is a sequence. Does it live in a choice or a change? Then it is one of the other five kinds.

The page adds the buttons Back, Play, Next and Start again. So the reader watches it once, goes back to the hard step, and can soon play it in the head.

1. It has 3 to 7 steps. One thing happens in each step, and the name of the step says it: "The shell looks for the program".
2. The scene stays. Every thing keeps its place from the first step to the last, and an empty place is a dashed box.
3. Only what happens now has the accent colour. What moves has a `key`, so it travels from its old place to the new one.
4. The drawing shows what happens. The words say why, in one or two sentences.
5. It uses the names from "Keep this picture in your head", and the last step shows the result.

Write it with `sequence`, and the other kinds with `seeIt`. Both are in `site/viz/kit.ts`, and the `viz.ts` of the lesson `tools/terminal` is a complete sequence. The build stops when a step shows nothing new.

## The map

1. **Far away:** only the areas. **Nearer:** every topic with its name. **Close:** also the meaning, and words on the lines.
2. An arrow means "learn this first". A thin line means "these work together".
3. Names keep their size and never cover each other. When there is no room, the less important name hides.
4. A tap on a topic lights up its own lines, and the rest goes quiet.
5. The list shows the same in words, for a screen reader and without JavaScript.

## Screens and fingers

- It works from 320 px on, and nothing scrolls sideways. There is one change of layout, at 720 px.
- Everything that you can tap is at least 44 by 44 px.
- Everything works with the keyboard. `/` opens the search, `Esc` closes, and the arrow keys move the map.
- Text has a contrast of at least 4.5 to 1, and marks and outlines at least 3 to 1.
- The tests look at 320, 390, 600, 820, 1180 and 1440 px, and at a phone on its side, in both themes.

## When you change something

A new colour, font or layout needs a yes from the owner. Repairs inside these rules are welcome.
Look at your work before you push: `npm run look -- <address> "<part>"` shows it on three screens, dark and light.

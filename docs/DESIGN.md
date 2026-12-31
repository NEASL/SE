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

A drawing is good when the reader understands more after one minute of playing than after one page of text. How you get there is your choice.

### Show the real thing

1. **Not a box with a sentence about it.** A box that says "the button is still blue" teaches less than a blue button. Show the real line, the real request, the real small page, the real number.
2. **Let it calculate.** A small model of the thing is better than five answers that you wrote. Then the reader can ask an own question: another line, another version, another width. Compare your model with the real program, line by line.
3. **Show the whole way at once** when it fits. The reader changes one thing at the top, and sees at the bottom what it does.
4. **Leave out what does not help.** One idea per drawing, also when it calculates a lot.

### What you can use

The kit in `site/viz/kit.ts` has the parts that many drawings need, so they look like one family. It is a start and not a limit.

- **Parts:** boxes, arrows, layers, real text line by line, small tables, bars, and the window of a browser.
- **Controls:** a button, a switch, a choice, a slider, a field to type in, and boxes in the drawing that you can tap on. With `enter`, the Enter key runs the typed line.
- **Something else?** Write it in the `viz.ts` of the lesson as HTML or SVG, with its look in a file `viz.css` next to it. When a second lesson needs it, it moves into the kit.
- **More than one:** `::drawing name` in the text can also show a drawing to play with. One in "See it" and one more in the text is often enough.

These ways to play worked well. Another way is fine, and its name is one or two words at the top of the box:

| Name | Good for | Example |
|---|---|---|
| Type it | A rule that turns one text into another | What the shell makes of your line, in `tools/terminal` |
| Find it | A way to search or to decide | The first wrong step in a chain, with few looks, in `mindset/find-the-cause` |
| Switch | With and without, this or that | The same line in a new window and in a script, in `tools/zshrc` |
| Slider | Cause and effect, more and less | From two places to search to a million, in `mindset/find-the-cause` |
| Build it | Parts that fit together | From your code to a running container, in `containers/docker` |
| Break it | What goes wrong, and how it heals | Stop one kernel and count what is gone, in `foundations/vm-or-container` |
| Steps | Things that happen in order | What `docker run` does, forward and back, in `containers/docker` |

### What always holds

1. It already says something before the first tap, also without JavaScript and on paper.
2. "Start again" is there. Every control answers, in every order. The build tries them all.
3. One to three short sentences under the drawing say what happened, and why.
4. Everything works with a finger and with the keyboard, on a screen of 320 px. Text has at least 13 px, and nothing is cut off.
5. Colours, sizes and fonts come from `design/tokens.yml`. Nothing comes from another server.
6. Does the device ask for less motion? Then the drawing changes without movement.

| Shape | Meaning |
|---|---|
| Box with round corners | A thing: a program, a computer, a file |
| Box inside a box | Something runs inside something else |
| Solid arrow | Data or a request moves this way |
| Dashed line | Optional, empty, or "instead of" |
| Area colour | The topic of this lesson. Everything else is grey |
| Accent colour | The one thing to look at right now, or something to tap on |
| Warning colour | An error, always together with its words |

### Steps: a sequence that the reader can play

Does the idea live in an order, like "first this, then that"? Then it can be a sequence. The page adds the buttons Back, Play, Next and Start again. So the reader watches it once, goes back to the hard step, and can soon play it in the head.

1. It has 3 to 7 steps. One thing happens in each step, and the name of the step says it: "The service writes the order down".
2. The scene stays. Every thing keeps its place from the first step to the last, and an empty place is a dashed box.
3. Only what happens now has the accent colour. What moves has a `key`, so it travels from its old place to the new one.
4. The drawing shows what happens. The words say why, in one or two sentences.

Can the reader change something in this order, like losing one message? Then a drawing that calculates teaches more than a sequence.

### The whole app

"How it connects" shows the same picture in every lesson: `site/viz/whole-app.ts`. An order goes down on the left, and a change goes down on the right. Both end on the server. Only the place of the lesson has a colour.

1. The picture itself never changes from lesson to lesson. So after a few lessons, the reader has the whole app in the head. A new part in it needs a yes from the owner.
2. The names are in `STOPS` in `site/names.ts`. The place of a lesson is `stands` in `content/topics.yml`.
3. Does your own drawing show several parts of the app? Then use the same names and the same directions. `drawApp` makes the same picture out of your own boxes, for example to tap on.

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

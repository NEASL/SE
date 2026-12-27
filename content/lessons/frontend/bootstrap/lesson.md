## In short

Bootstrap is a [CSS framework](term:css-framework): one big CSS file with finished rules, made by other people. You write its class names into your HTML, and the look is there: `class="btn btn-primary"` makes a finished blue button. It is for CSS what seaborn is for matplotlib: good defaults and short names, on the same base. One thing is different: all its rules stay in your page, next to your own, so you must know which rule wins.

## The problem

The order service knows every order, but the kitchen does not see them yet. It needs a page of its own: a list of orders, each with a big button for "ready". The same page must work on a tablet in the kitchen, on the phone of a colleague, and on a big screen.

You know [HTML and CSS](topic:html-and-css) now, so you write it by hand. It works, and the CSS file has 72 lines. 26 of them are only for the button, because one button has five looks:

::drawing five-looks

And this is one list, with one kind of button.

### What people did before

- **Write everything by hand, for each project.** Every team solved the same five looks again. After a year, each page had another grey, and some buttons had no look for the keyboard.
- **Copy from another website.** It looks good at once. But nobody knows which lines belong together, so nobody dares to change one.

### Why this was the solution

Bootstrap began in 2010 at Twitter, as one common look for the tools inside the company. Since 2011, everybody can use it for free. The rules for buttons, tables, forms and layouts are written once, and each one has a name. So you only choose names, and a new colleague often knows them already.

This has a price. Your page looks like many others. When you want something else, your rules meet the rules of other people.

Keep this picture in your head:

- **Bootstrap:** a file with 2,543 finished rules. You load it, and you never change it.
- **The class names:** they are like the functions of a package. The file has the code, and your HTML has only the name.
- **Your own file:** a few lines that make the look yours. The page loads it after Bootstrap.

## See it

Each order on this page has the class `col-md-4`. The bars are the rules that find it, and each one begins at some width. Guess first: where do the orders jump next to each other, and why not on a phone? Move the screen, and then type other names.

## How it works

Follow one button from your HTML to the screen:

::drawing one-button

1. **npm puts the file on your disk.** Bootstrap is a [package](term:package), so `npm install bootstrap` brings it into `node_modules`.
2. **The page loads two CSS files.** First comes Bootstrap, and then your own `kitchen.css`.
3. **Most rules find nothing.** They wait for a name in your HTML. The file knows about 2,000 names, and our screen uses 11 of them.
4. **The browser decides, as always.** Bootstrap has no special rights. Its rules and yours meet in the same [cascade](term:cascade).

A few rules do not wait for a name. They find every `body`, `h1` or `button`. So a page changes a little as soon as it loads the file.

### Three kinds of names

| Kind | Examples | What you get |
|---|---|---|
| A thing | `btn`, `card` | A whole part, with all its looks |
| A place | `row`, `col-md-4` | Where things stand on each screen |
| One detail | `mt-3`, `w-100` | One line of CSS: a space on top, or the full width |

A name of the last kind is called a [utility class](term:utility-class). Its rule has `!important`, so it wins against almost every other rule. This is on purpose: with `mt-3` in one line of HTML, you mean exactly this element.

### The small screen is the start

In "See it", `col-md-4` did nothing on a phone. These two rules say why. We left out some lines:

```css bootstrap.css
.row > * {
  width: 100%;
}
@media (min-width: 768px) {
  .col-md-4 {
    width: 33.33333333%;
  }
}
```

The first rule finds everything directly inside a row, so each order begins with the whole width. A row has 12 columns, and the second rule gives an order 4 of them. But it counts only when the window is at least 768 pixels wide. Such a width is called a [breakpoint](term:breakpoint), and the name of this one is `md`.

Both selectors have one class. So the numbers are the same, and the later rule wins. For this reason, the file has `.col-lg-4` after `.col-md-6`. In Python, `col-md-6 col-lg-4` would look like this:

```python The same idea in Python
columns = 12
if window >= 768: columns = 6
if window >= 992: columns = 4
```

The lines are in the file of Bootstrap, and your names only switch them on. So the order in your HTML does not matter. And there is no name that means "only on a tablet", because a line counts until a later one wins.

The phone is the start, because one order below the other is what a browser does anyway. Each bigger screen adds one name.

::: guess The orders have `col-md-6 col-lg-4`, but the line with `viewport` is missing in the page. How many stand in one row on a phone?
Two, and all of it is tiny.

You know this from [HTML and CSS](topic:html-and-css): without the line, a phone pretends to be about 980 pixels wide. That is more than 768 and less than 992, so `md` counts, and `lg` does not.

A breakpoint asks the browser for its width, and not the phone for its size.
:::

::: simplified
Here, the page loads the file straight from `node_modules`. For a real website, nobody puts this folder online. A tool copies only the files that the page needs.
:::

::: closed Is that not too much CSS for one page?
The file has 232 KB, and our screen uses about 4 percent of it. Chrome shows you this number under "Coverage". But most servers compress it on the way, so about 31 KB travel. That is like one small photo, and the browser keeps a copy for the next visit.

For a screen in the kitchen, this does not matter. For guests with bad Wi-Fi, it can.
:::

::: closed Can I use Bootstrap without npm?
Yes. The docs of Bootstrap show one line that loads the file from a public server, a CDN. That is good for a quick test.

The line has a part with the name `integrity`. This is a fingerprint of the file. When somebody changes the file on that server, the browser refuses it.

The price is that another company sees a request from each of your guests. And when its server has a problem, your page has no look. So for a real page, most teams keep the file with their own project.
:::

::: closed What does the JavaScript of Bootstrap do?
Some parts must open, close or move, like a menu or a dialog. For these, Bootstrap has a second file, `bootstrap.bundle.min.js`. You load it at the end of the `body`, and you write no code. Words like `data-bs-toggle="dropdown"` in your HTML say what a click does.

Did you copy a menu from the docs, and a click does nothing? Then this file is missing. It also holds Popper, the second package that npm brought along. Popper calculates where a menu opens.

Our kitchen screen has no such part, so it does not need this file.
:::

### One level deeper

What is inside `btn-primary`? You may expect a blue background. The file says this, again without some lines:

```css bootstrap.css
.btn {
  background-color: var(--bs-btn-bg);
}
.btn:hover {
  background-color: var(--bs-btn-hover-bg);
}
.btn-primary {
  --bs-btn-bg: #0d6efd;
  --bs-btn-hover-bg: #0b5ed7;
}
```

`--bs-btn-bg` is a [CSS variable](term:css-variable), a name with a value, and `var()` reads it. Here, the value is a blue, written as a number. So `btn` is like a function, and `btn-primary` only fills in the arguments: `btn(bg="#0d6efd", hover_bg="#0b5ed7")`. One thing is different: a later rule can still give an argument another value.

Count it in the real file, in the folder of the example below. How many lines set the colour for the mouse, and how many read it?

```bash
css=node_modules/bootstrap/dist/css/bootstrap.css
grep -c -- '--bs-btn-hover-bg:' $css
grep -c 'var(--bs-btn-hover-bg)' $css
```

```text Output
16
2
```

16 kinds of buttons set the value, like `btn-primary` and `btn-danger`. Only two rules read it. So for a brown button, you do not write a rule against Bootstrap. You give its rules other values. Which ones do you need?

::drawing paint

::: guess Your file has only `header { --bs-btn-bg: saddlebrown; }`. Which colour does a `btn btn-primary` in this header have?
Blue, and there is no error.

A variable comes down from the parent, like `color`. But the browser asks the parent only when no rule sets it on the element itself. Here, `.btn-primary` does that, and it says blue.

So your line must stand in a rule that finds the button too, like `header .btn-primary`.
:::

## Example

The kitchen gets its screen. First get Bootstrap:

```bash
npm install bootstrap
```

This is the page, with one order. The others look the same:

```html index.html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width">
  <title>Kitchen</title>
  <link rel="stylesheet"
    href="node_modules/bootstrap/dist/css/bootstrap.min.css">
  <link rel="stylesheet" href="kitchen.css">
</head>
<body class="container-fluid py-3">
  <h1>Kitchen</h1>
  <ul class="row g-3 list-unstyled">
    <li class="col-md-6 col-lg-4">
      <div class="card card-body">
        <h2>Latte</h2>
        <button class="btn btn-primary">
          Order 1 is ready
        </button>
      </div>
    </li>
  </ul>
</body>
</html>
```

The list is still a list, and the button is still a `<button>`. Only the names are new. `container-fluid` keeps a small space at both sides of the page. `py-3` and `g-3` make space too, and `list-unstyled` takes the dots away.

Your own file has one rule, and it only sets values. The border has its own names:

```css kitchen.css
.btn-primary {
  --bs-btn-bg: saddlebrown;
  --bs-btn-border-color: saddlebrown;
  --bs-btn-hover-bg: #6f3610;
  --bs-btn-hover-border-color: #6f3610;
  --bs-btn-active-bg: #5a2c0d;
  --bs-btn-active-border-color: #5a2c0d;
  --bs-btn-disabled-bg: saddlebrown;
  --bs-btn-disabled-border-color: saddlebrown;
}
```

`#6f3610` is a darker brown. The ring for the keyboard stays light blue. Its colour has one more name, `--bs-btn-focus-shadow-rgb`.

So 72 lines became 10, and 11 names:

::drawing kitchen-screen

::: closed Try it in 15 minutes
You need Node.js, a browser and an editor.

**1. Start the project.**

```bash
mkdir kitchen-screen
cd kitchen-screen
npm init -y
npm install bootstrap
```

**2. Make the page.** Save both files from above in this folder. Copy the part from `<li` to `</li>` two times, for a tea and an espresso. Then open `index.html` with a double click.

**3. Change the width.** Make the window narrow, and then wide again. The orders jump two times, at 768 and at 992 pixels.

**4. Paint it in the wrong way.** Delete everything in `kitchen.css`, and write only this:

```css kitchen.css
.btn-primary {
  background: saddlebrown;
}
```

Load the page. The button is brown, but look at its border. Then put the mouse on it. Do you know which rule makes it blue? Now put the eight values back.

**5. Take one name away.** Delete `btn` in one button, so that only `btn-primary` is left. Guess first what you will see. It is small and grey, like a button without any CSS. The values are there, but nobody reads them. Then put `btn` back.

**6. Lose against a small class.** Write `mt-5` behind `btn-primary` in one button. It gets a big space on top. Then add this at the end of `kitchen.css`, and load the page:

```css kitchen.css
.btn {
  margin-top: 0;
}
```

Nothing happens. Click on the button with the right mouse button, and choose "Inspect". Under "Styles", you find the reason: `!important`. The repair is to take `mt-5` out of the HTML again, and not a second `!important`.

**7. Clean up.** This deletes the project:

```bash
cd ..
rm -r kitchen-screen
```
:::

## Common mistakes

### Three thin columns on the phone

You see: On a tablet it looks good. On a phone, three narrow orders stand next to each other, and the words break.
Why: You wrote `col-4`. Without letters in the middle, it counts on every screen, so each order is only 111 pixels wide.
Fix: Write `col-md-4`. Then the phone shows one order in each row.

### My values are in the file, and the buttons stay blue

You see: Under "Styles", your lines are there, but they are crossed out.
Why: The page loads `kitchen.css` before Bootstrap. Both rules are called `.btn-primary`, so the later one wins.
Fix: Put the line with your own file after the line with Bootstrap.

### A class from the internet does nothing

You see: You copied `ml-3` for a space on the left. There is no space, and no error.
Why: This name is from version 4. In version 5, it is `ms-3`. The browser says nothing about a class that it does not know.
Fix: Look at the version on the page where you copy from. The address of the docs has it, like `/docs/5.3/`.

## Think like a senior

### A name that nobody reads

The file has a value with a perfect name: `--bs-primary: #0d6efd`. So many people begin like this, also after years of experience:

```css kitchen.css
:root {
  --bs-primary: saddlebrown;
}
```

Under "Styles", you see the new value. And every button stays blue. So ask the file who reads this name:

```bash
css=node_modules/bootstrap/dist/css/bootstrap.css
grep -c 'var(--bs-primary)' $css
```

```text Output
0
```

Nobody. The team of Bootstrap does not write this file by hand. They write Sass, a language that a program turns into CSS. There, the blue has one place. The program copies it into every rule that needs it, so `#0d6efd` stands in 29 lines of the finished file. `--bs-primary` is only one of them, for your own rules.

In SQL, `--bs-btn-bg` would be a view, because the browser asks for the value each time. The other blues are a table that a query made last year. Change the query now, and the table stays the same.

This is not only about Bootstrap. A setting does something only when somebody reads it, and nothing warns you when nobody does. So before you set a value, look for its reader.

::: closed How do bigger teams change the blue everywhere?
They change it in the Sass files, and make their own Bootstrap:

```scss own.scss
$primary: saddlebrown;
@import "bootstrap/scss/bootstrap";
```

The program also calculates the darker browns for the mouse and for a pressed button. And you can take only the parts that you need. For our screen, the file then has 111 KB in place of 232 KB.

The breakpoints have their place there too. `--bs-breakpoint-md: 768px` stands in the finished file, but changing it moves nothing, because a `@media` line cannot read a variable.

The price is one more step before each change is on the page. And we needed version 1 of Sass for this. Sass 2.3 stops with an error in the files of Bootstrap 5.3.9.
:::

::: closed Is the look back in my HTML now?
Half of it. In the lesson about [HTML and CSS](topic:html-and-css), the HTML said what a thing is, and the look had one place. What `btn-primary` means still has one place. But which button gets which names stands in every line of every page. So it depends on what you change:

| What changes | Where you work |
|---|---|
| The brown gets darker | In one file |
| A tablet shows three orders, and not two | In every line with `col-md-6` |
| Bootstrap gives a class another name | On every page |

The last line is not a theory. The first test versions of Bootstrap 6 came out in October and November 2026. There, `btn-primary` is `btn-solid theme-primary`, and `col-md-6` is `md:col-6`.

So ask one question early: how many places know these names? For one kitchen screen, the answer does not matter. For a hundred pages, you want one piece of code that makes the button, and every page uses this piece. Then a new name is one change again. [State management](topic:state-management) works with such pieces.
:::

### The six questions

1. No money, and 31 KB for each guest. The bigger price comes later: with each new main version, somebody goes through all pages.
2. When a page is the face of the shop, and must look like no other. Or when you need only a few buttons, and your own CSS is shorter.
3. Your own rules on top of it. After an update, a rule below them is different, and a page looks wrong without an error. So look at each kind of page after every update.
4. A bad update is quick to undo, because the lock file has the old version. Leaving Bootstrap is slow, because its names are in every line of your HTML.
5. It is code from other people, like every [package](topic:npm). Load it from your own project. When you load it from another server, use the line with `integrity`.
6. Your colleagues, because they must know the names too. And your guests: the docs say that some of its colours are too pale for a light background.

## You and the agent

### What the agent can do

It knows Bootstrap very well, but it mixes the versions, and a wrong name gives no error. So name the version:

```prompt A task for the agent
Build the kitchen screen of our coffee shop with Bootstrap 5.3, from npm.
- Each order is a card, with the drink and one button "Order 1 is ready".
- One order in a row on a phone, two from 768 pixels on, and three from 992 on.
- Lists stay lists, and buttons stay buttons.
- Use the classes of Bootstrap first. Our own file kitchen.css only sets values like --bs-btn-bg, and has no !important.
- The buttons are brown in all their looks, also under the mouse, pressed and switched off.
Then list every class that you used, with a few words about what it does. Show me a picture at 390, 820 and 1200 pixels.
```

### What you decide

- If this page needs a face of its own. If not, a ready-made look saves days.
- What the most important thing on the page is. Only that gets `btn-primary`. When every button is important, none is.
- Where your own values live. One small file is good, and a value in many lines of HTML is not.
- When you go to the next main version. That is a project, and not an update. In the second test version of Bootstrap 6, three of our 11 names are gone.

### What you check before you accept it

1. **The names are real.** This prints every class in the page that Bootstrap does not know:

```bash
for name in $(grep -o 'class="[^"]*"' index.html \
  | cut -d '"' -f 2 | sort -u); do
  grep -q "\.${name}[ ,:{]" \
    node_modules/bootstrap/dist/css/bootstrap.css \
    || echo "not in Bootstrap: $name"
done
```

2. **All five looks.** Put the mouse on a button, press it, reach it with `Tab`, and write `disabled` after its class. Nothing turns blue, except the ring for the keyboard.
3. **Both sides of each breakpoint.** Make the window narrow and wide. No word is cut off.
4. **Your own file stays small.** Is it longer than one screen? Then ask why you fight against Bootstrap.

## How it connects

### Learn first

- [HTML and CSS](topic:html-and-css): Bootstrap is made of the same rules, and the same cascade decides who wins.
- [npm](topic:npm): It brings Bootstrap into your project, and the lock file keeps the version.

### Works together with

- [Storybook](topic:storybook): It shows each part of a page alone. There you see all looks of your Bootstrap button at once.

## Take it with you

- Bootstrap is a big CSS file that others wrote. You choose a look with class names in your HTML.
- The small screen is the start. A name with `md` counts from 768 pixels on, and the later rule in the file wins.
- Give its rules other values, and do not write rules against them. But first look who reads the name.

### Sources

- [Grid system](https://getbootstrap.com/docs/5.3/layout/grid/), Bootstrap docs
- [Buttons](https://getbootstrap.com/docs/5.3/components/buttons/), Bootstrap docs
- [CSS variables](https://getbootstrap.com/docs/5.3/customize/css-variables/), Bootstrap docs
- [Sass](https://getbootstrap.com/docs/5.3/customize/sass/), Bootstrap docs
- [Migrating to v6](https://getbootstrap.com/docs/6.0/guides/migration/), Bootstrap docs

We tried everything here with Bootstrap 5.3.9 in Chromium 159 on Linux. What we say about version 6 comes from its second alpha, so it can still change.

## Two questions

### Understand

Each order has `class="col-md-6 col-lg-4"`. A colleague wants only one order in a row on the tablet, and adds `.col-md-6 { width: 100%; }` at the end of `kitchen.css`. The tablet is right now. But on the big screen, the orders are below each other too. Why? And what do you change in place of this rule?

::: answer
The new rule has no `@media`, so it counts on every screen. The letters `md` in a name do nothing. In the file of Bootstrap, it is the line around the rule that waits for 768 pixels.

On the big screen, two rules want a width now: `.col-lg-4` from Bootstrap, and the new one. Both have one class, so the later one wins. That is the one in `kitchen.css`.

I take this rule out, and change the names: only `col-lg-4`. Below 992 pixels, the rule of the row gives each order the whole width.

**The nuance:** a `@media` line decides if a rule counts. It does not make the rule stronger. So a rule without it can beat one with it, and then the order of the files decides.
:::

### Decide

The kitchen screen was ready in one hour, and everybody likes it. Now a colleague wants to put Bootstrap on the menu page too, so that everything looks the same. That page is for the guests. It works, and its look is 15 lines of your own CSS. You could also leave it as it is, and share only the brown. What do you do first, what do you do next, and why?

::: answer
First I try it in a copy, because that needs only one line. I load Bootstrap before my own file, and give no element a new class. The title still gets thinner, and the order buttons grow from 34 to 40 pixels. Some rules of Bootstrap find plain elements, like `body`, `h1` and `button`. So this is not adding something. It means that I look after the whole page again.

What do the guests win? Nothing that they can see. They get the same buttons as before, and their phones load 31 KB more over the Wi-Fi of the shop. So I leave the menu page alone.

Next I give the brown one name and one place, and both pages use it. Then a new brown is one change.

I ask again when the menu page grows. With a login and a long form, Bootstrap can save days there too.

**The nuance:** "the same look" and "the same tool" are two different wishes. The guests never see the kitchen screen. So first I ask what my colleague really wants to repair.
:::

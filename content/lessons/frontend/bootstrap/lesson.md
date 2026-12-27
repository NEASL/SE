## In short

Bootstrap is a ready-made CSS file with the looks that most pages need: buttons, cards, forms and layouts. You write its class names into your HTML, and the look is there. Think of furniture that you buy for the coffee shop: everything fits together on the first day, but other coffee shops have the same chairs.

## The problem

The barista needs a screen in the kitchen. It shows every order as a card, with a big button, on a tablet and on a phone. You know [HTML and CSS](topic:html-and-css) now, so you begin with the button. But one good button has five looks:

::drawing five-looks

And after the button come the cards, the columns, the forms and the tables.

### What people did before

- **Write everything alone, for each project.** Days go into things that every website has. And after a year, each page has another grey and other spaces.
- **Copy from another website.** It looks good at once. But nobody knows which lines belong together, so nobody dares to change one.

### Why this was the solution

Bootstrap began in 2010 at Twitter, as one common look for the tools inside the company. It is a [CSS framework](term:css-framework): a big CSS file with finished rules, and a list of class names that everybody can learn. A year later, it was free for the whole world.

This has a price. Your page looks like many others. And when you want something else, you must know how the rules of other people work.

Keep this picture in your head:

- **Bootstrap:** the big file with the finished rules. You use it, and you never change it.
- **The class names:** with these words you order a look. They stand in your HTML.
- **Your own file:** a few values that make the look yours. It always comes after Bootstrap.

## See it

The buttons of Bootstrap are blue, and our shop is brown. There are three ways to say that. Which one keeps the button brown, also when somebody presses it? Guess first, and then tap.

## How it works

1. **The page loads two CSS files.** First comes Bootstrap, and then your own.
2. **You give your elements class names.** Many things need two. `btn` gives every button its shape. `btn-primary` adds the look of the most important button on the page.
3. **The browser compares and decides,** as always. Bootstrap has no special rights. It is the same [cascade](term:cascade) as with your own rules.

### Three kinds of class names

| Kind | Examples | What you get |
|---|---|---|
| A thing | `btn`, `card` | A whole part, with all its looks |
| A place | `row`, `col-md-4` | Where things stand on each screen |
| One detail | `mt-3`, `w-100` | One line of CSS: a space on top, or the full width |

A name of the last kind is called a [utility class](term:utility-class).

### One page for every screen

Bootstrap cuts every row into 12 columns. `col-md-4` takes 4 of them, so three orders stand next to each other.

The letters `md` name a [breakpoint](term:breakpoint), a width where the layout changes. This one is at 768 pixels. On a smaller screen, `col-md-4` does not count, and every order gets the whole row:

::drawing screens

So you read the names from small to big. Without letters in the middle, a name counts on every screen. With `md`, it counts from there on.

### Change the value, not the rule

Bootstrap keeps its colours in [CSS variables](term:css-variable). These are names with a value, and here they begin with `--bs-`. The rule `.btn` takes its background from `--bs-btn-bg`. The rule for the mouse, `.btn:hover`, takes it from `--bs-btn-hover-bg`. So you do not write a rule against Bootstrap. You give its rules other values.

::: simplified
Some parts need more than CSS. A menu that opens also needs the JavaScript file of Bootstrap. And on a real website, nobody sends the folder `node_modules` to the guests. A tool copies only the files that the page needs.
:::

::: closed Is that not too much CSS for one page?
The file has 232 KB, and about 2,000 class names. Our kitchen screen uses ten of them. On the way to the browser the file is compressed, so about 31 KB travel. That is like one small photo, and the browser keeps a copy for the next visit.

For a screen in the kitchen, this does not matter. For guests with bad Wi-Fi, it can. Then bigger teams build their own Bootstrap from its source files, with only the parts that they use.
:::

::: closed Can I use Bootstrap without npm?
Yes. The docs of Bootstrap show one line that loads the file from a public server, a CDN. That is good for a quick test.

The line has a part with the name `integrity`. This is a fingerprint of the file. When somebody changes the file on that server, the browser refuses it.

The price is that another company sees a request from each of your guests. And when its server has a problem, your page has no look. So for a real page, most teams keep the file with their own project.
:::

## Example

The barista gets the kitchen screen. First get Bootstrap. It is a [package](term:package), like Express:

```bash
npm install bootstrap
```

Here is the page, with one order. The others look the same:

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
<body class="container py-3">
  <h1>Kitchen</h1>
  <ul class="row g-3 list-unstyled">
    <li class="col-md-4">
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

The list is still a list, and the button is still a `<button>`. Only the class names are new. `container` keeps the page in the middle, `py-3` and `g-3` make space, and `list-unstyled` takes the dots away.

Your own file has one rule. It gives the button other values, for four of its five looks:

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

`#6f3610` is a darker brown, written as a number. `active` is the moment when somebody presses the button. For the keyboard, we keep the light blue ring of Bootstrap, because everybody can see it well.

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

**3. Change the width.** Make the window narrow, and then wide again. At 768 pixels, the three cards jump next to each other.

**4. Paint it in the wrong way.** Delete everything in `kitchen.css`, and write only this:

```css kitchen.css
.btn-primary {
  background: saddlebrown;
}
```

Load the page. The button is brown, but look at its border. Then put the mouse on it. Do you know why it turns blue? Now put the eight lines from above back.

**5. Lose against a small class.** Write `mt-5` behind `btn-primary` in one button. It gets a big space on top. Then add this at the end of `kitchen.css`, and load the page:

```css kitchen.css
.btn {
  margin-top: 0;
}
```

Nothing happens. Click on the button with the right mouse button, and choose "Inspect". Under "Styles", you find the reason: `!important`.

**6. Clean up.** This deletes the project:

```bash
cd ..
rm -r kitchen-screen
```
:::

## Common mistakes

### I changed --bs-primary, and the buttons stay blue

You see: You wrote `--bs-primary: saddlebrown` into your file. Nothing happens to the buttons.
Why: The name sounds right, but `.btn-primary` has its own values, and they do not ask for `--bs-primary`.
Fix: Set the values of the button, like `--bs-btn-bg`. Under "Styles" in the browser, you see which names a rule really uses.

### My rule loses against a small class

You see: The button has the class `mt-3`, and your rule `margin-top: 0` does nothing.
Why: Every utility class has `!important`. This is on purpose, so one detail always wins.
Fix: Take the class out of the HTML. Do not write `!important` too.

### Three thin columns on the phone

You see: On a tablet it looks good. On a phone, three narrow cards stand next to each other, and the words break.
Why: You wrote `col-4`. Without letters in the middle, it counts on every screen.
Fix: Write `col-md-4`. Then the phone shows one card in each row.

### A class from the internet does nothing

You see: You copied `ml-3` for a space on the left. There is no space, and no error.
Why: This name is from version 4. In version 5, it is `ms-3`. The browser says nothing about a class that it does not know.
Fix: Look at the version on the page where you copy from. The address of the docs has it, like `/docs/5.3/`.

## Think like a senior

### The look is back in your HTML

In the last lesson, the HTML said what a thing is, and the look had one place. Now read this button:

```html
<button class="btn btn-primary
  btn-lg w-100 mt-3">
```

Five names, and all of them are about the look. Is this the old mistake again?

Half of it. What `btn-primary` means still has one place. But which button gets which names stands in every line of every page. So it depends on what you change:

| What changes | Where you work |
|---|---|
| The brown gets darker | in one file |
| All big buttons become normal ones | in every line with `btn-lg` |
| Bootstrap gives a class another name | on every page |

The last line is not a theory. The first test versions of Bootstrap 6 came out in October and November 2026. There, `btn-primary` becomes `btn-solid theme-primary`, and `col-md-4` becomes `md:col-4`.

So a senior asks one question early: how many places know these names? For one kitchen screen, the answer does not matter. For a hundred pages, you want one piece of code that makes the button, and every page uses this piece. Then a new name is one change again. [State management](topic:state-management) works with such pieces.

### The six questions

1. No money. The price comes later: with each new main version, somebody goes through all pages.
2. When a page is the face of the shop, and must look like no other. Or when you need only four buttons, and your own CSS is shorter.
3. Your own rules on top of it. After an update, a rule below them is different, and a page looks wrong without an error. So look at each kind of page after every update.
4. A bad update is quick to undo, because the lock file has the old version. Leaving Bootstrap is slow, because its names are on every page.
5. It is code from other people, like every [package](topic:npm). Load it from your own project. When you load it from another server, use the line with `integrity`.
6. Your colleagues, because they must know the names too. And your guests: the docs say that some of its colours are too pale for a light background.

## You and the agent

### What the agent can do

It knows Bootstrap very well, because the internet is full of it. But it also mixes the versions, and a wrong name gives no error. So name the version:

```prompt A task for the agent
Build the kitchen screen of our coffee shop with Bootstrap 5.3, from npm.
- It shows each order as a card, with the drink and one button "Order 1 is ready".
- One card in a row on a phone, and three from 768 pixels on.
- Lists stay lists, and buttons stay buttons.
- Use the classes of Bootstrap first. Our own file kitchen.css only sets values like --bs-btn-bg, and has no !important.
- The buttons are brown in all their looks, also under the mouse, pressed and switched off.
Then list every class that you used, with a few words about what it does. Show me a picture at 390 and at 820 pixels.
```

### What you decide

- If this page needs a face of its own. If not, a ready-made look saves days.
- What the most important thing on the page is. Only that gets `btn-primary`. When every button is important, none is.
- Where your own values live. One small file is good, and a value in many lines of HTML is not.
- When you go to the next main version. That is a project, and not an update.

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

2. **All five looks.** Put the mouse on a button, press it, and reach it with `Tab`. The button never turns blue. Only the ring for the keyboard may be blue.
3. **Both sides of 768 pixels.** Make the window narrow and wide. No word is cut off.
4. **Your own file stays small.** Is it longer than one screen? Then you fight against Bootstrap, and you should ask why.

## How it connects

### Learn first

- [HTML and CSS](topic:html-and-css): Bootstrap is made of the same rules, and the same cascade decides who wins.
- [npm](topic:npm): It brings Bootstrap into your project, and the lock file keeps the version.

### Works together with

- [Storybook](topic:storybook): It shows each part of a page alone. There you see all looks of your Bootstrap button at once.

## Take it with you

- Bootstrap is a big CSS file that others wrote. You order a look with class names in your HTML.
- Give its rules other values, and do not write rules against them. A button has five looks, and you must see all of them.
- The names are on every page. So before you begin, ask how many places will know them.

### Sources

- [Buttons](https://getbootstrap.com/docs/5.3/components/buttons/), Bootstrap docs
- [Grid system](https://getbootstrap.com/docs/5.3/layout/grid/), Bootstrap docs
- [Utility API](https://getbootstrap.com/docs/5.3/utilities/api/), Bootstrap docs
- [About Bootstrap](https://getbootstrap.com/docs/5.3/about/overview/), Bootstrap docs
- [Migrating to v6](https://getbootstrap.com/docs/6.0/guides/migration/), Bootstrap docs

I tried everything here with Bootstrap 5.3.9 in Chromium 159 on Linux. What I say about version 6 comes from the docs of its second alpha, so it can still change.

## Two questions

### Understand

You load Bootstrap, and then your own file with `.btn-primary { background: saddlebrown; }`. The button is brown. But when the barista presses it, it turns blue for a moment. Why? And why does the problem go away when you set the values, like `--bs-btn-active-bg`?

::: answer
At rest, two rules want a background: `.btn` from Bootstrap, and mine. Both are equally exact, so the later one wins, and that is mine.

For the moment when somebody presses, Bootstrap has an extra rule. It names the class and the moment, so it is more exact than mine, and it wins.

With the values, I do not fight. The rule of Bootstrap still wins, but it takes the colour that I gave it.

**The nuance:** "it is brown" was only true for the look that I checked. A button has five looks, and the border has its own colour too.
:::

### Decide

The kitchen screen was ready in one hour, and everybody likes it. Now a colleague wants to put Bootstrap on the menu page too, so that everything looks the same. That page is for the guests. It works, and its look is about 20 lines of your own CSS. You could also leave it as it is, and share only the brown. What do you do first, what do you do next, and why?

::: answer
First I try it in a copy, because one line is enough. I load Bootstrap before my own file, and give no element a new class. The title still gets thinner, and the lines move. Bootstrap also has rules for plain elements, like `body` and `h1`. So this is not adding something. It means that I look after the whole page again.

What do the guests win? Nothing that they can see. They get four buttons, as before, and their phones load 31 KB more over the Wi-Fi of the shop. So I leave the menu page alone.

Next I give the brown one name and one place, and both pages use it. Then a new brown is one change.

I ask again when the menu page grows. With a login and a form for the stamp card, Bootstrap can save days there too.

**The nuance:** "the same look" and "the same tool" are two different wishes. The guests never see the kitchen screen. So first I ask what my colleague really wants to repair.
:::

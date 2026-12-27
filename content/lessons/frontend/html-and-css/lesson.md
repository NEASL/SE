## In short

[HTML](term:html) says what each thing on a web page is: a title, a list, a button. [CSS](term:css) says how it looks: its colour, its size and its place. Think of the board on the wall of our coffee shop: the words on it are the HTML, and the chalk colours are the CSS. You can paint the same words in a new colour, and it still says latte.

## The problem

The order service works, and with `curl` you can order a latte. But a guest has no terminal. A guest has a phone, wants to see the four drinks, and taps on one. So the shop needs a page that works on every screen, and for every guest.

### What people did before

- **Send a picture of the menu.** It looks right on every screen, but on a phone the letters are tiny. You cannot tap on a drink, and a guest who cannot see gets nothing.
- **Write the look into the text.** In the first years of the web, every line had its own colour and its own font. A new colour for the shop meant a change in every line of every page.

### Why this was the solution

The two questions got two languages. HTML holds only the things and their meaning. CSS holds the look, in a file of its own:

::drawing one-place

Now one line of CSS changes every button on every page. And the same HTML serves guests who never see the look, like a screen reader, a program that reads the page aloud.

This has a price. The two files must fit together, and no error tells you when they do not. And one rule can change a page that you did not think of.

Keep this picture in your head:

- **HTML:** the things. "This is a title, and this is a button."
- **CSS:** the rules for their look. "Every order button is brown."
- **The browser:** it puts both together. Where you say nothing, it uses its own look.

## See it

Here is one order button. You can build it as a real `<button>`, or as a `<div>`, a box without a meaning. A finger can tap on both. Before you tap: which of the two can every guest use?

## How it works

1. **The browser reads the HTML** from top to bottom, and builds a tree. The page holds a list, the list holds four lines, and each line holds a button. Each thing in the tree is an [element](term:element).
2. **It finds the name of the CSS file,** and gets that file too.
3. **It compares every rule with every element.** The first part of a rule is the [selector](term:selector). It says for which elements the rule is.
4. **It decides,** when two rules want different things for the same element.
5. **It draws the page.** The meaning stays in the tree, for the keyboard and for the screen reader.

This is one rule:

::drawing rule

The dot means a class. A class is a name that you give to elements that belong together. In the HTML it looks like this: `<button class="order">`. Without the dot, `button` means every button on the page.

### Two rules, and one button

There is always more than one rule, because every browser has a CSS of its own. That is why a title is big and a button is grey, before you write a single line. So the browser asks three questions, until one rule wins:

1. **Who wrote it?** Your rule beats the one of the browser.
2. **How exact is it?** `.order` beats `button`, because a class says more than the kind of the element.
3. **Which one comes later?** This counts only when the first two questions give no winner.

These questions are called the [cascade](term:cascade). The C in CSS stands for it.

::drawing who-wins

::: simplified
A real page has a third language, JavaScript. It says what happens after a tap, like sending `POST /orders`. And the cascade has more questions than these three. One of them is `!important`, and you meet it in part 11.
:::

::: closed How does one page fit on a phone and on a big screen?
Without any CSS, a page fits already. When there is no more room, the text goes on in the next line. Most trouble begins when somebody writes a fixed width, like `width: 900px`.

CSS can also put things next to each other, and use other rules on a bigger screen:

```css menu.css
ul {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
}
@media (min-width: 700px) {
  h1 {
    font-size: 3rem;
  }
}
```

The first rule puts the drinks next to each other. When a row is full, the next drink begins a new row. The second rule counts only when the window is at least 700 pixels wide. Then the title gets bigger.
:::

## Example

The menu page of the shop is born. This is the whole HTML:

```html index.html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width">
  <title>Coffee shop</title>
  <link rel="stylesheet" href="menu.css">
</head>
<body>
  <h1>Order a drink</h1>
  <ul>
    <li><button class="order">Espresso</button></li>
    <li><button class="order">Latte</button></li>
    <li><button class="order">Cappuccino</button></li>
    <li><button class="order">Tea</button></li>
  </ul>
</body>
</html>
```

Most elements have a start like `<li>` and an end like `</li>`. The `head` is for the browser, and the line with `link` names the CSS file. The `body` is for the guest: `h1` is the biggest title, `ul` is a list, and `li` is one line in it.

And this is the look:

```css menu.css
/* Every element of this kind */
body {
  font-family: sans-serif;
  margin: 2rem;
}
li {
  margin-bottom: 1rem;
}

/* Everything with class="order" */
.order {
  display: inline-block;
  padding: 0.5rem 1rem;
  border: 0;
  border-radius: 0.5rem;
  background: saddlebrown;
  color: white;
  font: inherit;
}
```

`padding` is the space inside a thing, and `margin` is the space around it. `1rem` is the normal text size of the reader. So everything grows when a guest makes the text bigger.

Put both files into one folder, and open `index.html` with a double click. You see a title and four brown buttons. Now write `darkgreen` in place of `saddlebrown`, and load the page again. One word changed four buttons.

A tap does nothing yet. That is the work of JavaScript.

::: closed Try it in 15 minutes
You need a browser and an editor for text. This lesson uses Chrome. In Safari on a Mac, the `Tab` key goes to buttons only after you turn that on in the settings.

**1. Make the page.** Make a folder `menu-page`, and save both files from above in it. Open `index.html` with a double click.

**2. Take the look away.** Delete the line with `<link`, save, and load the page again. The buttons are small and grey, but it is still a menu. Then put the line back.

**3. Build a button that is not one.** Change the lines for the latte and the tea. This small piece of JavaScript changes the word after a tap:

```html index.html
<li><button class="order"
  onclick="this.textContent = 'Ordered'">Latte</button></li>
```

```html index.html
<li><div class="order"
  onclick="this.textContent = 'Ordered'">Tea</div></li>
```

Load the page again. All four look the same, and a click works on both. Now put the mouse away, and load the page once more. Press `Tab` until you are on the latte, and then Enter. Can you order a tea in the same way?

**4. Write a rule that loses.** Add this at the end of `menu.css`:

```css menu.css
button {
  background: black;
}
```

It is the last rule, but the buttons stay brown. Click on the latte with the right mouse button, and choose "Inspect". On the side with the name "Styles", you see both rules. The one that lost is crossed out.

**5. Make a typing mistake.** In the rule for `.order`, write `backgruond`. Load the page, and look at the three real buttons. They are black now. The rule that lost was waiting all the time.

**6. Clean up.** Delete the folder `menu-page`.
:::

## Common mistakes

### The page has no style at all

You see: Black text on white. In the developer tools, under "Console", it says `Failed to load resource: net::ERR_FILE_NOT_FOUND`.
Why: The browser did not find the CSS file. The name in the line with `link` is wrong, or the file is in another folder.
Fix: Compare the name with the real file, letter by letter. On most servers, `Menu.css` and `menu.css` are two different files.

### My rule is there, but nothing changes

You see: The button keeps its old colour. Click on it with the right mouse button, and choose "Inspect". Under "Styles", your line is crossed out.
Why: Another rule is more exact, or it is equal and comes later. Is there a small warning sign too? Then your line has a typing mistake.
Fix: The rule that wins stands above yours. Change that one, or take it out. Do not write a third rule.

### On a phone, everything is tiny

You see: The whole page, but so small that nobody can read it.
Why: The line with `viewport` is missing. Then a phone thinks that the page was made for a computer. It pretends to be about 980 pixels wide, and makes everything smaller.
Fix: Put `<meta name="viewport" content="width=device-width">` into the `head`.

### The buttons have another font than the page

You see: You chose a font for the whole page, but the buttons are smaller and look different.
Why: Most elements take the font from the element around them. Buttons and form fields do not, because the CSS of the browser gives them their own.
Fix: Write `font: inherit;` into the rule for your buttons. It means: take it from around you.

## Think like a senior

### A broken page does not tell you

Make a typing mistake in `server.js`, and Node.js stops with an error. Make one in HTML or CSS, and the page still opens. The browser skips what it does not know, and guesses the rest.

This is on purpose. Browsers are old and new, and pages are too. So an old browser can show a new page, only without the parts that it does not know. The price is silence:

| What is wrong | What the browser does | How you find it |
|---|---|---|
| `backgruond: brown` | skips this line | Under "Styles", it has a warning sign |
| `</h1>` is missing | puts the whole list into the title | You see it at once, everything is big |
| A `<div>` is used as a button | draws it, and a click works | The `Tab` key skips it |

The last line is the expensive one. The page looks ready, and with your mouse everything works. But a guest who uses only the keyboard cannot order. Nobody sends you an error, and this guest goes to another shop.

So "it looks right" is a test of the CSS. It says nothing about the HTML. The test of the HTML takes ten seconds: put the mouse away, and order a latte with `Tab` and Enter.

### The six questions

1. No money, and nothing to install. The time goes into the many screens, because each new look must work on all of them.
2. A page always needs HTML. But for a small tool that only your team uses, you do not need your own CSS. The look of the browser is enough, or a ready one like [Bootstrap](topic:bootstrap).
3. The CSS. A rule for one page also changes another page, and there is no error. You notice it only when somebody looks.
4. Both are text files, so you bring the old ones back. But a browser keeps copies of files. So some guests see the wrong look a little longer.
5. Every guest can read your HTML and your CSS. A thing that CSS hides is still in the page, so never hide a secret there. And text from a guest must never become HTML, because it could bring a program along.
6. Every guest who does not use the page like you: with a keyboard, with big text, or with a screen reader. And every colleague who uses the same class.

## You and the agent

### What the agent can do

It writes a page in a minute, and the page looks good. But a picture shows only the look. So ask for the meaning too:

```prompt A task for the agent
Build the menu page of our coffee shop, with index.html and menu.css.
- A title, and one button for each drink: espresso, latte, cappuccino, tea.
- Use the element that has the right meaning. A thing that does something is a button. A thing that goes to another page is a link.
- Every look is in menu.css. No style in the HTML, and no !important.
- It fits on a screen of 320 pixels, and nothing moves to the side.
- No package, and no JavaScript yet.
Then open it in a browser, and press Tab from the start to the end. Tell me what you reach, in which order. Show me a picture on a phone and on a computer.
```

### What you decide

- What each thing is: a title, a list, a button or a link. This stays when the look changes.
- The names of the classes. `.order` says what a thing is for. `.brown` is wrong on the day when the shop turns green.
- Which screens and which guests the page must work for.

### What you check before you accept it

1. **The keyboard.** `Tab` reaches every button, you always see where you are, and Enter works.
2. **The page without its look.** Take the line with `link` out for a moment. Does the page still make sense, from top to bottom?
3. **A narrow window.** Make the window as narrow as a phone. Nothing is cut off.
4. **The short ways.** This looks for them in both files, and the right answer is nothing:

```bash
grep -nE '!important|style=|onclick' index.html menu.css
```

## How it connects

### Works together with

- [HTTP and APIs](topic:http-and-apis): On the web, the browser gets both files with a `GET`, like the list of orders.

### Comes after

- [Bootstrap](topic:bootstrap): It is a big CSS file that others wrote. You use its classes in your HTML.

## Take it with you

- HTML says what a thing is, and CSS says how it looks. You can change one, and the other one stays.
- Of two rules that you wrote, the more exact one wins. Only when both are equal, the later one wins.
- A broken page does not tell you. Put the mouse away, and use it with the keyboard.

### Sources

- [Introduction to the CSS cascade](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascade/Introduction), MDN
- [HTML: a good basis for accessibility](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Accessibility/HTML), MDN
- [The button element](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/button), MDN
- [Using ARIA, the first rule](https://www.w3.org/TR/using-aria/), W3C
- [Find invalid and overridden CSS](https://developer.chrome.com/docs/devtools/css/issues), Chrome docs

HTML and CSS have no version for the whole language any more. I tried everything here in Chromium 159 on Linux.

## Two questions

### Understand

On the menu page, two order buttons look exactly the same. One is a `<button>`, and one is a `<div>`. Both have the class `order`. For which guests are they different, and why can CSS not repair that?

::: answer
With a mouse or a finger, both work. With the keyboard, only the `<button>` works, because `Tab` skips the `<div>`. A screen reader says "Latte, button" for the first one. For the second one, it never says "button", so nobody knows what a tap would do.

CSS changes how a thing looks. What a thing is comes from the HTML, so the repair belongs there: write `<button>`.

**The nuance:** you can teach a `<div>` to act like a button, with more HTML and more JavaScript. But then you build again what every browser has already, and you must look after it.
:::

### Decide

The shop opens in an hour. The order buttons should be brown, but they are black. Your rule `.order { background: saddlebrown; }` is in the file, and nothing happens. A colleague says: "Write `!important` behind the colour. Then it always wins." That is true, and it takes five seconds. You could also look for the rule that wins now. What do you do first, what do you do next, and why?

::: answer
First I look. I click on a button with the right mouse button, and choose "Inspect". My line is crossed out, and the winner stands above it: `.menu button { background: black; }`. This takes a minute. And a black button takes orders too, so nobody has to hurry.

Next I ask which rule is right. Black is wrong here, so I take that line out. Then I look at the other pages, because maybe one of them needs it.

I do not write `!important`. Next month, somebody wants grey buttons for drinks that are sold out. Then the grey needs `!important` too. After a year, nobody can say which rule counts.

**The nuance:** the way of my colleague is not always wrong. Sometimes the winner is in code that I cannot change, like a package. Then `!important` can be the honest way, together with a note that says why.
:::

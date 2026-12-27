## In short

[HTML](term:html) is text that describes a web page as a tree of [elements](term:element): a title, a list, a button. [CSS](term:css) is a list of rules that find elements in this tree, and from both files the browser draws the page. The rule `.order { background: brown; }` makes everything with the class `order` brown, like an `UPDATE` with a `WHERE` in SQL. But when two rules want the same button, the last one does not always win.

## The problem

The order service works. From the terminal, you can order a latte and read the list of all orders. Now a guest opens the same address in a browser, and sees this:

::drawing raw-answer

For a program, this is a good answer. But a guest has other questions. What can I drink here? What does it cost? Where do I press?

So the shop needs a page. The browser is only a program, so somebody must tell it two things: what each piece is, and how it should look.

::drawing two-windows

### What people did before

- **A picture of the menu.** It looks right on every screen. But nobody can press a drink in it, or hear it read aloud. And a new price means a new picture.
- **The look in every line.** In the nineties, pages were full of lines like `<font color="brown">Latte</font>`. A new colour for the shop meant a change in every line of every page.

### Why this was the solution

The two questions got two languages. HTML says what a thing is: this is a title, and this is a button. CSS says how it looks, in a file of its own. So the brown of all order buttons has one place, and one changed line reaches every page.

The meaning also helps a guest who uses only the keyboard, or a screen reader, which is a program that reads the page aloud.

This has a price. Only names connect the two files. When a name is wrong, a rule finds nothing, and no error tells you.

Keep this picture in your head:

- **HTML:** text that describes a tree of things.
- **CSS:** a list of rules. In each one, a [selector](term:selector) finds some of these things, and then come the values for them.
- **The browser:** it reads both, decides for each element, and draws.

## See it

The file `menu.css` has two rules here. One belongs to the shop and makes the order buttons brown. The other one is yours, and it wants green. Take an example, or type your own selector, and guess first: what does it find, and what turns green?

## How it works

This is one line from each file. Look for the name that connects them:

::drawing two-lines

1. **The browser asks for `index.html`.** This is a normal `GET`, like the one for the orders.
2. **It builds a tree from the text.** The list is inside the body, and each button is inside its line of the list.
3. **It finds the line with `link`,** and asks for `menu.css` in the same way.
4. **It looks for the rules of each element, and draws the page.** The tree stays in the memory, for the keyboard, the screen reader, and later changes.

When the browser does not know a word in one of these files, it goes on without an error. This is on purpose: an old browser can still show a new page.

### A selector is a query

In SQL, the rule from the drawing would look like this:

```sql The same idea in SQL
UPDATE elements
SET background = 'saddlebrown'
WHERE class = 'order';
```

The selector is the part after `WHERE`. These signs are enough for most pages:

| You write | It finds |
|---|---|
| `button` | every element of this kind |
| `.order` | every element with `class="order"` |
| `#menu .order` | the order buttons inside the element with `id="menu"` |
| `li > button` | the buttons directly inside a line of a list |
| `.order:hover` | an order button, while the mouse is on it |

A class is a name that you choose. Many elements can share it, and one element can have several, like `class="order big"`. An id is for one element only.

But an `UPDATE` runs once, and then it is over. A rule stays. When a program adds a fifth drink with this class an hour later, the new button is brown at once.

### Two rules, one button

In SQL, the last `UPDATE` wins. In CSS, the last rule can lose. For each property, the browser asks three questions, until one rule wins:

1. **Who wrote it?** Every browser has a CSS of its own, so a button is grey before you write a line. Your rule beats that one.
2. **How exact is the selector?** The browser counts its ids, its classes and its kinds. This gives three numbers.
3. **Which rule comes later?** This counts only when all three numbers are the same.

The three numbers are compared from left to right, like tuples in Python: `(0, 1, 0) > (0, 0, 12)` is `True`. So one class beats twelve kinds, and one id beats any number of classes. These questions together are the [cascade](term:cascade), the C in CSS.

::: simplified
The cascade has more questions than these three. One of them is `!important`, and you meet it in the last question. And a real page has a third language, JavaScript. It changes the tree after a click, and it sends `POST /orders`.
:::

::: closed How does one page fit on a phone and on a big screen?
Without any CSS, a page fits already. When there is no more room, the text goes on in the next line. Most trouble begins when somebody writes a fixed width, like `width: 900px`.

CSS can also put things next to each other, and use other rules on a bigger screen:

```css menu.css
#menu {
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

### One level deeper

Follow one button, from the text in the file to the pixels on the screen:

::drawing one-button

Step 3 is the heart of it. Each element needs one value for each property. In Python, the search could look like this:

```python How a browser finds one value
def strength(rule):
    return (rule.is_yours, rule.numbers, rule.place)

def value(element, name):
    rules = rules_that_find(element, name)
    if rules:
        return max(rules, key=strength).values[name]
    if name in TEXT_PROPERTIES and element.parent:
        return value(element.parent, name)
    return START_VALUES[name]
```

The first `if` is the cascade. `strength` holds the three questions in their order, and the strongest rule gives the value. The second `if` is called inheritance. When no rule has a value, a property of the text, like `color` or the font, comes from the element around it. A `background` or a `margin` does not.

So a font for the `body` reaches the whole page, but not the buttons. The browser has its own rule for the font of a button. A rule is found, and nobody asks the parent. With `font: inherit`, your rule says: take it from the parent after all.

You can see all of this in the developer tools. Open the page from the example below, click on the latte with the right mouse button, and choose "Inspect". Under "Styles" are all rules that find it, also the ones of the browser, and every value that lost is crossed out. Under "Console", you can ask for the result. There, `$$` gives you all elements that a selector finds, and `[2]` is the third one:

```js Console
const look = getComputedStyle($$('.order')[2]);
[look.backgroundColor, look.fontFamily, look.marginTop]
```

```text Output
(3) ['rgb(139, 69, 19)', 'sans-serif', '0px']
```

The `(3)` is only the length of the list. The brown comes from your rule. The font comes from the `body`, because your rule says `inherit`. And the 0 comes from the rule of the browser.

::: guess The file says `#menu { color: red; }` and `* { color: blue; }`. Which colour do the prices have?
Blue. The id does not help here.

The star finds every element, so also the line with the price. `#menu` finds only the list itself. The red would come down from the list only when no rule finds the line.

So before you compare numbers, ask a simpler question: does this rule find the element itself, or only something around it?
:::

## Example

This is the whole menu page. First the things:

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
  <ul id="menu">
    <li><button class="order">Espresso</button> 2.20</li>
    <li><button class="order">Cappuccino</button> 3.20</li>
    <li><button class="order">Latte</button> 3.50</li>
    <li><button class="order">Tea</button> 2.80</li>
  </ul>
  <button>Help</button>
</body>
</html>
```

The `head` is for the browser, and the line with `link` names the CSS file. The `body` is for the guest: `h1` is the biggest title, `ul` is a list, and `li` is one line in it. And this is the look:

```css menu.css
body {
  font-family: sans-serif;
  margin: 2rem;
}
li {
  margin-bottom: 1rem;
}
.order {
  padding: 0.5rem 1rem;
  border: 0;
  border-radius: 0.5rem;
  background: saddlebrown;
  color: white;
  font: inherit;
}
```

`padding` is the space inside a thing, and `margin` is the space around it. `1rem` is the normal text size of the reader. So everything grows when a guest makes the text bigger.

Put both files into one folder, and open `index.html` with a double click. Did your names arrive? The console counts what each selector finds:

```js Console
['button', '.order', 'order'].map((s) => $$(s).length)
```

```text Output
(3) [5, 4, 0]
```

Five buttons, and four of them are for orders. The last one forgot the dot. It finds nothing, and there is no error.

::: closed Try it in 15 minutes
You need a browser and an editor for text. This lesson uses Chrome. When you paste into its console for the first time, it warns you, and you must type `allow pasting`.

**1. Make the page.** Make a folder `menu-page`, and save both files from above in it. Open `index.html` with a double click. A click on a drink does nothing yet, because that is the work of JavaScript.

**2. Take the look away.** Delete the line with `link`, save, and load the page again. The buttons are small and grey, but it is still a menu. Then put the line back.

**3. Write a rule that loses.** Add this one from the drawing at the end of `menu.css`, and load the page again:

```css menu.css
button {
  background: darkgreen;
}
```

Only Help is green. Click on the latte with the right mouse button, and choose "Inspect". Under "Styles" you see both rules, and the green is crossed out. Put the mouse on a selector there, and Chrome shows you its three numbers, like `Specificity: (0,1,0)`. Then run the two blocks for the console from above.

**4. Make a typing mistake.** In the rule for `.order`, write `backgruond`, and load the page. Now all buttons are green. The rule that lost was waiting all the time. Repair the word.

**5. Forget an end.** Delete `</h1>` in `index.html`, and load the page. Now look at the tree under "Elements". Where is the list? Then put it back.

**6. Build a button that is not one.** Change the line of the tea, and load the page:

```html index.html
<li><div class="order">Tea</div> 2.80</li>
```

It is still brown, and now it takes the whole line. Put the mouse away, and press `Tab` until you reach Help. You never stop at the tea. In Safari on a Mac, first turn on "Keyboard navigation" in the settings of the Mac, or you reach no button at all.

A selector can search for such a mistake. This one counts everything that has the class, but is not a real button:

```js Console
$$('.order:not(button)').length
```

Now it says 1. On a good page, it says 0.

**7. Clean up.** Delete the folder `menu-page`.
:::

## Common mistakes

### The page has no style at all

You see: Black text on white, and small grey buttons. Under "Console", it says `Failed to load resource: net::ERR_FILE_NOT_FOUND`.
Why: The browser did not find the CSS file. The name in the line with `link` is wrong, or the file is in another folder.
Fix: Compare the name with the real file, letter by letter. On most servers, `Menu.css` and `menu.css` are two different files.

### My rule is in the file, but nothing changes

You see: The button keeps its old colour. So look for your rule under "Styles".
Why: Is it not there? Then the selector does not find this element. Is it crossed out? Then another rule wins. Is there a warning sign too? Then it has a typing mistake.
Fix: Compare the name with the HTML, or change the rule that wins. Do not write a third rule.

### Half of the page is suddenly big

You see: The whole list has the big letters of the title.
Why: The end `</h1>` is missing. The browser repairs the text without an error, and puts everything that follows into the title.
Fix: Look at the tree under "Elements". Find the first thing in the wrong place, and add the end before it.

### On a phone, everything is tiny

You see: The whole page, but so small that nobody can read it.
Why: The line with `viewport` is missing. Then a phone thinks that the page was made for a computer. It pretends to be about 980 pixels wide, and makes everything smaller.
Fix: Put `<meta name="viewport" content="width=device-width">` into the `head`.

## Think like a senior

### A thing can look like a button, and not be one

The look comes only from the CSS. So a `<div class="order">`, a box without a meaning, is as brown as a real button. Order a latte and a tea with a click. Then use only `Tab` and Enter:

::drawing two-buttons

A guest who uses only the keyboard cannot order a tea, and no error tells you.

Most people know that the `<div>` is wrong. What many miss is that the usual repair is not enough. With `tabindex="0"`, the `Tab` key stops there. With `role="button"`, a screen reader calls it a button. Build the tea like this in the drawing, go there with `Tab`, and press Enter. Nothing happens.

A role is only a word: it promises a button, and the browser does not build one. You must add the keys yourself, in JavaScript. A `<button>` has them for free.

So a picture of the page tests only the CSS. To test the HTML, use the page once with the keyboard.

### The six questions

1. No money, and nothing to install. The time goes into the many screens, because each new look must work on all of them.
2. For a small tool that only your team uses, you do not need your own CSS. The look of the browser is enough, or a ready one like [Bootstrap](topic:bootstrap). But a page always needs HTML.
3. The CSS. A rule for one page also changes another page, and you notice it only when somebody looks.
4. Both are text files, so you bring the old ones back. But a browser keeps copies, so some guests see the wrong look a little longer.
5. Every guest can read both files. A thing that CSS hides is still in the page, so never hide a secret there. And text from a guest must never become HTML, because it could bring a program along.
6. Every guest who uses the page in another way than you: with a keyboard, with big text, or with a screen reader. And every colleague who uses the same class.

## You and the agent

### What the agent can do

It writes a page in a minute, and the page looks good. So ask for the meaning too:

```prompt A task for the agent
Build the menu page of our coffee shop, with index.html and menu.css.
- A title, and one button for each drink, with its price:
  espresso 2.20, cappuccino 3.20, latte 3.50, tea 2.80.
- What does something is a button. What goes to another page is a link.
- Every look is in menu.css, and each selector has one class. No !important, and no style in the HTML.
- It fits on a screen of 320 pixels, and nothing moves to the side.
- No package, and no JavaScript yet.
Then press Tab from the start to the end, and tell me what you reach, in which order.
```

### What you decide

- What each thing is: a title, a list, a button or a link.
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

- [HTTP and APIs](topic:http-and-apis): The browser gets both files with a `GET`, like the list of orders.

### Comes after

- [Bootstrap](topic:bootstrap): It is a big CSS file that others wrote. You use its classes in your HTML.

## Take it with you

- HTML says what a thing is. CSS finds it, and gives it a look.
- A rule must find the element, and then it must win. The three numbers come first, and only then the order.
- A broken page does not tell you. Look under "Styles", and use the page once with the keyboard.

### Sources

- [Introduction to the CSS cascade](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascade/Introduction), MDN
- [How browsers work](https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/How_browsers_work), MDN
- [HTML: a good basis for accessibility](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Accessibility/HTML), MDN
- [Read me first: a role is a promise](https://www.w3.org/WAI/ARIA/apg/practices/read-me-first/), W3C
- [Find invalid and overridden CSS](https://developer.chrome.com/docs/devtools/css/issues), Chrome docs

HTML and CSS have no version for the whole language any more. We tried everything here in Chromium 159 on Linux.

## Two questions

### Understand

At the end of `menu.css`, a colleague adds `.sold-out { background: grey; }`, and the tea gets `class="order sold-out"`. It is grey, as it should be. A week later, somebody writes `#menu .order` in place of `.order`, and changes nothing else. What does a guest see now, what does the browser tell you, and why?

::: answer
The tea is brown again, like a drink that you can order.

Before, both rules had one class. So the numbers were the same, and the later rule won. That was the grey. Now the rule of the shop has an id too, so it is 1, 1, 0 against 0, 1, 0. The first number decides, and the order in the file does not count any more.

The browser tells me nothing, because for a browser nothing is wrong. Only under "Styles", I see that the grey is crossed out.

**The nuance:** nobody touched the rule that stopped working. So keep all your rules equally weak, with one class each. Then only the order in the file decides, and every colleague can read that.
:::

### Decide

The shop opens in an hour. The order buttons should be brown, but they are black. Your rule `.order { background: saddlebrown; }` is in the file, and nothing happens. A colleague says: "Write `!important` behind the colour. Then it wins." That is true, and it takes five seconds. You could also look for the rule that wins now. What do you do first, what do you do next, and why?

::: answer
First I look. I click on a button with the right mouse button, and choose "Inspect". My line is crossed out, and the winner is above it: `#menu button { background: black; }`. This takes a minute. And a black button takes orders too, so nobody has to hurry.

Next I ask which rule is right. Black is wrong here, so I take that line out. Then I look at the other pages, because maybe one of them needs it.

I do not write `!important`. Next month, somebody wants grey buttons for drinks that are sold out. Then the grey needs `!important` too. After a year, nobody can say which rule counts.

**The nuance:** the way of my colleague is not always wrong. Sometimes the winner is in code that I cannot change, like a package. Then `!important` can be the honest way, together with a note that says why.
:::

## In short

A [JWT](term:jwt) is a short text that says who you are, with a [signature](term:signature) at its end. One service signs it, and every other service can check it alone, without a question to anybody. Everybody can read this text, but nobody can change one letter of it. Type `echo eyJ1c2VyIjoxMjN9 | base64 -d` into your terminal, and you read a small piece of such a token.

## The problem

The shop gets a second service. The hours service shows the staff when they work: `GET /hours` gives you your own hours, and the owner sees all of them. So it needs an answer to the first question from [Login and access](topic:login-and-access): who are you?

The kitchen has logged in this morning, at the order service. Since then, the browser has this cookie:

```text Output
session=pHfQldVSUbCLlRO-h8AWtBjeLF2N3tnhGSVWKPdWTlY
```

For the hours service, this is only a random number. What it means is in the table `sessions`, and only the order service may read this table.

### What people did before

- **Everybody reads the same table.** Then the hours service has a key to our database. And the next change of the table breaks two services.
- **Ask each time.** The hours service sends the number to the order service, and waits. This works, and many do it. But when the order service is down, nobody sees the hours.
- **A login for each service.** With four services, you have four passwords. Somebody leaves the shop? Then you must delete them in four places, and you forget one.

### Why this was the solution

What if the answer travels with the request? The order service writes "this is user 3, role staff" on a text, and signs it. The hours service checks the signature, and believes the text. It needs no table, and it asks nobody.

Since 2015 there is a standard for such a text, the JSON Web Token. So a service in Java can check what a service in Node.js has signed.

This has a price. We can delete a row, but we cannot call back a text. A token works until its time is over, also after the logout.

Keep this picture in your head:

- **Token:** three parts with a dot between them. How it is signed, what it says, and the signature.
- **Private key:** it signs. Only the order service has it.
- **Public key:** it checks. Everybody may have it.

## See it

This is a real token of the kitchen, and your browser calculates its signature right now. It says `staff`. Make it say `owner`, and see if the hours service believes you. Then give the right token to a stranger.

## How it works

One service signs, and the other one only checks:

::drawing way

1. **The order service writes the [claims](term:claim).** A claim is one thing that the token says. All of these names except `role` are from the standard, and a time is the number of seconds since 1970:

   | Claim | Here | It means |
   |---|---|---|
   | `sub` | `"3"` | Who it is |
   | `role` | `"staff"` | Our own claim |
   | `iss` | `"order-service"` | Who wrote this |
   | `aud` | `"hours-service"` | For whom it is |
   | `iat` | `1809950400` | When it was signed |
   | `exp` | `1809951300` | When it ends |

2. **It writes them with other letters.** They are called base64url, and all of them may stand in an address. This is no secret writing: everybody can turn them back. So a password or the allergy of a guest never goes into a token.
3. **It signs these letters.** The signature is the third part.
4. **The browser sends the token along,** in the header `Authorization: Bearer eyJ...`. "Bearer" is whoever brings it. So it is like the cookie: whoever has the token is you.
5. **The hours service checks.** Does the signature fit? Is it from the order service, is it for me, and is there time left? Only then it reads the role.
6. **The other two questions stay.** May this role use this path, and whose hours are these? A token answers only "who are you?".

### One level deeper

What is a signature? You have seen one in "See it". The service puts the text and a secret together into a [hash](term:hash), and gets 43 letters. To check them, it calculates once more, and compares. You can do this by hand:

```js byhand.js
import { createHmac } from 'node:crypto';

const secret = 'a-long-secret-that-two-services-know';
const letters = (text) => Buffer.from(text).toString('base64url');

const head = letters('{"alg":"HS256","typ":"JWT"}');
const says = letters('{"sub":"3","role":"staff"}');
const signature = createHmac('sha256', secret).update(`${head}.${says}`).digest('base64url');

console.log(head);
console.log(says);
console.log(signature);
```

```text Output
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9
eyJzdWIiOiIzIiwicm9sZSI6InN0YWZmIn0
eWVvrEAHEdoxMLrMcakqkQfBk3hZNhXEuVEjsXvNfOI
```

These are the same letters as in the drawing. Put two dots between the lines, and it is a right token. The package `jose` accepted it.

But look at what the hours service needs for this check: the secret. So we played the thief. We took the secret out of the hours service, signed a token with the role `owner`, and gave it to the code that checks:

```text Output
{ role: 'owner', sub: '3' }
```

**With one secret, whoever can check can also sign.** So every new service is one more place where somebody can make an owner.

This is why there is a [key pair](term:key-pair). The private key signs, and the public key only checks. We tried to sign with the public one:

```text Output
KeyObject instances must be of type "private" for the ES256 algorithm
```

| Question | One secret, `HS256` | A key pair, `ES256` |
|---|---|---|
| Who can check | Whoever has the secret | Everybody |
| Who can sign | The same people | Only the order service |
| Good for | One service that checks its own tokens | Two services or more |

::: guess Somebody breaks into the hours service and copies all its files, also the public key. Can this person make a token for the owner now?
No. The public key only checks, so you could print it on the wall of the shop.

But tokens arrive at this service all day. The thief can read them there, and use them until their time is over. That is at most 15 minutes. And their `aud` says `hours-service`, so the order service does not take them.

So we lose the hours, and not the whole shop. This is what the two keys and the word `aud` are for.
:::

::: closed Why can I change the very last letter, and the token still works?
We tried all 64 letters at the last place of a token with `ES256`. 16 of them were accepted, and 48 were not.

The signature has 64 bytes, which are 512 bits. Each letter carries 6 bits, and 86 letters carry 516. So the last letter has 4 bits that mean nothing, and 16 letters say the same.

The token is still safe, because its text and its signature are the same. But it has 16 spellings now. So never use the whole token as a name, for example in a list of blocked tokens. Whoever changes the last letter is not on this list. For a name, there is the claim `jti`.
:::

::: simplified
Here, the public key is a file that we copy by hand. In a real system, the order service shows its public keys at an address, and each one has a name. Then it can take a new key, and the others find it by themselves. And often, the service that signs is not your own. With OpenID Connect, it belongs to another company.
:::

## Example

The order service gets one more path. Only whoever has a session gets a token there:

```js server.js of the order service
route('POST', '/token', ['guest', 'staff', 'owner'], async (request, response, user) => {
  response.json({ token: await tokenFor(user) });
});
```

```js token.js, the heart of it
export const tokenFor = (user) => new SignJWT({ role: user.role })
  .setProtectedHeader({ alg: 'ES256' })
  .setIssuer('order-service')
  .setAudience('hours-service')
  .setSubject(String(user.id))
  .setIssuedAt()
  .setExpirationTime('15 minutes')
  .sign(privateKey);
```

And this is the check in the hours service. `jose` is a package for tokens, and it does all of step 5:

```js hours.js, the check
const { payload } = await jwtVerify(token, publicKey, {
  algorithms: ['ES256'],
  issuer: 'order-service',
  audience: 'hours-service',
  requiredClaims: ['sub', 'exp'],
});
```

We let both services run, with one token of the kitchen. Then we took rights away, and at the end we stopped the order service:

| What happened | Order service, with the cookie | Hours service, with the token |
|---|---|---|
| The kitchen logs in, and gets a token | 200 | 200 |
| The owner takes the role `staff` away | 403 | **200** |
| The kitchen logs out | 401 | **200** |
| The order service is down | no answer | **200** |

The last row is why we wanted a token. The two rows above it are the price. "Think like a senior" is about these three.

::: closed Try it in 15 minutes
You need [Node.js](term:node-js) and curl. To keep it short, both sides are in one folder here. On a real server, `private.pem` is only at the order service.

**1. Make a token by hand.** First the folder:

```bash
mkdir hours-service
cd hours-service
npm init -y
npm pkg set type=module
npm install express jose
```

Save `byhand.js` from above in it, and start it:

```bash
node byhand.js
```

Then read the second part, without any secret:

```bash
node -p "Buffer.from('eyJzdWIiOiIzIiwicm9sZSI6InN0YWZmIn0', 'base64url').toString()"
```

**2. Make the two keys.** Save this as `keys.js`:

```js keys.js
import { generateKeyPairSync } from 'node:crypto';
import { writeFileSync } from 'node:fs';

const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
writeFileSync('private.pem', privateKey.export({ type: 'pkcs8', format: 'pem' }), { mode: 0o600 });
writeFileSync('public.pem', publicKey.export({ type: 'spki', format: 'pem' }));
```

**3. Save the side that signs.** `sign.js` prints a token, so you need no login here:

```js token.js
import { createPrivateKey } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { SignJWT } from 'jose';

const privateKey = createPrivateKey(readFileSync('private.pem'));

export const tokenFor = (user) => new SignJWT({ role: user.role })
  .setProtectedHeader({ alg: 'ES256' })
  .setIssuer('order-service')
  .setAudience('hours-service')
  .setSubject(String(user.id))
  .setIssuedAt()
  .setExpirationTime('15 minutes')
  .sign(privateKey);
```

```js sign.js
import { tokenFor } from './token.js';

const [id, role] = process.argv.slice(2);
console.log(await tokenFor({ id, role }));
```

**4. Save the side that checks:**

```js hours.js
import { createPublicKey } from 'node:crypto';
import { readFileSync } from 'node:fs';
import express from 'express';
import { jwtVerify } from 'jose';

const publicKey = createPublicKey(readFileSync('public.pem'));

const hours = [
  { user: '3', day: 'Monday', from: '07:00', to: '15:00' },
  { user: '5', day: 'Monday', from: '15:00', to: '20:00' },
];

async function whoIs(request) {
  const token = (request.get('Authorization') ?? '').replace('Bearer ', '');
  const { payload } = await jwtVerify(token, publicKey, {
    algorithms: ['ES256'],
    issuer: 'order-service',
    audience: 'hours-service',
    requiredClaims: ['sub', 'exp'],
  });
  return { id: payload.sub, role: payload.role };
}

const app = express();

app.get('/hours', async (request, response) => {
  let user;
  try {
    user = await whoIs(request);
  } catch (error) {
    return response.status(401).json({ error: error.message });
  }
  if (!['staff', 'owner'].includes(user.role)) return response.status(403).json({ error: 'Not for your role' });
  response.json(hours.filter((row) => user.role === 'owner' || row.user === user.id));
});

app.listen(3001, (error) => {
  if (error) throw error;
  console.log('Hours service listens on port 3001');
});
```

```bash
node keys.js
node hours.js
```

**5. Ask for your hours.** Open a second window in the same folder:

```bash
TOKEN=$(node sign.js 3 staff)
echo $TOKEN
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:3001/hours
```

Now do the same with `4 owner` and with `1 guest`. Which two numbers do you expect, 200, 401 or 403?

**6. Change one letter.** This changes a letter in the middle of the token:

```bash
WRONG=$(node -p "const t = '$TOKEN'; t.slice(0, 60) + (t[60] === 'A' ? 'B' : 'A') + t.slice(61)")
curl -H "Authorization: Bearer $WRONG" \
  http://localhost:3001/hours
```

**7. Be the stranger.** Open a third window, or take a second computer in your network. Send the right token from there. Does the service notice a difference?

**8. Forget the audience.** In `token.js`, change `hours-service` to `tax-tool`, and make a new token. Which message comes back? Then take the line `audience` out of `hours.js`, start it again, and send the same token.

**9. Clean up.** Stop the service with `Ctrl+C`. This deletes the folder:

```bash
cd ..
rm -r hours-service
```
:::

## Common mistakes

### Everybody can be the owner, and all tests are green

You see: Somebody sends a token with the role `owner` and the signature `x`, and the service says 200.
Why: The code reads the token with `decodeJwt(token)`. This only turns the letters back, and checks nothing. With a right token, it looks perfect.
Fix: Use `jwtVerify`. And write a test that sends a wrong token, and wants a 401.

### The token says how we should check it

You see: A token begins with `{"alg":"none"}`, has no signature, and is accepted.
Why: The first part names the way of signing, and the code obeyed it. But this part comes from whoever sends the token.
Fix: Say it in your own code: `algorithms: ['ES256']`. Then the answer is a 401, whatever the token says.

### The token for the tax tool opens the hours

You see: We gave the tool for the taxes a token for the revenue. Now somebody reads the hours of all people with it.
Why: The order service has signed both, so the signature fits. It says who wrote the token, and not for whom.
Fix: Write one service into `aud`, and let each service look for its own name. Without this line, our test gave 200. With it, the answer was `unexpected "aud" claim value`.

### Our log is full of keys

You see: `GET /hours?token=eyJhbGci... 200 3ms` in `requests.log`.
Why: The token was in the address, and every address goes into the log. Whoever reads the log can use it until its time is over.
Fix: Send it only in the header `Authorization`, and only over HTTPS. And keep its time short, because one day it will be in some log.

## Think like a senior

### The good side and the bad side are the same number

Many people say that a token is good because it is fast. We measured it. Checking a signature took 0.11 ms, and looking into the table `sessions` took 0.17 ms. No guest will ever notice this.

The real reason is that the hours service needs nobody. But "it asks nobody" has a second meaning: nobody can tell it that something has changed. Move the slider, and try to make one bar long and the other one short:

::drawing life

It does not work, and no trick changes that. With a list of blocked tokens, each service must look into this list at every request. Then we have a session again, with more letters.

So most systems use both. The session stays at the order service, and there we can delete it at once. The browser uses it to get a new token every 15 minutes, for the other services. When a tablet is stolen, we delete one row, and 15 minutes later the thief is out everywhere.

And with only one service? Then a token in the place of the session gives you the whole price, and nothing for it.

### The six questions

1. A key that somebody must guard, and a new token every 15 minutes. And it is longer: our token has 247 signs, and the session number has 43. Both travel with every request.
2. With one service and its own page. A session is simpler there, and a logout is a logout.
3. The clocks. When a server is ten minutes wrong, it throws good tokens away, or takes old ones. The message is `"exp" claim timestamp check failed`.
4. For a new key, let all services accept both for 15 minutes, and then only the new one. Is the private key stolen? Then there is no waiting: change it now, and everybody needs a new token.
5. Whoever has the private key can be everybody, in every service, and no table shows it. So it is in no image, not in Git, and not at the services that only check.
6. Every service that reads the token. Rename `role`, and all of them stop on the same day.

## You and the agent

### What the agent can do

It knows the packages, and it writes both sides in minutes. But a check that checks nothing looks the same as a good one. So ask for wrong tokens:

```prompt A task for the agent
The hours service must know who is asking. The order service signs a JWT, and the hours service checks it. Use the package jose.
- Signing: ES256. The private key is only at the order service. It is in no image and not in Git.
- Claims: sub, role, iss, aud, iat and exp. Nothing private, because everybody can read them.
- A token is good for 15 minutes, and only for one service.
- The check names the algorithm, the issuer, the audience and the claims that must be there.
- The browser gets a token only with its session. The session stays as it is.
- No token in an address or in a log.
Then send these six tokens, and show me a table with the answers:
a right one, one with a changed letter, one with "alg":"none", one for another service, one that has ended, and one that is signed with another key.
```

### What you decide

- If you need tokens at all. They are worth their price from the second service on.
- How long a token is good. Ask the owner: when a tablet is stolen, how long may this person still read the hours?
- What is in it. Each claim is a copy that can get old, and every service will build on it.
- Who signs. It is the one place that can make an owner, so there should be only one.

### What you check before you accept it

1. **Wrong tokens.** Only the right one of the six gets a 200. All the others get a 401.
2. **The word `decode`.** Look for it in the code. Each place that reads a token without a check needs a good reason.
3. **The private key.** `git log --all -- '*.pem'` must show nothing. Then look for the file at the hours service: it must not be there.
4. **The end.** Take the role away from a user, and measure how long the old token still works.

## How it connects

### Learn first

- [Login and access](topic:login-and-access): The token answers only the first of the three questions there, and the session stays behind it.

### Works together with

- [Spring Boot](topic:spring-boot): The backend checks the signature of the token before it answers. In Java, a package does this before your function runs.
- [Security basics](topic:security-basics): Whoever holds the token can act as you, so it needs the same care as a password.

## Take it with you

- Everybody can read a token, and nobody can change it. So no secrets go in, and every service checks the signature before it reads.
- The private key signs, and the public key only checks. With one shared secret, whoever can check can also sign.
- A service that asks nobody cannot be stopped by anybody. So a token is good for minutes, and the session stays for the logout.

### Sources

- [JSON Web Token](https://www.rfc-editor.org/rfc/rfc7519.html), the standard RFC 7519 from the IETF
- [JSON Web Token Best Current Practices](https://www.rfc-editor.org/rfc/rfc8725.html), RFC 8725 from the IETF
- [JSON Web Token Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/JSON_Web_Token_Cheat_Sheet.html), OWASP
- [Crypto](https://nodejs.org/api/crypto.html), Node.js docs

All commands ran with Node.js 26.15, jose 6.3, Express 5.3 and curl 8.5 on Linux.

## Two questions

### Understand

At 12:00, the kitchen gets a token that is good for 15 minutes. At 12:05, the owner changes the role of this user from `staff` to `guest`. At 12:08, the order service stops, and it is back at 12:20. What does the hours service answer at 12:10, at 12:16 and at 12:21, and why?

::: answer
At 12:10 it says 200. The token still says `staff`, the signature fits, and there is time left. The hours service cannot know about 12:05, because nobody tells it.

At 12:16 it says 401, because the time is over. The browser wants a new token, but the order service is down. So nobody gets in.

At 12:21 the browser gets a new token. The order service looks into its table, and writes `guest`. Now the hours service knows the user again, and says 403.

**The nuance:** the 401 at 12:16 does not mean "wrong password". The page should quietly ask for a new token, and not show the login. If it shows the login every 15 minutes, people will ask you for tokens that are good for a whole day.
:::

### Decide

The shop plans three more services. A colleague says: "Two ways to log in are one too many. We take JWT for everything, also for the order service, and make them good for 12 hours. Then nobody must log in again during a shift, and we can delete the table `sessions`." Or the session stays at the order service, and the other services get tokens that are good for 15 minutes. What do you do first, what do you do next, and why?

::: answer
The colleague is right about one thing: one way is simpler than two. So I ask what we lose with it.

First I ask the owner one question: a tablet with a login is gone, how long may this be a problem? With tokens for 12 hours, the answer is "until tonight, in five services". The only way to stop it is a new key, and then everybody is out in the middle of a shift.

So the session stays, because there we can delete one row. The three new services get tokens for 15 minutes. Next I make the change invisible: the page gets a new token by itself, and nobody logs in twice. This is what the colleague really wants.

It costs us one more path, and a page that looks at the time. I can live with that.

**The nuance:** it is not one number for everything. For the hours, 15 minutes are fine. But before somebody pays out money, a service can ask the order service directly, and wait for the answer. Each path may choose how old an answer may be.
:::

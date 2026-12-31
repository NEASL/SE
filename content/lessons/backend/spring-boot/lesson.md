## In short

Spring Boot is a framework for services in Java: you do not call it, it calls you. You write a class and put notes on it, like `@PostMapping("/orders")`, and such a note is an [annotation](term:annotation). At the start, Spring Boot reads all notes and makes the objects, and then it calls your function for each request that fits. You can see it work in the log of the database: write `@Transactional` above a function, and `BEGIN` and `COMMIT` appear around its SQL.

## The problem

Version 3 of the order service has 48 lines of code. 20 of them are in `database.js`, and none of these knows what a drink is:

```js database.js, a part of it
  try {
    await connection.query('BEGIN');
    const result = await work(connection);
    await connection.query('COMMIT');
    return result;
  } catch (error) {
    await connection.query('ROLLBACK').catch(note);
    throw error;
  } finally {
    connection.release();
  }
```

Now the shop wants a second service, for the working hours of the staff. It begins with a copy of these lines. And they are not harmless: without `connection.release()`, the whole service stands still after ten orders. Then there are two copies to repair.

Other things are still missing in both. When a request is wrong, our answer shows the folders of the server to a stranger.

### What people did before

- **Their own glue in every service.** Express brings the requests, and you choose everything else. After five services, there are five ways to end a transaction.
- **A big server for Java, and XML.** First you installed the server. Then a file `web.xml` said which class takes which path, with eight lines for each class.
- **Spring without Boot.** From 2004 on, Spring made the objects and sent `BEGIN` and `COMMIT`. But you had to find all the packages that fit together, and describe your objects in long files.

### Why this was the solution

Spring Boot came in 2014 with two ideas. You ask for one package, and it brings the others in versions that fit. And it looks at what is there, and sets up everything that you did not set up yourself.

This has a price. Many things happen that no line of yours says. When one of them is wrong, you search in code that you never wrote.

Keep this picture in your head:

- **Annotation:** a note on a class or a function. It does nothing by itself, somebody must read it.
- **[Bean](term:bean):** an object that Spring made out of your class. There is one for all guests.
- **Spring Boot:** it reads the notes at the start, makes the beans, and then calls them.

## See it

This is the order service in Java, with six notes for Spring Boot. Take one away, and guess first: does the service still start, and what does a guest get? One of them stops the start. Another one ruins every order, and there is no error anywhere.

## How it works

Your program begins in `main`, like any other in Java. Then it gives the control away:

::drawing start

This is the difference between the two kinds of code from others. **You call a package. A [framework](term:framework) calls you.** Express is a small framework too, but there you still write each step yourself: `app.use`, `app.post`, `app.listen`.

### The packages decide too

In Node.js, a package does nothing until you import it. Here it is enough that it stands in `pom.xml`, the file that is like `package.json`. Spring Boot calls this auto-configuration:

| In `pom.xml` | What happens without a line of code |
|---|---|
| `spring-boot-starter-webmvc` | A web server starts, and turns JSON into objects |
| `spring-boot-starter-jdbc` and `postgresql` | 10 connections to the database, and transactions |
| `spring-boot-starter-security` | Every request without a login gets a 401 |

What you write yourself wins. The normal port is 8080, and one line `server.port=3000` changes it. With `--debug`, the log says what it set up, and why.

### One object for all guests

In Node.js, only one function of ours runs at a time. In Java, each request gets its own [thread](term:thread), up to 200 at once. And all of them use the same `OrderBook`.

So we translated version 1 word by word, with a list in the memory. `orders.length + 1` became `orders.size() + 1`. Then we sent 1,000 orders over 50 connections, three times:

| Service | Different numbers in 1,000 orders |
|---|---|
| Node.js | 1,000, 1,000 and 1,000 |
| Java | 994, 999 and 1,000 |

Two threads can read the same size before one of them adds its order. In the first run, four orders were not even on the list. And the third run looks perfect, which is the worst part: a test with ten orders is nearly always green.

So the rule is: **a bean keeps nothing that changes.** The orders live in the [database](topic:databases). It gives out each number once, and its lock makes the second guest wait.

### One level deeper

`@GetMapping` is read once, for the table of paths. But `@Transactional` must do something before and after your function, each time. How does it get in between?

At the start, Spring writes a second class that extends yours. It has the same functions, with `BEGIN` before and `COMMIT` after. And it gives out an object of this second class. We asked both sides for the class of the `OrderBook`:

```text Output
in OrderBook:       class shop.orders.OrderBook
in OrderController: class shop.orders.OrderBook$$SpringCGLIB$$0
```

So the controller never got your object. It got a [proxy](term:proxy), an object that stands in front of yours and hands the call on. This is what the database writes into its log for one latte:

```text Log of the database, a bit shorter
statement: BEGIN
execute: UPDATE drinks SET cups = cups - 1 WHERE name = $1 ...
execute: INSERT INTO orders (drink, cents) VALUES ($1, $2) ...
execute: COMMIT
```

We took `@Transactional` away and sent the same order. The guest got the same answer, and the first and the last line were gone.

::: guess In a test, you write `new OrderBook(db).take("tea")`. Is there a transaction?
No. `new` makes an object of your own class, so nobody stands in front of it. The annotation is still there, but nobody reads it.

We asked Spring from inside the function, and it said `false`. For a test with a transaction, let Spring make the object, with `@SpringBootTest`.
:::

::: closed Build a very small Spring in 30 lines
An annotation is only a text in the class file. But a program can ask for it. This one finds its functions with a note `@Get`, and calls them. It has no package, and runs with Java 25:

```java Tiny.java
import com.sun.net.httpserver.HttpServer;
import java.lang.annotation.*;

@Retention(RetentionPolicy.RUNTIME)
@interface Get { String value(); }

static class Orders {
  @Get("/orders") public String all() { return "one latte"; }
  @Get("/drinks") public String drinks() { return "latte, tea"; }
  public String secret() { return "no note, so nobody calls me"; }
}

void main() throws Exception {
  var bean = Orders.class.getDeclaredConstructor().newInstance();
  var server = HttpServer.create(new InetSocketAddress(4000), 0);
  for (var function : Orders.class.getDeclaredMethods()) {
    var note = function.getAnnotation(Get.class);
    if (note == null) continue;
    IO.println("GET " + note.value() + " calls " + function.getName() + "()");
    server.createContext(note.value(), request -> {
      try {
        var answer = function.invoke(bean).toString().getBytes();
        request.sendResponseHeaders(200, answer.length);
        request.getResponseBody().write(answer);
      } catch (ReflectiveOperationException error) {
        request.sendResponseHeaders(500, -1);
      }
      request.close();
    });
  }
  server.start();
}
```

Start it with `java Tiny.java`:

```text Output
GET /orders calls all()
GET /drinks calls drinks()
```

`curl http://localhost:4000/orders` shows `one latte`. No line of the program calls `all()` by its name.
:::

## Example

We build version 3 of the order service again, in the folder `order-service-java`. It uses the same database, and the same SQL. This is the class behind `POST /orders`:

```java OrderBook.java, the heart of it
@Service
class OrderBook {
  private final JdbcClient db;

  OrderBook(JdbcClient db) {
    this.db = db;
  }

  @Transactional
  Order take(String drink) {
    int cents = db.sql("""
        UPDATE drinks SET cups = cups - 1
        WHERE name = ? AND cups > 0
        RETURNING cents""")
      .param(drink).query(Integer.class)
      .optional().orElseThrow(SoldOut::new);
    return db.sql("""
        INSERT INTO orders (drink, cents) VALUES (?, ?)
        RETURNING id, drink, cents, at""")
      .params(drink, cents).query(Order.class).single();
  }
}
```

`JdbcClient` sends the SQL, and it comes from Spring. Nobody writes `new OrderBook(...)`: Spring sees what the constructor needs, and hands it in. This is called dependency injection. And when no cup is left, `SoldOut` is thrown, so the proxy sends `ROLLBACK`.

Does the menu page notice the new service? We ran the collection from [Postman](topic:postman) against both, and all three tests are green. Then we also sent wrong requests:

| Request | Node.js | Java |
|---|---|---|
| A latte | 201 | 201, and also `at` |
| No header for JSON | 500 | 415 |
| `DELETE /orders` | 404 | 405 |
| `GET /orders/` | 200 | 404 |
| What an error looks like | HTML | JSON |

In [HTTP and APIs](topic:http-and-apis), we said that nobody notices when we write the service again in Java. That is true for the good requests. But a program that asks for `/orders/`, with a `/` at the end, worked for a year and stops today. **An API is also what it does with a wrong request.**

::: closed Try it in 15 minutes
You need Docker, curl, and a JDK 25 for Java, for example from [Adoptium](https://adoptium.net/). `java -version` shows yours.

**1. Start the database.** This is the one from the lesson about databases:

```bash
docker run -d --name orders-db \
  -e POSTGRES_PASSWORD=only-on-my-laptop \
  -v orders-data:/var/lib/postgresql \
  -p 127.0.0.1:5432:5432 postgres:19
```

**2. Get an empty project.** The website start.spring.io makes one, with the packages that you name. On Linux, `tar` may print some warnings here, and they do no harm:

```bash
curl https://start.spring.io/starter.tgz \
  -d type=maven-project -d javaVersion=25 \
  -d dependencies=web,jdbc,postgresql \
  -d groupId=shop -d artifactId=order-service-java \
  -d name=OrderService -d packageName=shop.orders \
  -d baseDir=order-service-java | tar -xzf -
cd order-service-java
```

**3. Make the tables.** Save this as `schema.sql`:

```sql schema.sql
CREATE TABLE drinks (
  name  text PRIMARY KEY,
  cents integer NOT NULL CHECK (cents > 0),
  cups  integer NOT NULL CHECK (cups >= 0)
);

CREATE TABLE orders (
  id    integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  drink text NOT NULL REFERENCES drinks (name),
  cents integer NOT NULL CHECK (cents > 0),
  at    timestamptz NOT NULL DEFAULT now()
);

INSERT INTO drinks (name, cents, cups) VALUES
  ('espresso', 220, 200), ('cappuccino', 320, 200),
  ('latte', 350, 5000), ('tea', 280, 1);
```

```bash
docker exec -i orders-db psql -U postgres < schema.sql
```

**4. Say where the database is.** Put this into `src/main/resources/application.properties`. The password is not in it:

```text application.properties
server.port=3000
spring.datasource.url=jdbc:postgresql://localhost:5432/postgres
spring.datasource.username=postgres
```

**5. Save two classes** in the folder `src/main/java/shop/orders`. The file with `main` is there already:

```java OrderController.java
package shop.orders;

import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
class OrderController {
  private final OrderBook book;

  OrderController(OrderBook book) {
    this.book = book;
  }

  @GetMapping("/orders")
  List<Order> all() {
    return book.all();
  }

  @PostMapping("/orders")
  @ResponseStatus(HttpStatus.CREATED)
  Order take(@RequestBody NewOrder wish) {
    return book.take(wish.drink());
  }

  @ExceptionHandler(SoldOut.class)
  @ResponseStatus(HttpStatus.CONFLICT)
  Map<String, String> soldOut() {
    return Map.of("error", "Sold out today");
  }
}

record NewOrder(String drink) {}
```

```java OrderBook.java
package shop.orders;

import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class OrderBook {
  private final JdbcClient db;

  OrderBook(JdbcClient db) {
    this.db = db;
  }

  List<Order> all() {
    return db.sql("SELECT id, drink, cents, at FROM orders ORDER BY id")
      .query(Order.class).list();
  }

  @Transactional
  Order take(String drink) {
    int cents = db.sql("""
        UPDATE drinks SET cups = cups - 1
        WHERE name = ? AND cups > 0
        RETURNING cents""")
      .param(drink).query(Integer.class)
      .optional().orElseThrow(SoldOut::new);
    return db.sql("""
        INSERT INTO orders (drink, cents) VALUES (?, ?)
        RETURNING id, drink, cents, at""")
      .params(drink, cents).query(Order.class).single();
  }
}

record Order(int id, String drink, int cents, OffsetDateTime at) {}

class SoldOut extends RuntimeException {}
```

**6. Start it.** The first time takes some minutes, because it downloads all packages. The password comes from the terminal:

```bash
SPRING_DATASOURCE_PASSWORD=only-on-my-laptop \
  ./mvnw spring-boot:run
```

Wait for `Started OrderServiceApplication`. In a second window, order the last tea twice:

```bash
curl --json '{"drink":"tea"}' \
  http://localhost:3000/orders
```

**7. Look at the transaction.** This tells the database to write every line into its log. Then order a latte, and read the end of the log:

```bash
docker exec orders-db psql -U postgres \
  -c "ALTER SYSTEM SET log_statement = 'all'" \
  -c "SELECT pg_reload_conf()"
curl --json '{"drink":"latte"}' \
  http://localhost:3000/orders
docker logs orders-db 2>&1 \
  | grep -v application_name | tail -n 9
```

Take `@Transactional` out, start the service again, and order once more. Which two lines are gone?

**8. Take a note away.** Try the ones from "See it", one at a time. Which one does the compiler find? None of them. It only checks if the Java is right.

**9. Clean up.** Stop the service with `Ctrl+C`. This deletes the container, its data and the folder:

```bash
docker rm -f orders-db
docker volume rm orders-data
docker image rm postgres:19
cd ..
rm -r order-service-java
```
:::

## Common mistakes

### The service does not start, and it wants a bean

You see: `required a bean of type 'shop.orders.OrderBook' that could not be found`
Why: The class has no annotation like `@Service`. Or it is outside of the package of your main class, and Spring does not look there.
Fix: Read which class it needs, and look at both. This error is a good one, because it stops the new version before a guest comes.

### Since the last version, everybody gets a 401

You see: The code of the paths is the same, but no guest can order.
Why: Somebody added `spring-boot-starter-security`. It is there, so it closes every path.
Fix: Write down who may do what, path by path. Do not turn it off for everything, because then the next secret path is open too.

### The password is inside the jar

You see: `unzip -p app.jar BOOT-INF/classes/application.properties` shows `spring.datasource.password` to everybody who has the file.
Why: A jar is a zip file with your whole program. The settings go into it, into Git, and into each image.
Fix: Give the password from outside, in the variable `SPRING_DATASOURCE_PASSWORD`. It wins over the file. An old password that was in Git needs a new one.

### All guests wait for 30 seconds, and then get a 500

You see: `Connection is not available, request timed out after 30000ms (total=10, active=10, idle=0, waiting=1)`
Why: All 10 connections are inside a transaction that waits for something, like a lock or another program.
Fix: Find out what it waits for, and take it out of the transaction. More connections only move the problem to the next busy day.

## Think like a senior

### The annotation guards the door, and not the function

From January on, the service needs a number from the tax tool for each order. In [Databases](topic:databases), we learned to ask first, and to begin the transaction after it. So `take()` asks for the number, and then calls a new function `save()` with `@Transactional`. It reads well, and all tests are green:

::drawing door

`take()` runs inside your real object. When it calls `save()` there, this is a normal call in Java. It never goes back out to the proxy, so nobody sends `BEGIN`.

The same is true for every annotation that works through a proxy. One of them decides who may call a function. We put `@PreAuthorize("hasRole('OWNER')")` on `deleteAll()`. Then we logged in as a member of the staff, who is not the owner:

| The controller calls | The answer | The orders |
|---|---|---|
| `deleteAll()` | 403 | All there |
| `closeDay()`, and this calls `deleteAll()` | 200 | All gone |

No error, no warning, and the right annotation above the right function. So a rule belongs where the call comes in from outside. And the test for it must be a forbidden request, and not a look at the code.

Two more functions have no guard: a `private` one, and a `final` one. The second class cannot replace them.

### The six questions

1. Time and memory. In our test it was ready after 1.9 s, and used about 235 MB after 1,000 orders. Node.js needed 0.1 s and 99 MB. And twice a year there is a new version, with free updates for at least 12 months.
2. For one small service, when nobody in the team knows Java. Or for a program that starts, works for a second, and ends.
3. The 10 connections. 200 threads can wait for them, so one slow neighbour stops all requests. The log says `Connection is not available`.
4. The SQL and the tables stay yours. The annotations are in every class, so leaving a framework means writing the service again. Keep the rules of the shop in plain classes.
5. A package can open or close paths without a line from you. So look at each new one in `pom.xml`, and give passwords from outside.
6. Everybody who looks after the service at night. They need Java, and they must know that an annotation can do the work.

## You and the agent

### What the agent can do

It knows hundreds of annotations, and it writes such a service in minutes. But the code looks right with and without a working transaction. So ask for a proof from outside:

```prompt A task for the agent
Write our order service again with Spring Boot 4.2 and Java 25, in the folder order-service-java.
- Same paths, same database, same SQL as in order-service. Do not change the tables.
- No bean has a field that changes. Everything that must stay is in the database.
- Requests to other programs happen before the transaction, and never inside of it.
- A function with @Transactional or @PreAuthorize is never called from its own class.
- The password comes from the environment. It is in no file.
- For each package in pom.xml, tell me what it does without a line of our code.
Then prove it, and show me the output:
1. Run the same requests against both services, also five wrong ones. List every difference.
2. Let the INSERT fail once. Show me the number of cups before and after.
```

### What you decide

- If the service needs a framework at all. It is worth its price when many services need the same glue.
- Which differences to the old service are fine. An agent sees `404` and `405`, and only you know who asks.
- Who may call which path. No package knows the rules of your shop.
- When you update. A version without updates is a hole that stays open.

### What you check before you accept it

1. **The transaction is real.** Set `log_statement = 'all'`, send one order, and look for `BEGIN` and `COMMIT`.
2. **The mistake goes back.** Let the second SQL fail. The number of cups must be the same as before.
3. **The guard is real.** Log in as somebody who may not do it, and send the request on every way that leads there.
4. **Many at once.** Send 50 orders for 10 cups. There must be 10 orders with 10 different numbers.

## How it connects

### Learn first

- [HTTP and APIs](topic:http-and-apis): It has the same service in Node.js, so you can compare the two line by line.

### Works together with

- [Postman](topic:postman): Its saved requests show if the new service answers like the old one.
- [Databases](topic:databases): `@Transactional` is the function `inOneTransaction` from there, written by somebody else.
- [JWT](topic:jwt): Spring can check a signed token before your function runs.
- [Cloud Foundry](topic:cloud-foundry): You give it the finished jar, and it adds Java and runs it.

## Take it with you

- You call a package, and a framework calls you. Spring Boot reads your annotations at the start, and most missing ones make no error.
- There is one bean for all guests, and up to 200 threads use it at once. So a bean keeps nothing that changes.
- An annotation like `@Transactional` works in the proxy in front of your object. A call from the same class goes past it.

### Sources

- [Auto-configuration](https://docs.spring.io/spring-boot/reference/using/auto-configuration.html), Spring Boot docs
- [Externalized Configuration](https://docs.spring.io/spring-boot/reference/features/external-config.html), Spring Boot docs
- [Using @Transactional](https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/annotations.html), Spring Framework docs
- [Proxying Mechanisms](https://docs.spring.io/spring-framework/reference/core/aop/proxying.html), Spring Framework docs
- [Supported Versions](https://github.com/spring-projects/spring-boot/wiki/Supported-Versions), Spring Boot wiki

All commands ran with Spring Boot 4.2.1, Java 25.0.5, PostgreSQL 19.0, Node.js 26.15 and Docker 29.10 on Linux.

## Two questions

### Understand

A colleague adds two things to `OrderBook`. A field `private int today` counts the orders, and `take()` adds 1 to it. And a new function `takeRound(drinks)` calls `take(drink)` for each drink of a group. `take()` has `@Transactional`, and all tests are green. What can go wrong with each of the two, and why does no test see it?

::: answer
**The count.** There is one `OrderBook` for all guests. Two threads can read the same number, add 1, and write the same result. So in the evening the count is too small. After a restart it is 0.

**The round.** `takeRound()` calls `take()` in its own object, so the call does not go through the proxy. There is no `BEGIN`. When the `INSERT` fails, the cup is gone, and there is no order.

A test sends one order after the other, and nothing fails in the middle of it. So both mistakes stay invisible.

**The nuance:** put `@Transactional` on `takeRound()` too, and both are right again. The call from outside begins one transaction, and every `take()` inside uses the same connection. Now the whole group counts together. And the count needs no field at all: `SELECT count(*)` asks the table.
:::

### Decide

From January on, each order needs a number from the tax tool. The company behind it offers a finished package, but only for Java. A colleague says: "Our service in Java is ready, and the Postman tests are green. Tonight we stop the old one and start the new one. Then we look after one program and not two." You could also let both run next to each other for some weeks, on the same database. What do you do first, what do you do next, and why?

::: answer
The package is a good reason. "The new one is nicer" would not be one, because no guest gets anything from it.

First I let both run, because they keep nothing in memory. The new one only gets the `GET /orders` from the kitchen. A mistake there is cheap, and I can compare the two answers. I also look for clients in the log: who asks for `/orders/`, or sends a request that gets a 4 or a 5?

Next, the new one gets the `POST` too, on a quiet day. The old one stays ready. When something is wrong, it takes the orders again in a second.

This costs memory and care for two programs. On our server with 4 GB, 235 MB more is fine. And after some quiet weeks, I really delete the old one.

**The nuance:** the way back works only while both understand the same tables. With the first change that only the new service knows, it is closed. So nothing in the new service may change the tables by itself. Some Java packages for databases offer exactly that, with one setting.
:::

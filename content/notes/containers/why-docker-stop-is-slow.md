---
title: Why does docker stop take ten seconds?
lesson: docker
---

`docker stop` first asks your app to stop. It sends a [signal](term:signal) with the name SIGTERM. Then it waits up to ten seconds. If the app is still there, Docker ends it by force.

Many small Node.js apps never answer the question. The first [process](term:process) in a container is special for Linux: without its own code for SIGTERM, nothing happens. So Docker always waits the full ten seconds.

The option `--init` puts a tiny helper in front of your app. The helper gets the signal and passes it on:

```bash
docker run -d --init --name orders \
  -p 127.0.0.1:3000:3000 order-service:1
docker stop orders
```

| How our order service starts | Time to stop |
|---|---|
| without `--init` | 10.2 seconds |
| with `--init` | 0.2 seconds |

In real work the app should also listen for SIGTERM itself. Then it can finish the open orders before it stops.

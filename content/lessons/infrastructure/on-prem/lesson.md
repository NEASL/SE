## In short

[On-prem](term:on-prem) means that an app runs on computers in the rooms of the company itself, and not at a provider. The long word is on-premises, and the premises are the house and the ground of a company. So everything below your app is yours too: the disk, the power, and the night when something breaks. Type `df -h` on such a server, and you see one thing that nobody else looks after: how full its disk is.

## The problem

Our server stands in the back room of the shop. It is Friday, 30 April, 07:02, and a guest says: "I cannot order." So you look at the disk:

```bash
df -h --output=size,used,avail,pcent,target /srv
```

```text Output
 Size  Used Avail Use% Mounted on
  40G   40G     0 100% /srv
```

It is full. Since January, a script copies the whole app every night, with its images. Each copy has 290 MB, and nobody deletes the old ones. Number 120 was too much:

```text What the script wrote at 02:04
tar: /srv/copies/2027-04-30.tar.gz: Wrote only 2048 of 10240 bytes
tar: Error is not recoverable: exiting now
```

And the order service? It writes one line into its log for every request. The first line without room was its last one:

```text Output of the order service
Error: ENOSPC: no space left on device, write
```

So the script that should protect the shop has closed it. The error was there at 02:04, and nobody read it. Whose work was that?

### What people did before

- **A computer under a desk.** It is cheap, until somebody pulls its plug to clean the floor.
- **A room with a lock,** with a battery for the power, and a person who looks after it. For a long time, this was the normal way, so it needed no name.
- **A place in a [data centre](term:data-centre).** This is a house made for servers, with power, cooling and guards. You rent the place, and bring your own computer.

### Why this was the solution

Since 2006, you can also rent the computer over the internet, by the hour. This is the [cloud](term:cloud). From then on, the old way needed a name: on-prem.

Many companies still choose it on purpose. Their data never leaves the house, and the app works without the internet. And many servers with the same work every day can cost less than rented ones.

This has a price. You do not only own the computer. You own everything that can happen to it.

Keep this picture in your head:

- **On-prem:** the room, the computer, Linux and the app are all yours.
- **Data centre:** their room, and your computer.
- **Cloud:** their room and their computer. From Linux on, it is yours again.

## See it

Here you choose what breaks, and where the app runs. It begins with the night of 30 April. Guess before you change the place: is this night better in the cloud?

## How it works

1. **An app stands on layers.** Below our code is Linux, then the computer with its disk, and then the room with its power. When one of them stops, everything above it stops too.
2. **Every layer has somebody who looks after it.** This person or company notices a problem, repairs it, and pays for it. "On-prem" says that for all layers, this is you.
3. **A move to the cloud moves the border.** With a rented virtual machine, the provider takes the two lowest layers. Microsoft has a table for this, and it says the same: the system in your VM and all your data stay your work.
4. **Nothing tells you by itself.** A broken disk is a problem for the provider. A full disk is not broken, because it does what it should. So you need your own check.

And what does it cost? These are real prices for one small server, from December 2026. Move the slider, and look at which bar wins:

::drawing year

::: closed Where the numbers come from
All prices are without taxes.

- **In the shop:** the [smallest server of HPE](https://buy.hpe.com/es/es/compute/tower-servers/proliant-microserver/hpe-proliant-microserver-gen11/p/1014826370) begins at 2,195 euros in its shop in Spain, and we use it for five years. It needs about 30 watts, so 263 kWh a year. A small company in the EU pays about 0.29 euros for one kWh.
- **In a data centre:** the same server. A third of a rack costs 100 euros a month at Hetzner, and one kWh with cooling 0.33 euros.
- **In the cloud:** a VM with 4 GB (B2als v2), a disk with 64 GB and an address on the internet. In West Europe, Azure takes 28.75, 4.38 and 3.33 euros a month.
- **Your work:** one hour costs a company 48.20 euros. This is the average for information and communication [in the EU, 2025](https://ec.europa.eu/eurostat/databrowser/view/lc_lci_lev/default/table).
:::

::: simplified
A real plan has more lines: a second server, a battery, and data that leaves the cloud. With many servers, the picture can turn around, because one person looks after a hundred of them. And to order without the internet, the Wi-Fi of the shop must know the way to the server.
:::

### One level deeper

Why can the provider not see that your disk is full? It has your disk, but it sees it only from outside. We made two small disks, each one as a file. The second one gets a copy of 58 MB:

```bash
truncate -s 64M empty.img full.img
mkfs.ext4 -q empty.img
mkfs.ext4 -q -d files full.img
ls -l *.img
```

```text Output, a bit shorter
67108864 empty.img
67108864 full.img
```

From outside, both are the same. Now we ask as Linux does:

```bash
dumpe2fs -h empty.img | grep 'Free blocks'
dumpe2fs -h full.img | grep 'Free blocks'
```

```text Output
Free blocks:              14319
Free blocks:              158
```

A disk is a long row of blocks. The list of the free ones is on the disk itself, and your Linux keeps it. The provider lends you the blocks, and does not read them, because they are your data. So the monitoring at AWS shows how much your VM reads and writes. For the free space, you must install a program inside.

This is the rule under the picture: **who does not look inside cannot help inside.**

::: guess Somebody finds a hole in the Linux kernel. Your app runs in a VM in the cloud. Who must update this kernel?
You. A VM starts its own kernel, as you saw in [VM or container](topic:vm-or-container). So this kernel is above the border, and the provider does not look inside.

The provider updates another kernel, the one under your VM. You notice nothing of that, or only a short pause.

There are also offers where you bring only a container. Then the kernel is below the border, and it is not your work any more. [Managed stack applications](topic:managed-stack) moves the border up, layer by layer.
:::

## Example

We repair this night in three steps. **First, we make room.** The names of the copies begin with the day, so the oldest ones come first. The first line only shows what the second one will delete:

```bash
cd /srv/copies
ls | head -n -14
ls | head -n -14 | xargs rm
```

The newest 14 copies stay, and `df` says 25%. Then we start the service again. Its list is empty: the orders were only in the memory, and [Databases](topic:databases) will change that.

**Second, the rule moves into the script.** Now it deletes the old copies itself, every night. And it sends each new copy to a computer in another house.

**Third, two checks.** [cron](term:cron) starts this one every ten minutes:

```bash check.sh
#!/bin/sh
used=$(df -P /srv | awk 'NR == 2 { print $5 + 0 }')
if [ "$used" -ge 80 ]; then
  echo "The disk of the shop is $used% full"
fi
```

It says nothing on a good day. At 80%, there are still some weeks left. But this check lives on the server. When the server is gone, it is silent too, and silence looks like good news. So the second check runs on another computer, and asks like a guest:

```bash
curl --fail --silent --max-time 5 \
  https://coffee.example/orders > /dev/null \
  || echo "No answer from the shop"
```

Both only print a line. The last step is a program that sends this line to a phone. And the most important choice is a person: whose phone?

::: closed Try it in 15 minutes
You need Docker. It gives you a disk that is so small that you can fill it.

**1. Start a computer with a disk of 10 MB.** The folder `/shop` is this disk:

```bash
docker run --rm -it --tmpfs /shop:size=10m alpine
```

**2. Fill it.** You are inside the container now. `/dev/zero` is a file that never ends, so this copy can only fail:

```bash
df -h /shop
cat /dev/zero > /shop/copy
```

**3. Take an order.** Guess first: is there a file after this?

```bash
echo "09:13 tea" > /shop/orders.txt
ls -l /shop
```

There is a file, and it has 0 bytes. The name of the order arrived, and the order did not. So a full disk does not only stop programs. It can also leave half of the data.

**4. Repair it.** Then take the order again, and leave the container:

```bash
rm /shop/copy
echo "09:14 tea" > /shop/orders.txt
cat /shop/orders.txt
exit
```

**5. Look at your own computer.** Type `df -h`. Which disk is the fullest one, and who would notice it at 100%?

**6. Clean up.**

```bash
docker image rm alpine
```
:::

## Common mistakes

### The copies are on the same disk

You see: 14 good copies in `/srv/copies`. Then the disk breaks, and there are no orders and no copies.
Why: This copy helps after a wrong `rm`. It does not help after a broken disk, a fire or a thief.
Fix: A real [backup](term:backup) is on another computer, in another house. Bring one back every few months, because a copy that nobody tried is only a hope.

### I deleted the big file, and the disk is still full

You see: `df` says that 30 GB are used, but `du -sh /srv` finds only 9.1 GB.
Why: A program still has the file open. Its name is gone, but the kernel keeps the blocks until the program closes it.
Fix: `lsof +L1` shows the program. Start it again, and the room is back.

### In the cloud, somebody else looks after it

You see: The VM had no update for a year. Everybody thought that this is the work of the provider.
Why: The provider looks after the computer under the VM, and not after the Linux in it.
Fix: Write down the layers, and one name next to each. A layer without a name is the next bad night.

### It is in our house, so nobody can reach it

You see: The log shows somebody who tries passwords, again and again. But the server stands in our back room.
Why: Guests order over the internet, so there is a way in, like for every server in the cloud. The door stops only people who walk.
Fix: Do the same updates as in the cloud, and open only the port that you need. And encrypt the disk, because a thief can carry it away.

## Think like a senior

### The best place can be the one that fails together with the shop

"The cloud is never down" and "our own server is safer" both miss one question. When this thing fails, does anybody still need the app?

| What fails | App in the shop | App in the cloud |
|---|---|---|
| The power of the shop, so there is no coffee | It stops, and nobody needs it | It works, and nobody needs it |
| The line of the shop, but there is coffee | The tables can still order | No table can order |
| The provider | Works | Stops |
| Water runs into the back room | Everything is gone, also the data | Works, and the data is safe |

So first ask what must work at the same time, and put these things in one place. An app for the tables belongs near the tables. For the backup, it is the opposite: it must never fail together with the shop, so it belongs far away.

This means that "on-prem or cloud" is not one choice for the whole company. It is a choice for each part.

### The six questions

1. About 510 euros a year for the machine and its power, and one hour of work a month costs more than that. The server is also paid before the first order.
2. When nobody has the time to look after it. Or when you need ten servers in December, and one in January.
3. What fills up slowly, like the disk. Let the check ring at 80%, because at 100% it is too late.
4. A VM goes back after an hour. A server that you bought stays. The app in its container moves in a day, and the data takes longer.
5. Whoever can touch the server can take the disk. In the cloud, the way in is an account. Whoever has its password can delete everything, from anywhere.
6. The person with the phone. Agree on who it is, on which nights, and who is next.

## You and the agent

### What the agent can do

It can read a whole server in minutes, and find what grows. But no phone rings next to it, and it does not know who has the key of the back room. So let it look first, and change nothing:

```prompt A task for the agent
Our order service runs on one server in the back room of a coffee shop.
Only read. Do not change or delete anything.
1. What is on the disk, and what grows every day? Show me the output of df and du.
2. On which day will the disk be full? Show me how you worked it out.
3. Which copies of our data exist, and on which computer is each one?
4. For each layer (room, computer, Linux, app, data): who would notice a problem today, and how?
Write "measured" or "guessed" next to each number.
Then suggest the smallest change that tells us about a full disk one week before.
```

### What you decide

- What must work without the internet, and which data may never leave the house.
- Whose phone rings, and when. A shop that is closed at night can wait until 06:00.
- How much may get lost. With one copy each night, it is one day of orders.
- Which layers you give away. You also give away a part of the control.

### What you check before you accept it

1. **Does the check ring?** Fill the disk on purpose, with `fallocate -l 24G /srv/test`. Then delete this file.
2. **Does the backup work?** Bring it back on another computer, and count the orders in it.
3. **What does the script delete?** Read the names first. A rule that keeps 14 copies must not see another folder.
4. **Does every layer have a name?** Ask this person if they know it.

## How it connects

### Learn first

- [VM or container](topic:vm-or-container): A server holds many programs, and both walls stand on its kernel.

### Works together with

- [Kubernetes](topic:kubernetes): A cluster can run on your own servers or in a cloud.

### Comes after

- [Managed stack applications](topic:managed-stack): It moves the border between you and others through all the layers.

## Take it with you

- On-prem means that every layer below your app is yours: Linux, the computer, the room and the night.
- The cloud takes the lowest layers. A full disk, an old kernel and lost data stay your work.
- First ask who notices it and who repairs it. Then compare the prices, together with the hours.

### Sources

- [Shared responsibility in the cloud](https://learn.microsoft.com/en-us/azure/security/fundamentals/shared-responsibility), Microsoft
- [Metrics collected by the CloudWatch agent](https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/metrics-collected-by-CloudWatch-agent.html), AWS docs
- [Linux virtual machines pricing](https://azure.microsoft.com/en-us/pricing/details/virtual-machines/linux/), Microsoft Azure
- [Colocation](https://www.hetzner.com/colocation), Hetzner
- [Electricity prices for non-household consumers](https://ec.europa.eu/eurostat/databrowser/view/nrg_pc_205/default/table), Eurostat

We filled a real disk of 40 GB on Ubuntu 24.04, with Node.js 26.15 and Docker 29.10. The prices are from 29 December 2026.

## Two questions

### Understand

The order service moves from the back room into a VM in the cloud, and not one line of it changes. Three things can happen: the disk is full, the disk breaks, or Linux needs an update. Which of them is now the work of somebody else? And why does the provider not call you about the other two?

::: answer
Only the broken disk. The computer and its disk are below the border, so the provider looks after them, and I will not even notice it.

The full disk and the update stay my work. Both are above the border, inside my VM. The provider lends me blocks and a processor, and does not look at what I do with them. From outside, a full disk looks like an empty one.

**The nuance:** the move can even make it worse. In the back room, everybody knew that the server is our work. In the cloud, everybody thinks that somebody else does it. So write a name next to each layer on the day of the move.
:::

### Decide

The server in the back room is five years old, and its guarantee ends. A colleague says: "Let us go into the cloud. It costs 438 euros a year, and we never have a full disk again." The owner of the shop says: "I buy a new one for 2,195 euros, and then we have peace for five years." Last year, the line of the shop was cut twice, each time for some hours. What do you do first, what do you do next, and why?

::: answer
Both of them promise peace, and no place gives us that. The full disk comes back in the cloud too. And a new server also needs updates, copies and somebody who looks at it.

So first I do what helps in both places. Old copies go away by a rule, a backup goes to another house, and a check from outside rings on a phone. This takes one afternoon.

Next I ask what must work when the line is cut. Our guests sit at the tables, and paper is enough for two bad mornings in a year. So I take the VM. When a disk breaks, nobody of us drives around with a new one. And if I am wrong, we can leave after a month.

**The nuance:** with a shop that takes 500 orders in a morning, I would decide the other way. Then two mornings without orders cost more than the server. So the numbers of the shop decide, and not the word "cloud".
:::

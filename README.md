# Hot Dog Clicker 2: Electric Boogaloo

The official sequel to hot dog clicker.

This game is like hot dog clicker, but it will fuck with your mind a lot more.
I have added the multiverse to hot dog clicker in this sequel. Enjoy.

## Premise

This game is like playing multiple instances of hot dog clicker at once.

You start with one instance, and every time you save you step forward in time.

When you step forward in time, you earn the passive income of the last step for
however much time you were on that step (this is a game design choice to force
progression).

Unlike the original hot dog clicker, you can choose to store saves locally or
in the cloud. If you opt to store them locally, there are no limits on how many
steps in time, timelines, or multiverses you have. Otherwise, each timeline can
have up to 250 steps in time, each multiverse can contain 50 timelines, and you
can have up to 50 multiverses (this totals to a maximum of 625000 instances).

At any point, you can create a new timeline by forking a specific step, at a
cost. The last step in a timeline is the 'present' for that timeline.

You can purge any timeline at any time, and get some of the money back of its
net worth. Forks created from steps in that timeline are moved to a new
multiverse.

Like the first game, you are scored based off of a net worth. Your net worth is
calculated by summing the net worths of each world. Each world's net worth is
the sum of each timeline's net worth, and each timeline's net worth is the
weighted sum of all of its time steps (where the weight is `2^-d`, where d is
a step's distance from the present step in its timeline). Each step's net worth
is the net worth accumulated in the instance.

## Development Progress

### Frontend

- Panning navigation (no multitouch, needs refining)
- View switching
- Non-functional stats view
- Functional multiverses, timelines, and instance views
- Linear step continuation via save

And this is what I am focusing on currently:

- Progress indicators or even a feed (e.g. a little popup showing how much passive income was just made, etc.)
- Offline saving system

And in the near future:

- Titlescreen

### Backend

- Fuck all

---

If I had to guess, a playable version will probably be available maybe a bit
before christmas, but expect it to be very heavily stripped down.

# Hot Dog Clicker 2: Electric Boogaloo

The official sequel to hot dog clicker.

This game is like hot dog clicker, but it will fuck with your mind a lot more.
I have added the multiverse to hot dog clicker in this sequel. Enjoy.

## Premise

This game is like playing multiple instances of hot dog clicker at once.

You start with one instance, and every time you buy or sell something you step
forward in time.

When you step forward in time, you earnt the passive income of the last step for
however much time you were on that step (this is a game design choice to force
progression).

Each timeline stores a progression of up to 30 steps in time. You can delete
a step in time at any point, and if when you progress the oldest one is deleted
automatically if you have reached 30. If a step in time that has been forked is
deleted, the fork will be changed to originate from the previous step.

At any point, you can create a new timeline by forking a specific step, at a
cost. You can have up to 30 individual timelines. The last step in a timeline is
the 'present' for that timeline.

You can purge any timeline at any time, and get some of the money back of its
net worth. If the timeline is forked, its forks will become part of a new
'world'

Like the first game, you are scored based off of a net worth. Your net worth is
calculated by summing the net worths of each world. Each world's net worth is
the sum of each timeline's net worth, and each timeline's net worth is the
weighted sum of all of its time steps (where the weight is `2^-d`, where d is
a step's distance from the present step). Each step's net worth is the net worth
accumulated in the instance.



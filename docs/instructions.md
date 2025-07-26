We are now going to work on this part of the script. We will create motion canvas animations for it. 


SCRIPT

The second drawback of Radix Sort is that it only works for integers. In contrast, comparison-based algorithms like Quicksort, Mergesort, etc. are much more flexible. They don’t care if you’re sorting integers, floats, strings, or even arbitrary objects. They work by comparing two elements at a time, so if you have a function that can tell you which of two given elements is smaller, you’re good to go. 

Radix Sort is more picky. It relies on the assumption that we’re sorting unsigned integers. If you want to sort, say, floating-point numbers, you can’t use radixsort. 

Or can you? 

[Vsauce moment]


ANIMATION

First, Radixsort/Mergesort floats to the middle from the right. It's on two lines. Then, four texts start floating from the right to left, slightly above. There is an "orbit" around R/Msort text -- once each text is directly above, it starts circling around it in counterclockwise order. first texts ends up at 3 hours, second at 6 hours, third at 9 hours, the last ends up at 12 (so no circling for that one). 

More detailed: the text first arrives above. Then it gets green checkmark next to it. Then it starts circling. 

Texts:
1 - integers
2 - floats
3 - strings
4 - objects

Each of the four texts also has an example below it - like 42, 3.14, "Hi" and maybe {x: 5}. 

Then, we start doing the same animation as before, but this times, once floats arrive, we put a red cross next to them instead of checkmark. Then, the text goes left outside of the screen, as if we want to discard it. But then it goes back from left to the place where it got the red cross. 

More details: When a text starts circling, the new one arrives from the right. Both finish their trajectory at the same time. It's like in baseball, each "circle" is rotation 90 degrees. 

There's a bug now that when text starts circling, it starts a trajectory a bit above its current position. Another bug: the checkmark is over the text, it should not be interfering with the text and be to the right bottom. It should also be a bit larger. 

The part after that is seriously bugged now. There should no longer be any Q/Msort, instead there is "Radixsort" in the center. Also only integers and floats arrive at the screen, no strings. 

Also, put a round rectangle around Q/Msort & Radixsort to distinguish them. 


Fix this: 

The border around main text in the middle is bugged, has wrong size. "as in baseball" means that each time, each text turns by 90 degrees, so the first text rotates three times. The radius of rotation is too small, compute it based on the size of the text in the middle. When floats go left in the end, the cross goes with it and integers take just 90 degree rotation. 


-------------------------------------------------------------------------


Float trick
Surprisingly, Radix Sort works not only for integers, but also floating point numbers, so we can actually use it in many practical scenarios. To see why, we need to understand one super important concept. 

[head]

When you look into computer memory, you see only a bunch of zeros and ones. It is always up to us, programmers, how we interpret them.

[objeví se bit stringy]

Bit strings can be interpreted as a bunch of integers written in binary. 

[objeví se první lupa, pod ní jsou to čísla]

But, using different lenses, we may see a bunch of floating-point numbers. The choice is ours.

[objeví se druhá lupa (asi jiná barva?), pod ní to jsou floaty]


ANIMATIONS:

Bunch of six-bit strings are travelling right-to-left, matrix-style. 

Then, a blue lens start travelling kind of semirandomly around the screen. Behind the lens, we see integers instead of bit strings. Use filter to do that. I.e., there are two screens, one with bit strings and one with ints, and we seen the screen with ints behind the lens. Each integer is just what the bit string says if we implement it as unsigned binary number from 0 to 2^6 - 1. 

DETAILS/DEBUG:

It should be a long animation - bit strings are travelling right-to-left with constant speed. Each second, you generate perhaps 3 strings in total. Behind the glass, we should see the integers, not bit strings. 

There should be no bits visible behind the glass, just integers. Also, the default movement logic is that it starts slower and ends slower. But I want constant speed throughout the animation. All bit strings are created to the right of the screen and hence not visible at time of creation. 

The vertical spread of the strings should be over the whole screen. 

DEBUG:

the strings currently finish their movement and are still visible. Push the endpoint a bit to the left. Behind looking glass, we see empty background. It should be bluish instead (normal background + 20% opacity blue). Also, behind the glass, we currently see bit strings. But only the ints should be visible. 

The magnifying glass appears only after the animation is running for a few seconds. It moves perhaps once every 1 second to a new random location - the movement also takes one second (so 1 second move, 1 second stay). The strings appear semirandomly -- split the screen into appropriate number of lines; if a string appears on a line, the next 3 are not from that line. 


DEBUG:

Make the animation last perhaps 30s. First half, there's a blue lens. Then they go away and the second half there's red lens - behind red lens, we see bit strings interpreted as floats. encode it like this: 0.B2B3B4B5 * 2^-{B0B1}; write it in standard decimal notation. 

When the three small rectangles, at appropriate positions, we also write "sign", "mantissa", "exponent". Then, we erase this text and after that we darken the main box. 

CHANGE OF PLAN:
Instead of matrix-style animation where bit go continuously from right to left, make it just initially arrive to random places at the screen. Then, when the lens are moving, the bit strings stay where they are. 

The bit strings should not overlap. When you sample a position and the y coordinate is the same and x coordinate similar as some other position, just resample.     

First, all the strings arrive (from the right, they travel only in the x direction), only then the lens appear and start moving. There will be about 20 bit strings. 

Make the sampling even less "random" and more uniform -- always sample say three strings and pick the one with furthest closest bit-string. (I mean three strings out of those that are not colliding with existing string position - collision = the same y and similar x)

The y positions should not be entirely random -- split the y-space into ~12 lines and keep bit strings aligned to those lines. 

-------------------------------------------------------------------------


So, let’s talk a bit more about the floating point format. When we write down real numbers, we sometimes use scientific notation, where we first write the sign, then the mantissa, and then the exponent. The IEEE 754 floating-point standard defines how to store all this information in a single block of bits. 

[zobrazí se číslo, pod ním obdélníček a šipky to na sebe mapují]


[fotka kahana]

I won’t explain all the details of this standard. It makes a lot of seemingly arbitrary decisions, like that we should first store the sign, then the exponent, and only then the mantissa. Also, the mantissa is stored in a nonstandard, so-called biased format. When I first heard about all this, these details seemed unimportant, and I quickly forgot them. But little did I know. 


ANIMATIONS: Continue with the scene floatFormatScene. 32 boxes next to each other arrive from the right, roughly in 2/3 of the screen vertically (on the top, we have the scientific notation box). They are logically split into three groups of size 1, 8, 23. after they arrive, we separate the three parts with a small space, below each part we add a brace and below the brace we add texts "1 bit" "8 bits" "23 bits". Use utilities_moving for that. Then the braces and texts disappear. 

When the boxes appear, they have some neutral greyish color. Later on, they will assume the respective colors of what's stored there - green, red, yellow in this order. 


Next, create a duplicate box for the green box around "+". The box is shifted to the sign-bit box. On the way it changes proportions so that when it arrives, it looks like the sign-bit box, except for the color and that it has bit "0" inside. 

Next, we do the same for "1" in the exponent. The box gets transformed into 8 bit-boxes that are red and have bits "10000000" inside them. 

Finally, do the same for the manissa and bits "10010010000111111011011". 

Then, write "biased format" below the red boxes. Finally, create two arrows that point from the top red box to the bottom red box and from the top yellow box to the bottom yellow box. 

ANIMATIONS

Lets create a new animation for the biased format. 

There will be a square in the middle of the screen with a bit different background (see other animations for a good color). This square generally has space for two columns - the left columns has 8-bit bit strings and the right squares has numbers from -126 to 127.

First, all numbers are shown - 0 is in the middle. Then, we show three vertical dots below the square (x position is the position of the number column) and below them "-126". Wait a bit, and the analogous thing for "127" above. Wait a bit and hide both. 

Write "Standard format". After it is written, we first show all bit strings from 0 to 127 at once. Then we rotate until 127 is in the middle. Then we again show all strings from -126 to -1 at once. Then again rotate until 0 is in the middle again. 

Then, change "standard format" to "Biased format" and erase all bit strings. Shift all numbers so that -126 is at the very bottom. Then show "00000000" for it. Then show "00000001" for the next number. Then show all the rest. Then iterate all the way up to 127. 

DEBUG: add cyclicity: after you add numbers from 0 to 127 and go to 127, wait a bit. Then , the numbers -126 up to 127 appear above 127. Then wait a bit and add bit strings to all of them. Then, scroll up (-126, -125, ...) up to 0 being in the middle. 

also: the last animation should finish with 127 at the top, it now finishes sooner. 

-------------------------------------------------------------------------


[head]

Let me show you something: take two positive real numbers such that the left number is smaller than the right one. Let’s store them using the floating point format – so 32 bits for each. Now, let’s use our integer looking glass and see the bit strings as integers. Although the new numbers look very different from the original two, it is still true that the left integer is smaller than the right one. 

[ukázka pro e < pi 
je tam float lupa a uvnitř ní e a pi
odjede float lupa a vidíme bity
přijede int lupa a vidíme inty 
dát mezery mezi číslice]

The float format was designed so that this is always the case for positive numbers. 
This is the beauty of the float format. In fact, one of its architects, William Kahan, later got Turing Award for his work on floating point arithmetic. 


ANIMATION: 

lets do this animation as continuation of floatFormatscene. 

First, we erase everything in that scene except of the 32 bit-blocks. Make them all gray. Then, a new 32-bit-blocks arrive above them. 

Then, a big red lens (see bitLensScene) arrive from the left -- behind them, the 32-bit block is no longer gray, but the 1-8-23 blocks get their respective colors again. Moreover, above the lower block and below the upper block we write down the floating point number represented by those 32 bits (in the lower number, its 10pi). We write a big "<" sign in between since the above number is smaller than the number below. 

Then, the red lens go away to the right - behind them we again see plain 32 gray bit-blocks. Then, blue lens arrive from the left. We now interpret the numbers as integers. again we write those integers and write "<" in between. 

DEBUG - when I said the bit-blocks are gray, I meant they look like at the very beginning of the animation, so actually there's no background. But they retain gray border and gray number written inside. 

wtf is the lens? Refactor so that you can port the lens functionality from lensDemo etc. to this code seemlessly. 

The two numbers written in scientific notation should be closer together than the bitstrings, not further. The "<" should be rotated 90 degrees. When the red lens go out, they should go fully outside the screen. the lenses should be large enough to cover most of the screen. 

Also the old 32 bit blocks should "snap together" at the beginning when they lose their color. Meaning that the two gaps between the three superblocks are no longer there. 

Remember, the lens functionality is that behind the lens we see something different than outside the lens! Now the lens simply block the view and you do the change outside of them. No! Outside of the lens, we see just boring 32 bits. Only inside the lens we color them. 

Only after the red lens appear, we wait a bit and then show the two floating point numbers represented by the bits. Both numbers have the same distance from respective block of bits. 

-------------------------------------------------------
[head]

Why is this so important? Because if you want to sort n positive floating-point numbers, you can simply run the same Radix Sort algorithm used for integers. There is literally zero computing work to be done. As long as you can convince your compiler that your float array is actually an integer array, the same algorithm works. 

[head]
[možná v C++ píšeme reinterpret_cast a do komentáře 🔥🐷🔥🐷🔥🐷]

ANIMATION: 

Create a short scene that shows implementation of radix_sort_floats() using reinterpret_cast. 

-------------------------------------------------------

IMPORTANT CHANGE. 

I want to use 8-bit floats throughout all animations. Those have 1 sign bit, 4 exponent bits, 3 mantissa bits. 

in bitLensScene, lets use this format instead of the adhoc 6-bit format. We also use signed chars instead of unsigned chars. Also, adjust constants slightly so that no two strings with the same y are close to each other on the x axis. Also, make sure that at least one of the "random" bit strings is the all-zero bit string. Also, use a variant of 8-bit minifloat without NaNs and infinities. 

in floatFormatScene, the two examples are not 10pi and e, but two numbers that fit into 8-bit floating point - they are specified at the top of the file as two 8-bit sequences that are later used to compute mantissa in decimal and so on. 

Bug: currently, at the beginning of floatFormatScene, we have 208.000 (good) and then "+0.0.625 x 2^7" (notice two dots). Remember, if the number we store is 1.010101 x 2^5, we store only 010101 in mantissa. 

in later part of the scene, have the two strings be in left-right opposition instead of bottom-up (and change the positions of other things analogously, e.g. < is no longer rotated. )

in floatFormatScene, the integer/float assigned to the left/right bit-string should appear with 0 y-coordinate. The "<" too. 


Debug: currently, the older 8-bit string goes right, it should go left instead. 



We will cahnge biasedFormatScene substantially. We will have all possible exponents -7, -6, ..., 7, 8 written down left-right across the screen vertically in the middle. Below these 16 numbers we have 16 bit strings 0000, ..., 1111 written. These strings are slightly rotated so as we read, the next bits continue not just to the right, but also down. The angle is a parameter. For those 16 bit-strings, we implement "cyclical rotation". We have a function that does "one move" in clockwise or counterclockwise order. This function moves each bit string one to the left or to the right, while one string goes beyond one edge of the screen and shows up from the other edge. 

in biasedFormatScene, the numbers -7 to 8 are initially written with a small delay. The angle of bits is 30 degrees. At the beginning, the bit string 0000 is below 0. We have heading "Standard representation". Then, we change to "Biased representation" and rotate 0000 left 7 times until it ends up below -7. The 0000 string is highlighted by having rounded rec behind it (we have custom rectangles for that). Make the cyclicyl shift function also support shift by more than 1 (we will use shift by 7). Currently theres a bug that the element that should go outside and the come from the other side actually goes to the location via straight line. 

in biasedFormatScene, the numbers -7 to 8 are initially written ONE AFTER EACH OTHER, with a small delay. there is no heading at first. Then we add bit strings and only then write "standard representation". 

in biasedFormatScene, make all numbers a bit larger. Also dont show the text starting with "IEEE". Also, implement the cyclical shift like this: Instead of 16 bit strings, write 32 of them, the next 16 = the first 16. The next 16 are to the right of the canvas and can't be seen. The animation simply shifts all 32 bit strings the same amount. At the beginning, 0000 is under "0", at the end it's under "-7". 

-------------------------------------------------------


Frankly, I am mentioning this hack mostly to drive the comment section for this video – you either love it or hate it, there is nothing in between. So radixsort does work both for integers and floats, but there is no similar cute trick that’d allow us to use it to sort strings or even general objects implementing a comparison function. 

[na “sort strings” dát poznámku pod čarou (you can sort strings, but it will be less efficient)]

[head]

Outro
So, if there is one thing to take from this video, it’s probably this:

[hlava]

[I think bubblesort is not the way to go]

Ok, but the second thing is that if you understand your problem well, you can often solve it much faster than by using the standard approach. 

That’s not because people who wrote standard libraries were dumb, but they had to juggle many more constraints - the standard libraries are often very generic and support functionality you don’t need, and that trades off with speed. 

There are many more examples of this that I’ve encountered. Take hash tables in C++, an incredibly important and fast data structure. Yet, there are slightly less general hash tables that are 5 times faster than the standard implementation.

Or take data structures used in routers to handle IP addresses. They implement the map data structure using a so-called radix tree. Those trees are quite analogous to radix sort - they can only store integers, but are incredibly fast, perhaps 10 times faster on relevant data. This is really important in backbone routers that get hundreds of millions of requests per second.

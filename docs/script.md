

beta prezentace:

https://docs.google.com/presentation/d/1Lh-TxQRup91x9-9hF6U30zqR253sFskPozNYTicglVI/edit?usp=sharing



Thumbnail nápad: 

Zjednodušená varianta tohohle a vedle toho Obama co ukazuje palec nahoru nebo dělá nějaký ksichtík (překvapený / happy / …)


The hidden beauty of radixsort
How fast can you sort? 
The most based sorting algorithm

You arrive at your first programming interview, nerves running high. After some small talk, the interviewer drops the first question:

[^hlava]

https://www.youtube.com/watch?v=koMpGeZpu4Q&ab_channel=DanSiroker
[Schmidt: How would you sort 10^6 32-bit integers?] 

Alright, no need to panic. Let’s start by ruling out a few algorithms…

[Obama: I think bubblesort would be the wrong way to go]

Exactly. Algorithms that run in quadratic time—like Insertion Sort, Selection Sort, or Bubble Sort—just don’t cut it for a million numbers. That’s why, in practice, we rely on near-linear-time algorithms like Quicksort or Mergesort.

[hlava]

But can we go even faster? Yes – we can solve this problem about six[TODO] times faster than the standard algorithms! How? Using a really neat algorithm called Radix Sort that I’ll explain in this video.

[✂️mix of the best animations of radix sort]

Surprisingly, it’s also probably the oldest efficient sorting algorithm – it was implemented way before first general computers. We will in fact see how to implement it on this 60-year-old machine. 

[hlava]
[✂️sestřih z muzea, vlog-like záběry]

As always, there’s much more we want to tell you, including my favorite hack with binary numbers, and explaining why Internet is so fast. So even if you’ve seen Radixsort before, you might wanna stick around for the other stuff.

[mix of the best animations]

This video was sponsored by 80000 hours. More about them at the end. 

[polylogo]

Bucketsort
So, what is the fastest way to sort a million 32-bit integers? 

[head]

Let’s start with a simpler scenario—sorting a million numbers where each number is between 0 and 9. I know this example is a bit silly, but bear with me. 

[přijedou čísla na obrazovku
nebo: dlouhý seznam, udělám zoom
]

In that case, the fastest approach is an algorithm called Bucketsort. Here’s the idea: we create 10 empty buckets, one for each possible digit. 

[přijedou buckets, začneme dělat algoritmus, zvuky nasávání + vysávání]

Then, we iterate through our input. Every time we see a number k, we drop it into the k-th bucket, like this. 

[čísla se postupně nasávají a padají do bucketů]

After we finish reading all the numbers, we just iterate through the buckets from left to right. And that’s how we get the final sorted sequence.

[procházíme buckets, padají z nich čísla]

Here’s our implementation in Python. What’s its time complexity? Well, we touch every input number twice – once to put it in a bucket, and once when we merge all buckets together. We also have to touch each bucket at least once, even if it ends up empty. So, if there are n numbers and d buckets, it takes time linear in both n and d. In our example, the numbers were between 0 and 9, so d was equal to 10, but if we wanted to support, say, arbitrary 32-bit numbers, we’d need 2^32 buckets.

[ukážeme zdroják, O(n + d)]

Here’s how this translates into practical performance. Our example worked only for numbers between 0 and 9, but in practice we need our algorithm to work with much larger numbers. We ran Bucketsort on a million b-bit numbers, meaning that our Bucketsort had not 10, but 2^b buckets. We did this for various values of b. You can see that for 8-bit and 16-bit numbers, handling the buckets is basically negligible, so the running time is essentially O(n). 

[reveal the table]

Bucketsort is crazy fast in that regime—maybe fifty times faster than Quicksort on our machine. 

[head]

But for 32-bit numbers, which we actually care about, it tanks hard, because iterating through all those buckets dominates the cost. Even creating the buckets means that our C++ implementation needed something like 16GB of memory, which is huge.

[tabulka]

Radix Sort First Attempt
When I look at that table, it feels like we’re so close, yet so far away from the solution. Clearly, bucket sort is horrible for 32-bit integers. But it’s so blazingly fast for 16-bit integers! Shouldn’t there be some kind of solution that sorts the numbers using two bucket sorts? Somehow, I would like to split each number into two 16-bit parts, run bucket sort on the left part, on the right part, and combine them to the final solution. 

[mostly head, profit joke, potentially dog joke]

This is pretty much what radix sort does, but no spoilers yet - let’s see how we can come up with the algorithm ourselves. 

[head]

Let’s first simplify our problem by imagining we have numbers from 0 to 99 instead of 32-bit integers. Our plan is to do two Bucketsorts, because each number has two digits. 

[zjeví se posloupnost]

The left digit is literally more significant, so let’s try sorting by that using bucketsort. 

[zvýrazní se left digit]

So, we first create ten buckets. Then, we iterate over our numbers and put each number in a bucket based on its left digit. After that is done, we go over all buckets and merge their contents into output. 
[animation of bucketsort by left digit]

This looks pretty good, we are clearly making some progress! In the output, everything that starts with 0 is grouped together, then everything starting with 1, and so on.

[animation, groupneme ty se stejnou první digit]

The problem is that we still need to sort the numbers inside each group.

Unfortunately, that’s harder than it looks. For example, let’s see what happens if we try sorting each group using a separate bucketsort algorithm. 

[začneme sortit grupy od 0, pak 1, možná 2. čísla z posloupnosti zůstávají nahoře, outputy se concatenují dole]

The problem is that each of the 10 groups now needs 10 buckets, even if most of them end up empty — so 100 buckets in total. And if we push this idea to 32-bit numbers, we’d have 2^16 groups, each sorted with 2^16 buckets. We’re back to the problem of iterating over billions of buckets.

[pokračuje předchozí animace + napíše se 2¹⁶·2¹⁶ = 2³²]

We need a better plan. The ingenious idea behind radixsort is that instead of sorting the smaller groups afterwards, we sort them beforehand. And if we do that, we’ll see that a single bucket sort call is enough, we don’t need one for each group.

[head]

Bucket sort is stable
What do I mean by that? Well, Bucketsort is a so-called stable sort. That means if several elements share the same value, their order after sorting is the same as it was originally. In our case, look at our Bucketsort by the left digit, and focus on numbers starting with 7. They happen to be in sorted order already in our input. You can see how that original order is preserved inside each bucket, so the numbers also end up sorted in the final output.

[zkopírujeme vstup bucket sortu abychom měli na paměti to co jsme dávali na vstup. Pustíme bucketsort, zvýrazníme různýma barvama čísla začínající sedmičkou. Pak ukážeme šipky od vstupu na výstup]



But this is really interesting! Imagine that we achieved that not only numbers starting with 2, but each group of numbers starting with zero, one, two, and so on was already in the correct order on the input. Then, we would be done – feeding this input into our bucketsort by the left digit would produce the sorted output!

[vezmeme postupně skupiny ze vstupu a výstupu a zpermutujeme je stejným způsobem, aby bylo jasný že změna na vstupu povede k dané změně výstupu]


Radix Sort Second Attempt
Radixsort solves this in the most elegant way possible – it starts by running bucketsort for the less significant digit. This seems like a weird idea at first glance, but look what happens to numbers starting with the same digit. Let’s highlight the sixty-somethings here.

[vyznačí se čísla začínající šestkou, začne se pouštět bucketsort na LSD]


The three numbers end up in totally different buckets, and the output sequence does not look much closer to being sorted. But the output has a really nice property – inside each group of numbers that start with 0, or 1, or 2, and so on, their order is already correct. 

[vidíme že šedesátky jsou správně sesortěné atd.]


We are now ready to do what we wanted in the first place – run the sequence through our left-digit Bucketsort. Stability comes to the rescue – the numbers come out from each bucket in sorted order, and that’s why the whole output is sorted. 

[shift kamery a děláme druhý bucketsort]


And that’s it, we have an algorithm that can sort two-digit numbers. It’s incredibly fast because it’s literally just two bucketsorts: first by the less significant digit, then by the more significant digit.

[odzoomujeme a vidíme dva bucketsorty]


The only problem is that our algorithm only works for numbers with two digits. What should we do with larger numbers? 

[head]

For example in the case of three-digit numbers, the first two bucketsorts don’t sort the sequence. However, they ensure that all numbers starting with a 0 are in the correct order, as well as all numbers starting with a 1, 2, and so on. So, we just do one more bucketsort for the leftmost digit, and we are finished.  

[2ciferný -> trojciferný, je vidět že to není sesortěný, zase ten samý vizuál že 0** je sesortěný, 1**, 2** atd. pak pustíme další bucketsort]

And if the numbers had even more digits, we would just keep bucketsorting. An incredibly elegant sorting algorithm, if you ask me!

[3ciferný -> 4ciferný]

Comparison
Whenever you see an explanation of radixsort, it’s typically for numbers in base 10 to make it understandable, but don’t get fooled by that, the interesting bases are typically much larger. 

[head]

To solve our interview question for example, it makes sense to choose the base to be 2^16. Put differently, we split our 32-bit integer into two 16-bit parts, each of which is just a smaller number. 

[obdélník, pod ním svorka a 32 bitů. rozsekne se na dva, dvě svorky 16 bitů]

This way, we get an incredibly fast algorithm since we only run two bucketsorts, and we have already seen that bucketsorting a million numbers of size 2^16 is incredibly fast. Here’s how our radixsort implementation compares to Quicksort for 32-bit unsigned integers. It’s about 5 times faster, which is huge. 

[graf, zazoomován na >1e5]

So if you ever run into the guy from the interview, please forward him to this video, he might be interested.

[head]


—-----------------------

V: Radix Sort is not just scalable, it’s also super old. Tom from our team went to the Technikum29 museum to find more. 

Tom: I went to the Techikum29 museum close to Frankfurt, Germany. Besides an amazing collection of first computers and other older machines, we found this sorting machine that implements radix sort in real life. 

Tom:

This is a punch card from 1960s. Before the rise of the personal computer, cards like these were used by companies to store all kinds of information, such as spare parts for a car company, diatery preferences of patients in a hospital, and much more. 
But with this much data, how do you keep it organized? This 1958 sorting machine can do it, and whats amazing is that its completely mechanical. You can implement radix sort without any need for CPU or RAM, just clever engineering
The machine implements radix sort in base 10. Let’s see how it works on these example punch cards from 1 to 50. You can notice that each card has two holes punched out, each storing a single digit. 
If you recall, we start by sorting the least significant digit. And, go. 
You can see that all these cards end with 9, all these with 8, and so on. But each group is unsorted. 
I will stack the cards now and run it again with the most significant digit. Collect them again, and we are done!


Tom+Roland verze

—-----------------------


Museum part
Here’s a fun fact: Radix Sort isn’t just super scalable; it’s also super old. In fact, the oldest implementation of it goes back to the 19th century, making it the oldest efficient sorting algorithm. It was first implemented on this badass wooden machine, but more modern versions of it were being developed in the following century, including this particular IBM machine on display at the Technikum29 science museum near Frankfurt, Germany.

[hlava]
[stock image staré mašiny]

Fortunately, Tom from our team studies close to Frankfurt, and the amazing people from Technikum29 kindly let us film there and play with the machine. So Tom, can you explain how it works?

[vašek ve studiu]

[^ tom stands in the museum, interesting stuff in background]

Hi. All kinds of data have been stored on punch cards like those ones. And, from time to time, these cards needed to be sorted. This was in fact so important that engineers in IBM constructed dedicated machines just to do this, like this one that’s currently stored in the Technikum29 museum in Germany close to Frankfurt. 

It worked like this: suppose you have a stack of punch cards you want to sort first by value X, and then by value Y. You’d drop the cards in the input slot and start the machine, telling to sort by Y. The machine implements a bucketsort with base 10, so we end up with 10 piles that we take out. 

Then, we put the cards back again and tell it to sort by X. We take the cards back again, and we are done!

I think this is a great example of pre-computer algorithms in action. The machine itself performs Bucketsort, and I, the operator, use it to implement Radix Sort.

Why don’t we use it in practice?
So, given how fast Radix Sort is, and how popular it was before computers, why is quicksort the standard go-to sorting algorithm rather than radix sort? There are two big reasons:

[hlava]

First, let’s go back to our performance plot. We have seen that our Radixsort implementation is super fast for at least 10^5 integers, but what happens if the number of elements is less than that? 

[protáhneme plot doleva]

We can see that for, say, 100 numbers, the performance is abysmal. Why? Well, we picked our base to be 2^16, so we always have to pay a fixed time to iterate over 2^16 buckets. 

[ukáže se vodorovná čára v grafu, “cost of iterating over buckets”]

For fewer numbers, we could improve our algorithm by choosing a smaller base, but that implies more bucketsorts. So in the end, quicksort is going to outperform us either way. 

[přidá se radix-8, radix-4]

In practice, sorting a few numbers is more common than sorting a million of them, so this is definitely a big weakness. 

[head]

The second drawback of Radix Sort is that it only works for integers. In contrast, comparison-based algorithms like Quicksort, Mergesort, etc. are much more flexible. They don’t care if you’re sorting integers, floats, strings, or even arbitrary objects. They work by comparing two elements at a time, so if you have a function that can tell you which of two given elements is smaller, you’re good to go. 

[zobrazí se kolečka a v nich se zobrazují pojmy]

Radix Sort is more picky. It relies on the assumption that we’re sorting unsigned integers. If you want to sort, say, floating-point numbers, you can’t use radixsort. 

[head]

Or can you? 

[Vsauce moment]

Float trick
Surprisingly, Radix Sort works not only for integers, but also floating point numbers, so we can actually use it in many practical scenarios. To see why, we need to understand one super important concept. 

[head]

When you look into computer memory, you see only a bunch of zeros and ones. It is always up to us, programmers, how we interpret them.

[objeví se bit stringy]

Bit strings can be interpreted as a bunch of integers written in binary. 

[objeví se první lupa, pod ní jsou to čísla]

But, using different lenses, we may see a bunch of floating-point numbers. The choice is ours.

[objeví se druhá lupa (asi jiná barva?), pod ní to jsou floaty]

So, let’s talk a bit more about the floating point format. When we write down real numbers, we sometimes use scientific notation, where we first write the sign, then the mantissa, and then the exponent. The IEEE 754 floating-point standard defines how to store all this information in a single block of bits. 

[zobrazí se číslo, pod ním obdélníček a šipky to na sebe mapují]

It was developed by researchers in 1980’s, including William Kahan, who later got Turing Award for his work. 

[fotka kahana]

I won’t explain all the details of this standard. It makes a lot of seemingly arbitrary decisions, like that we should first store the sign, then the exponent, and only then the mantissa. Also, the mantissa is stored in a nonstandard, so-called biased format. When I first heard about all this, these details seemed unimportant, and I quickly forgot them. But little did I know. 

[head]

Let me show you something: take two positive real numbers such that the left number is smaller than the right one. Let’s store them using the floating point format – so 32 bits for each. Now, let’s use our integer looking glass and see the bit strings as integers. Although the new numbers look very different from the original two, it is still true that the left integer is smaller than the right one. 

[ukázka pro e < pi 
je tam float lupa a uvnitř ní e a pi
odjede float lupa a vidíme bity
přijede int lupa a vidíme inty 
dát mezery mezi číslice]

The float format was designed so that this is always the case for positive numbers. 

[head]

Why is this so important? Because if you want to sort n positive floating-point numbers, you can simply run the same Radix Sort algorithm used for integers. There is literally zero computing work to be done. As long as you can convince your compiler that your float array is actually an integer array, the same algorithm works. 

[head]
[možná v C++ píšeme reinterpret_cast a do komentáře 🔥🐷🔥🐷🔥🐷]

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

standard solution
optimized algorithm
speedup
quicksort
radix sort
10x TODO
<unordered_set>
ankerl::unordered_dense::map, emhash8::HashMap, …
5x
<set>
radix tree
10x


And that’s just the tip of the iceberg. I’ll be happy to read about your own examples in the comment section.



—-------------------

And now for something completely different… Let me tell you about this video’s sponsor, 80,000 Hours. They’re a nonprofit that wants to help you use your career to do something really useful.
They believe—and I agree—that most people don’t spend enough time thinking through their career choice. It’s tricky: you want a role you enjoy, you’re good at, that pays the bills, and that actually helps the world. 80,000 Hours focuses on that last piece, which often gets overlooked.

Their approach comes from Effective Altruism, the idea that you can achieve a lot of good if you think about it seriously. (Full disclosure: two of the four Polylog members are more-or-less Effective Altruists.)
80,000 Hours researches high-impact paths and offers resources for people who want to switch careers. Lately, they’ve concluded—unsurprisingly—that AI, and especially AI safety, is going to be super important. They’re now putting a lot of effort into helping people transition into that area. I personally know several folks who made the switch a few years back and are already doing great AI-safety work.
If you’re interested in what they offer, check out 80000hours.org/polylog - the link is in video description. There are many things they offer, I especially like their podcast. As always, feel free to ask us about this in the comments!



And don’t forget to like, subscribe, and read the blog post with more details. I want to thank Technikum29 for letting us play with the amazing 60-year old punch-card sorter. Of course, thanks to all our patrons. Bye!

[head, napsaní patroni]












Do popisku
80000 hours: https://80000hours.org/polylog
C++ hash map benchmarks: https://martin.ankerl.com/2022/08/27/hashmap-bench-01/







—-------------------------—-------------------------—-------------------------—-------------------------—-------------------------


Alfa prezentace:
https://docs.google.com/presentation/d/1bjT6O1tmSUku2i654mOJIbqin3w_1354Yk1jaaDBdr8/edit?usp=sharing

– mention MSD radix sort









Links

How fast can we sort? | Sorting and Searching (sortingsearching.com)
Radix sort: sorting integers (often) faster than std::sort. | Sorting and Searching (sortingsearching.com)
Radix sort: sorting integers (often) faster than std::sort. | Sorting and Searching (sortingsearching.com)

https://www.diva-portal.org/smash/get/diva2:987952/FULLTEXT01.pdf

https://infoweekly.blogspot.com/2007/08/love-thy-predecessor-ii-comparison.html

https://staff.polito.it/claudio.fornaro/CorsoINF/Other%20interesting%20lectures/Comparing%20Floating%20Point%20Numbers.pdf
vysvětlit 90 percent of time theory works well

implementace radix sortu co asi používáme se jmenuje american flag sort






Co tohle video přinese novýho
trochu jiný způsob jak vysvětlit radixsort (normálně se podle mě dělá v 10kový soustavě, to co děláme není zas tak obvyklý myslím)
trik s doubly
nějaký zajímavosti (radix sort je starý, routing tables, …)
zopakujeme nějaký základní věci co je taky fajn zopakovat, jako jak funguje bucketsort nebo jak funguje float

TODO
napsat Tomaszovi czajkovi




Time to get theoretical
Time to get a bit more theoretical. Is radix sort a linear time algorithm? 

This is actually a bit deeper question because to answer it, we have to answer the question: What is the mathematical model of computer? Oftentimes, people say without thinking “Turing machine”. And that’s for a good reason, Turing machine, is one of the most important conceptual developments of the last century. The only problem with Turing machine is that it sucks. For example, sorting numbers on Turing machine actually cannot be done faster than in quadratic time. The reason is that if the input sequence is sorted in the opp

This model of computers is called the WordRAM model and it’s extremely important from the theoretical perspective. That’s because whenever we say that some algorithm, like mergesort, runs in n log(n) time, we want this to be a precise mathematical statement and for this we need a mathematical definition of a computer. The first stab at this 

The complexity of radix sort depends on how many bits the sorted integers have. Typically, this is 32 or 64, but from now on, let’s think about this as a variable that we will call w. This variable is typically called the word size and we are assuming that although w is not constant, doing operations on w-bits variables, like summing two of them or using them to index an array, takes just constant time. 



 the complexity of radixsort with B buckets is 
O((n+B) * (w / log_2 B)). 
This is because each run of buckesort costs us O(n+B) time and we are splitting the w bits into pieces of length log B. The best choice of B that minimizes this expression is B = n. This way, the cost of each bucketsort is still O(n), and the number of bucketsort iterations is w/log(n). The overall complexity is then O(n * w/log(n)). 

So, radixsort is in general not a linear time algorithm, because its complexity depends on w. In our scenario of sorting million 32-bit integers, we were simply lucky that we had w=32 and log_2(n)=20, so the terms were almost the same; in particular after choosing B = 2^16 we ran just two bucketsorts. Consequently, this is the sweet spot scenario for radixsort where it significantly outperforms quicksort. On the other hand, if we want to sort less than million integers or if the integers were 64-bit instead of 32, radixsort suddenly does not look so imposant anymore. 	



 Kirkpatrick & Reisch sort
But let’s stay theoretical for a minute. We can see that Radixsort is not necessarily the theoretially best sorting algorithm. So, can we do better? Yes! Let me sketch the ideas behind one sorting algorithm from 1980’s based on ideas behind a data structure called vam-emde-boas tree. 

The main idea is the following. We will show how in linear time we can reduce the problem of sorting n w-bit integers to the problem of sorting n w/2-bit integers. If we can really show that, we can apply this process log(w) times until the problem becomes trivial and get a sorting algorithm with overall complexity O(n * log(w)) which is extremely close to linear time complexity. 

Here is how the one reduction step works. 

First, we split each input integer into two parts – the top part and the bottom part. 

We put all the top parts of the integers in a hash table. For each top part, the hash table stores a list of all input numbers with this top part. Actually, we can store just the bottom parts of those numbers in the list. Fortunately, hash tables can be implemented in linear time, so constructing them requires only linear time. 

Now, to sort the original w-bit instance, we have to solve several smaller instances of the sorting problem. 

First of all, we have to sort the top parts. But each top part has just w/2 bits, so this new sorting problem is just for w/2-bit integers. Also, in our hash table, each top part stores a list of bottom parts and each of these lists also has to be sorted. But again, these instances of the sorting problem are now just about w/2-bit integers. 

So, we need to solve a bunch of instances of sorting. One approach that almost works is to simply pool all the numbers from all the instances together. Then, we solve this simpler sorting instance recursively. Finally, we go through the sorted list and reconstruct the final output of the original sorting problem. 
[tady pomůže animace]

The problem of this reduction is that in the new sorting problem, there can currently be up to 2n different numbers, because each original w-bit number may have contributed both its top and its bottom part to the new sorting instance. The way we can deal with that is that in our hash table, we additionally find the minimum inside each list of bottom parts. We don’t include this minimum number in the new sorting problem, we directly put it at the right place in the output array when we reconstruct the input. And this is the whole algorithm. 

We have implemented this algorithm as follows for the problem of sorting 10**6 short strings. bla bla bla we applied this reduction just once and then solve the smaller instance using bucketsort.  






MSD radix sort podle mě funguje -- prostě seřadíš nejdřív podle MSB, pak podle LSB, a pak procházíš výsledek a "transponuješ" ho. Neboli když procházíš čísla co končí na 1, tak když vidíš 81, hodíš to do pole 8* na konec (dopředu víš jak to pole má být dlouhé)


 

The closeness of theory and practice is one of the beautiful themes of computer science. And another theme is how ignorant we are about it – although our sorting algorithm is theoretically already very close to linear time complexity and although we know some algorithms with a tiny bit better complexity – O(n * sqrt(log log n)) – we actually don’t know whether a linear time algorithm for sorting n integers exists!







need a short detour into the 1980s. Back then, engineers were working out a standard floating-point format. They decided to make it so that comparing two floats bit-by-bit matches comparing them numerically.

To explain, imagine that we have some real number and want to store it using 32 bits. 

3,141592653589…

Here’s how the float format does that. First, we write the number down in binary:

11.00100 10000 11111 10110 10101 00010 00100…

Then, we switch to the so-called scientific notation:

+1.100100 10000 11111 10110 10101 00010 00100… * 10^1

The number has three parts, the sign, the mantissa, times the number 2 raised to the exponent. 

In the float format, the sign is stored by the leftmost bit. Next is the exponent, stored in the following 8 bits. These 8 bits can represent exponents from -126 to 127. However, those numbers are not stored as is typical – so exponent 0 is not stored using the bit string with all zeros. Instead, we use a “biased” format: -126 is stored how you’d normally store 1 (0000 0001), -125 is stored as 2 (0000 0010), and so on, up to 127. 

The all-zero pattern is reserved for so-called signed zeros and subnormal numbers, while the all-ones pattern is for infinities and NaNs. We’ll assume we never encounter those special values.

[^head]

The remaining 23 bits store the mantissa. A neat little trick is that the integer part before the decimal is always a single digit 1. If not, this just means we should have chosen different exponent. So, we can skip storing that bit and just store the fraction part. And that’s basically how floats work.

Now for the mind-bending part: if you find 32 bits in memory, they might represent an integer or a float. It depends on how you interpret them. One person’s array of ints can be someone else’s array of floats. And floats were purposely designed so that if you compare two positive floats bitwise, you’ll get the same ordering as if you compare them by their actual numeric values.

[EPIC animation]
Let’s see why. We’ll focus on two positive numbers, so the first bit is zero for both. Suppose you have two such numbers and you look at the first 8 bits after the sign. Let’s assume that left one’s 8 bits are smaller. By that I mean that when scanning from left to right, the first differing bit is 0 on the left and 1 on the right. 
My claim is that the left number is smaller than the right one—whether we treat them as integers or floats.
As integers, that’s obvious—something starting with an 8 is smaller than something starting with a 9 in the most significant digit, regardless of what digits follow.


As floats, a smaller value in the exponent field means a smaller float, similar to how 1 point something × 10^3 is smaller than 1 point something × 10^4.
And if both numbers share the same 8-bit block but differ in the last 24 bits, the comparison works out the same way. 

This design—storing the exponent before the mantissa, using biased exponents, etc.— all these decisions were made to ensure that integer-based bit comparisons also give the right float comparisons.

[^head]
[může se dát fotka kahana, ten za to dostal Turinga]


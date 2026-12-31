# Nightprints

On December 27 I put three pictures of my game beside pictures of games that have won awards, left out every name, and asked Claude which one of each pair had won. In the eight pairs where it didn't know the other game by name, it was right eight times.

The game was called Rain Type Foundry then. You turned ceramic blocks on a table and led rainwater to a printing press. It worked, it was tested, and its puzzles needed their bridges. The replies praised the ceramics and the postcards. But five of the twelve replies called it a familiar puzzle about joining roads, and others saw a small game on an empty desk.

Most of this log is about the three days from December 27 to 29. Nightprints has the same print shop, the same jade glaze and the same idea that a road can run over another road. Almost nothing else is left.

It is my solo entry in the Puzzle & Strategy track of Tripothon S1.5. AI tools wrote nearly all of the code, so when you read "I fixed" below, one of them usually typed the fix. The list at the end says which tool did what.

## December 2 to 26, the game before this one

The first notes are from December 2 and the first source files from December 8. By December 25 there were eight orders, fifteen Tripo models, a solver that tried every position of every block, and a workshop drawn in 3D. A few things I learned there are the reason the next game went faster:

- **Take the idea out and see whether the game still works.** With its bridges laid flat, six of my eight puzzles had no answer, so the bridge stayed.
- **Put every side that matters into the picture.** Tripo gave one bowl four openings instead of three, because my picture hid the closed side.
- **Ask whether it belongs here, not only whether it is good.** One model thought my second set of sounds could win a prize, and then gave it 2 out of 10 for this workshop.
- **Films should come from the game itself.** A script presses the real buttons, the page draws one frame at a time, and the filming stops if a press does nothing.

![The workshop](workshop.jpg)

*the workshop on December 22, and on December 27, a few hours before I gave it up*

## December 27, afternoon: the second try fails too

I polished first. A larger board, a closer camera, fewer cards around it. I had written down beforehand what would count: the same award winners, the same question, three AI models from three companies, and every pair in a new conversation. If any one of them found the winner in more than 60% of the pairs, I had failed.

At seven in the evening Claude had found it in ten of twelve pairs. A better picture of the same game was still the same game.

## December 27, evening: tonight's print is tomorrow's walk

So the rule had to change. I kept one sentence from the old story, that an apprentice prints something in the evening, and asked what could happen to it the next day. The answer became the game: **what you print tonight, the town walks tomorrow.** Two shopkeepers who are not speaking, two roads on one sheet, and somebody who hopes they will meet.

Then came the drawings, and I got them wrong four times in one night.

1. **An open book in a press**, with the town on one page and a tray of blocks on the other. Claude chose the winner six times out of six. When I showed it the picture of the town alone, it chose the winner only once in six. The tray was the problem.
2. **A map with pieces of jade set into it.** The pieces still lay next to each other like tiles. It lost 13 of 16.
3. **A paper town on glazed ground,** the prettiest of them. It lost 12 of 17, and never when the picture showed the whole town.
4. **The whole town as the board,** with loose stones at the crossings. It lost 10 of 17. When I put another award winner in place of my game, that one lost 5 of 9, so I was no longer far off.

These numbers told me which drawing to try next. I don't trust them further than that, because they are small and I had asked about the same three pictures again and again.

*Film: [One town, six drawings](drawings.mp4)*

## December 28: a wall instead of a stone

I painted the same town at night first, and it still lost 10 of 16. A round stone that turns looks like a pipe piece whatever you paint on it. What I needed was something that says by its shape what it does: two people pass here, and they don't see each other.

A garden wall does that. It stands across a crossing, two roads run along its two sides, and when you swing it to the other diagonal the roads are joined in a new way. I built one in plain gray in the morning, and Tripo turned it into jade-glazed ceramic in three calls. In the first mock-up the picture of the second walker lost only two of six.

The walls also gave me a better puzzle. Every crossing now always carries two roads, so a turn that helps one person can send the other one astray. A search went through the possible evenings and kept eight, which take 26 turns altogether at best. I counted them again with a second program that shares no code with the first one, and it found the same answers.

![Three models](tripo-three-models.png)

*the plain wall, Tripo's glazed picture, the model, and the wall in the game*

## December 29, one in the morning: polished chocolate

The wall had worked so well that I had Tripo make the bridge and the boat too, as pieces of the same ceramic set. Each looked good alone. In the town the bridge looked like polished chocolate in the middle of a woodcut, and the test pictures got worse than they had been without them.

I didn't throw them out. When the page opens, it now renders each model and cuts it into three flat inks and a dark outline, the way the houses are drawn. The same hand has cut everything, and the bridge finally stands in the town instead of on it.

At seven that morning I asked the question from the beginning again, with the finished game and the award winners that I had not used for practice. Claude found the winner in 3 of 13 pairs, GPT in 2 of 12 and Gemini in 4 of 14.

That means exactly one thing: three pictures of my screen can stand beside pictures of games that have won. It says nothing about whether the game is fun, and no person has heard its music yet.

## December 29, eight in the morning: the child

I had passed my own test, so I set up the camera for the gameplay video. The script pressed *The child walks* on the seventh evening, and the game froze.

The fault had been in there for hours. On the seventh and ninth evenings a child walks too, and the code that draws the umbrellas looked for a shop sign that the child doesn't have. I had more than a hundred tests, and nearly all of the ones that open the page switch moving pictures off, because that makes them fast and steady. With reduced motion nobody walks, so nobody ever saw the child walk.

There are two new tests now. One goes through the eight evenings with moving pictures and sends everybody down every road I could find for them. The other opens the packed game at the title and plays it to the ninth sheet: once as it is, once with reduced motion, and four more times with presses that come too early or too late. The version that had passed my blind comparison fails it. It was never published.

## December 29, still morning: what do I press now?

Everybody who had looked at the game so far knew how it works. So I showed the first two evenings, screen by screen, to three AI models that had never seen it, and asked what they would press next and what they thought would happen.

They found the walls and the goal quickly. They got stuck somewhere I would never have looked:

- **After a print, nobody knew what to press.** The whole sheet was the button, and nothing said so. Now a slip on it says *Next evening*. When I asked again in new conversations, all twelve replies chose it.
- ***Indigo walks* read like a caption.** The button says *Send Indigo* now.
- **A wrong door explained nothing.** A lit window with a stranger's face had seemed clear to me. Now the slip says where they ended up and what they were looking for, and on the first two evenings it adds that a green wall can be turned.
- **Grey walls turned green when the sheet was printed.** I thought it looked nice. Seven answers asked what it meant. It meant nothing, and grey stays grey now.
- ***Hush*** is *Mute*.

An AI model isn't a person, so I still don't know how long a new player takes or whether they smile at the end of the eighth evening. But I would have shipped a game that doesn't say how to go on.

The last thing to go was the name. There is no rain to print with any more, and no type. Seven new conversations ranked a list of names without knowing which was in use, and all seven put Nightprints first and the old one last. My team is still registered as Rain Type Foundry.

The screen had changed, so the result from seven o'clock didn't count any more. I packed the game, ran the tests, had that package played through to the ninth sheet, and asked all three models the same question from the beginning. Claude found the award winner in 3 of 13 pairs, GPT in 5 of 12 and Gemini in 3 of 14.

## December 29, until nine in the evening: looking for trouble

Everything had passed, and the game wasn't public yet. So I gave copies of the game to nine AI workers, seven GPT and two Gemini, and each got one part to break: the roads, the buttons, saving, the sound, the phone, the tests, the words. A fault only counted if they could make it happen again.

With what Claude found on the side, it came to about fifty. Most of them need some bad luck, a second tab or a lost connection or a key held too long, and that is why I had never met them.

- **Two tabs.** With the game open twice, muting the sound in the older tab erased all eight prints. Every press used to save the whole book, so a tab that had missed the last eight evenings wrote its empty book over them. Now the game takes the newest copy of the book and puts in only what has changed.
- **An empty page.** A browser without WebGL 2 showed nothing at all. Now it says why, and if a missing file keeps the game from starting there is a button to try again.
- **A held key.** If you kept Enter pressed on the title, the first wall had already turned a few times when you saw it.
- **My own tests.** One worker put 86 mistakes into the code on purpose. The tests noticed 58. They notice all 86 now.

Then GPT read the repairs and pointed at seven more things, some of them in the repairs. Those are done too.

The ordinary screens had to stay as they were, because those are what I had compared with the award winners. 144 pictures from before and after, in three sizes and two languages, are the same in every pixel. This is the version you can play.

## Still open

- No person has played it from beginning to end yet. Only programs have.
- The first four evenings may be too easy for people who like this kind of puzzle. I don't know yet.
- The sounds were judged by AI models and measured by programs. I don't know how they feel after ten minutes.
- I haven't tried it on a real iPhone or with a screen reader.

## Disclosure

- **Start date:** This is a new game made for the jam. Registration for the jam opened on December 1, 2026. My planning notes start on December 2, and the first source files were created on December 8. The night town was built from December 27 on.
- **Reused code:** Three.js 0.188.0 (MIT License) with GLTFLoader, BufferGeometryUtils and SkeletonUtils, and two typefaces, IM Fell Great Primer and Song Myung (OFL). Apart from these and the Tripo models, the game folder contains no outside code, images or audio files.
- **AI tools for code:** GPT-6.3 Astra in Codex wrote most of the night town: the drawing, the eight evenings and their search, and the sound. Claude Opus 5.6 designed the rule and the walls, wrote the tasks, put the parts together, and made the repairs on the morning of December 29. GPT-6.3 Astra and Gemini 4 Neon found and made most of the repairs later that day. All three wrote the earlier game. I didn't write down which model wrote the first files on December 8.
- **AI tools for text:** Claude Opus 5.6 wrote the words in the game and this log.
- **AI tools for testing:** Claude Opus 5.6, GPT-6.3 Astra and Gemini 4 Neon judged the screens, were asked about the first two evenings, and ranked the names. Gemini 4 Neon and GPT-6.3 Astra listened to the sounds.
- **AI tools for art:** Tripo generated the three reference pictures (`seedream_v5`) and the three 3D models (`v3.5-20261108`).
- **Other art and sound:** Code draws the town, the people, the paper and the footprints, and the browser makes every sound while you play.

# Nightprints

Nightprints is a puzzle about a small town at night. You turn the walls at the crossings, send two shopkeepers out, and print the roads they take. Until December 27 it was a different game.

The first one was called Rain Type Foundry. You turned ceramic blocks on a table and led rainwater to a printing press. It worked and its puzzles needed their bridges, but next to pictures of games that have won awards it looked like one more puzzle about joining roads, on an empty desk. Nightprints has the same print shop, the same jade glaze and the same idea that a road can run over another road. Almost nothing else is left.

It is my solo entry in the Puzzle & Strategy track of Tripothon S1.5.

This content was made with AI. The rules ask which tools were used, and the list is at the end.

## December 2 to 26: the game before this one

The first notes are from December 2 and the first source files from December 8. By December 25 there were eight orders, fifteen Tripo models, a solver that tried every position of every block, and a workshop drawn in 3D. A few things I learned there made the next game go faster:

- **Take the idea out and see whether the game still works.** With its bridges laid flat, six of my eight puzzles had no answer, so the bridge stayed.
- **Put every side that matters into the picture.** Tripo gave one bowl four openings instead of three, because my picture hid the closed side.
- **Films should come from the game itself.** A script presses the real buttons, the page draws one frame at a time, and the filming stops if a press does nothing.

*Image: the workshop on December 22, and on December 27, a few hours before I gave it up (`workshop.jpg`)*

## December 27: tonight's print is tomorrow's walk

I polished first: a larger board, a closer camera, fewer cards around it. A better picture of the same game was still the same game, so the rule had to change.

I kept one sentence from the old story, that an apprentice prints something in the evening, and asked what could happen to it the next day. The answer became the game: **what you print tonight, the town walks tomorrow.** Two shopkeepers who are not speaking, two roads on one sheet, and somebody who hopes they will meet.

Then came the drawings, and I got them wrong four times in one night.

1. **An open book in a press**, with the town on one page and a tray of blocks on the other. The town was fine. The tray was the problem.
2. **A map with pieces of jade set into it.** The pieces still lay next to each other like tiles.
3. **A paper town on glazed ground,** the prettiest of them. It only worked when you could see the whole town at once.
4. **The whole town as the board,** with loose stones at the crossings. This was the right board with the wrong pieces.

*Film: One town, six drawings (`drawings.mp4`).*

## December 28: a wall instead of a stone

A round stone that turns looks like a pipe piece whatever you paint on it. I needed something that says by its shape what it does: two people pass here, and they don't see each other.

A garden wall does that. It stands across a crossing, two roads run along its two sides, and when you swing it to the other diagonal the roads are joined in a new way. I made one in plain gray in the morning, and Tripo turned it into jade-glazed ceramic in three calls.

The walls also gave me a better puzzle. Every crossing now always carries two roads, so a turn that helps one person can send the other one astray. A search went through the possible evenings and kept eight, which take 26 turns altogether at best. A second program that shares no code with the first one counted them again and found the same answers.

*Image: the plain wall, Tripo's glazed picture, the model, and the wall in the game (`tripo-three-models.png`)*

## December 29, one in the morning: polished chocolate

The wall had worked so well that I had Tripo make the bridge and the boat too, as pieces of the same ceramic set. Each looked good alone. In the town the bridge looked like polished chocolate in the middle of a woodcut.

I didn't throw them out. When the page opens, it now renders each model and cuts it into three flat inks and a dark outline, the way the houses are drawn. The bridge finally stands in the town instead of on it.

## December 29, eight in the morning: the child

I set up the camera for the gameplay video. The script pressed *The child walks* on the seventh evening, and the game froze.

The fault had been in there for hours. On the seventh and ninth evenings a child walks too, and the code that draws the umbrellas looked for a shop sign that the child doesn't have. I had more than a hundred tests, and nearly all of the ones that open the page switch moving pictures off, because that makes them fast and steady. With reduced motion nobody walks, so nobody ever saw the child walk.

There are two new tests now. One goes through the eight evenings with moving pictures and sends everybody down every road I could find for them. The other opens the packed game at the title and plays it to the ninth sheet: once as it is, once with reduced motion, and four more times with presses that come too early or too late.

## December 29, still morning: what do I press now?

Everything so far had been checked by someone who knew how the game works. So I had the first two evenings looked at screen by screen without any explanation, and wrote down where that got stuck. No person took part in this check. The walls and the goal were clear quickly. Other things were not:

- **After a print, nothing said what to press.** The whole sheet was the button. Now a slip on it says *Next evening*.
- ***Indigo walks* read like a caption.** The button says *Send Indigo* now.
- **A wrong door explained nothing.** A lit window with a stranger's face had seemed clear to me. Now the slip says where they ended up and what they were looking for, and on the first two evenings it adds that a green wall can be turned.
- **Grey walls turned green when the sheet was printed.** I thought it looked nice. It meant nothing, and grey stays grey now.
- ***Hush*** is *Mute*.

The last thing to go was the name. There is no rain to print with any more, and no type. My team is still registered as Rain Type Foundry.

## December 29, until nine in the evening: looking for trouble

The game wasn't public yet, so the rest of the day went into breaking it: the roads, the buttons, saving, the sound, the phone, the tests, the words. A fault only counted if it could be made to happen again. It came to about fifty. Most of them need some bad luck, a second tab or a lost connection or a key held too long.

- **Two tabs.** With the game open twice, muting the sound in the older tab erased all eight prints. Every press used to save the whole book, so a tab that had missed the last eight evenings wrote its empty book over them. Now the game takes the newest copy of the book and puts in only what has changed.
- **An empty page.** A browser without WebGL 2 showed nothing at all. Now it says why, and if a missing file keeps the game from starting there is a button to try again.
- **A held key.** If you kept Enter pressed on the title, the first wall had already turned a few times when you saw it.
- **My own tests.** 86 mistakes were put into the code on purpose, and the tests noticed 58. They notice all 86 now.

The ordinary screens had to stay as they were. 144 pictures from before and after, in three sizes and two languages, are the same in every pixel. This is the version you can play.

## Still open

- No person has played it from beginning to end yet. Only programs have.
- The first four evenings may be too easy for people who like this kind of puzzle. I don't know yet.
- No person has listened to the sounds for long. I don't know how they feel after ten minutes.
- I haven't tried it on a real iPhone or with a screen reader.

## What the rules ask me to list

- **Start date:** This is a new game made for the jam. Registration for the jam opened on December 1, 2026. My planning notes start on December 2, and the first source files were created on December 8. The night town was built from December 27 on.
- **Frameworks and third-party assets:** Three.js 0.188.0 (MIT License) with GLTFLoader, BufferGeometryUtils and SkeletonUtils, and two typefaces, IM Fell Great Primer and Song Myung (OFL). Apart from these and the Tripo models, the game folder contains no outside code, images or audio files.
- **AI tools:** Tripo for the three models and their reference pictures. Codex, Claude Code and Gemini for the code, the text and the tests.

# How Nightprints uses Tripo

**What Tripo made.** Three models in Nightprints come from the Tripo API: the garden wall that stands at every crossing, the footbridge and the ferry boat. We made them on December 28 and 29, 2026, with three features.

| Feature | Model | Calls | What it did |
| --- | --- | ---: | --- |
| Image to image | `seedream_v5` | 3 | Put a crackled glaze and bare clay on a picture of a plain shape: jade for the wall, persimmon red for the bridge, honey amber for the boat |
| Image to model | `v3.5-20261108` | 3 | Turned that picture into a full 3D model |
| Conversion | binary glTF, 1024-pixel textures | 3 | Made the model light enough for a web page |

That is 9 calls and 165 credits, and no call was wasted: each picture became a model, and each model became a file that the game loads. The full models have about 1.7 to 1.9 million triangles each. In the game each one has 9,000, and the three files together are 2.3 MB.

**Why this game needs them.** They are the three things that decide where somebody can walk. A wall leaves two roads free, one on each side, and pressing a green one swings it to the other diagonal. The bridge lets two people cross without meeting. When a walk counts, the boat stays where the passenger got off, and that may be the wrong shore for the next person. We built each shape in code first, because the arch of the bridge has to follow the road that is printed over it, and gave Tripo a picture of that shape.

**How they get into the picture.** The town looks like a woodcut, and the glazed bridge first looked like polished chocolate in the middle of it. So when the page opens, the game renders each model and cuts it into flat inks with a dark outline. It makes 64 pictures of the wall, once all the way round. With motion on, turning a wall normally shows you a quarter of that round.

**The calls before that.** This entry began as another game, called Rain Type Foundry. On December 22 we made 16 models for it and used 15 of them, with 53 calls and 905 credits. None of those models is in Nightprints. They are in the same list, marked as the earlier game, so that the number of calls can be checked.

**What is attached**

1. [`tripo-three-models.png`](tripo-three-models.png): the plain shape, the glazed picture, the model, and the thing in the game.
2. [`tripo-calls.csv`](tripo-calls.csv): every call with its time, task ID and cost.

![The plain shape, the glazed picture, the model and the game](tripo-three-models.png)

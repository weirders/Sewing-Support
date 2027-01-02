/* Starter wiki pages. id, title, tag, aliases (Dutch terms included), body. "(manual 13)" = page in the Dutch HD 4552 manual. */
const TAGS = ['Machine', 'Technique', 'Fabric', 'Project', 'Fix', 'Notes'];
const SEED = [
['start', 'Start here', 'Notes', ['home', 'begin'], `This is your own sewing wiki. Change any page, throw pages away, add your own.

- Type \`[[\` while editing to search the pages you already have and link to one. Typos are fine.
- A link to a page that does not exist yet shows in red. Tap it to create that page.
- Under each page you see which other pages link to it.

## First evening with the machine
- [ ] [[Winding and placing the bobbin]]
- [ ] [[Threading the machine]]
- [ ] [[Sewing a straight seam]] on a scrap
- [ ] Check the [[Thread tension]] on that scrap
- [ ] [[Turning a corner]] and [[Securing a seam]]

## When you wonder which stitch to use
Open **Stitches** at the top, pick the job and the fabric, and compare the choices. The most common one:

{{job:join}}

## When something goes wrong
[[Troubleshooting]]`],
['machine', 'Singer Heavy Duty 4552', 'Machine', ['naaimachine', 'HD4552', 'specs'], `Mechanical machine with 32 different stitches, a one-step buttonhole and a speed slider.

| What | Value |
| --- | --- |
| Stitch length | 0 to 4 mm |
| Stitch width | 0 to 6 mm |
| Room under the foot | 6.5 mm |
| Top speed | 1,100 stitches a minute in the manual, 1,000 on the one-pager |
| Bobbin | Singer Class 15, transparent |
| Needles | System 130/705H |
| Weight | 6.6 kg |

(manual 11 and 30)

- **Never oil it.** This machine needs no lubrication (manual 25).
- It goes to sleep after about 20 minutes. Press the pedal to wake it (manual 6).
- The **speed slider** limits how fast the pedal can go. Put it to the left while you learn, and for corners and curves.
- Raise the needle fully before turning the stitch or width dial, or the needle can bend.

See [[Choosing a stitch on the dials]], [[Presser feet]] and [[Cleaning the machine]].`],
['dials', 'Choosing a stitch on the dials', 'Machine', ['stekenselectieknop', 'stitch selector', 'S1 S2', 'steeklengte', 'steekbreedte'], `Each click of the big stitch dial shows **three** stitches. The length dial decides which of the three you get (manual 15).

1. Raise the needle to its highest point.
2. Turn the big dial until your stitch lines up with the dot. It must click.
3. Left stitch: set the length dial to a number from 0 to 4.
4. Middle stitch: set the length dial to **S1**.
5. Right stitch: set the length dial to **S2**.

S1 and S2 stitches have a fixed length. You can still change the width.

> The manual page for the straight stretch stitch also lists a length of 2–3. Page 15 says S1 stitches have a fixed length, so use S1.

- **Longer** stitches for thicker fabric, needles and thread. **Shorter** for thin ones.
- A straight stitch in the centre has width 0. The needle position dial moves it left or right (manual 16).`],
['threading', 'Threading the machine', 'Machine', ['inrijgen', 'bovendraad', 'draadinsteker', 'needle threader'], `Always thread with the **presser foot up** and the **needle at its highest point**. With the foot down, the thread cannot slip between the tension discs, and you get a nest of loops underneath (manual 10 and 26).

1. Spool on the pin, with a cap that fits snugly against it.
2. Back to front through both guides on top.
3. Between the tension discs.
4. Down the right slot, round the U-turn and up the left slot.
5. Right to left into the take-up lever, then down again.
6. Through the lower guides, then through the needle from **front to back**.

**Test it:** foot up, pull the thread: it runs freely. Foot down, pull again: you feel resistance. No difference means you should rethread.

The built-in threader works with needle sizes 70 to 110, not with twin needles (manual 11).

Next: [[Winding and placing the bobbin]]`],
['bobbin', 'Winding and placing the bobbin', 'Machine', ['spoel', 'opspoelen', 'onderdraad', 'spoelhuis'], `**Winding** (manual 9)
1. Thread from the spool through the guide and firmly round the winding disc.
2. Thread end up through the hole in the bobbin. Bobbin on the spindle, spindle to the right.
3. Hold the thread end, press the pedal for a few turns, stop, and trim the end.
4. Fill it. It slows down and stops by itself. Push the spindle back to the **left**, or the machine will not sew.

**Placing**
1. Needle up, machine off. Slide the button to the right and take off the cover.
2. Drop the bobbin in so the thread unwinds **anticlockwise**.
3. Finger on the bobbin. Pull the thread right and under the guide, then left until it clicks into the slot.
4. Leave about 15 cm and close the cover.

Only use Class 15 transparent bobbins like the ones in the box.`],
['tension', 'Thread tension', 'Machine', ['draadspanning', 'tension', 'spanning'], `Start at **4**. The manual uses 3 to 5 for nearly everything, 2 to 4 for buttons and 2 for basting.

| What you see | Meaning | Do this |
| --- | --- | --- |
| Threads meet inside the fabric | Good | Nothing |
| Bobbin thread shows on **top** | Top tension too high | Lower number |
| Top thread shows **underneath** | Top tension too low | Higher number |
| Big loops underneath | Not threaded properly | [[Threading the machine]] again with the foot up |

(manual 13 and 26)

Use two thread colours on a scrap and it is easy to see which is which. For buttonholes and decorative stitches a little top thread underneath is what you want.

Rethread first, then change the needle, and only then touch the dial. That order fixes most problems.`],
['needles', 'Needles', 'Machine', ['naald', 'naalden', 'needle size'], `Replace the needle after **6 to 8 hours** of sewing, or as soon as it hits something (manual 12).

| Size | Fabric |
| --- | --- |
| 70–80 | Thin cotton, silk, T-shirt fabric, chiffon |
| 80–90 | Quilting cotton, satin, thin linen, thin wool |
| 90 | Firm weaves, linen, towelling |
| 100 | Canvas, denim, wool, fleece |
| 110 | Coat wool, upholstery |

| Type | For |
| --- | --- |
| Universal | Most woven fabric |
| Stretch | Knits, swimwear, fleece, imitation suede and leather |
| Denim | Canvas, denim, dense weaves |
| Embroidery | Metallic and special threads |

**Leather needles** are not in the manual's list. Many people use them for real leather, because the tip cuts instead of pushing. Do not use one on fabric.

**Placing:** flat side to the back, push up as far as it goes, tighten (manual 13).`],
['feet', 'Presser feet', 'Machine', ['naaivoet', 'naaivoeten', 'boventransportvoet', 'glijvoet', 'ritsvoet', 'walking foot'], `| Foot | Dutch | Use it for |
| --- | --- | --- |
| Universal | Universele naaivoet | Nearly everything |
| Zip foot | Ritsvoet | Zips and piping. Clips on left or right of the needle |
| One-step buttonhole | Knoopsgatvoet | [[Buttonholes]] |
| Blind hem (F) | Blindzoomvoet | [[Blind hem]], and sewing right along an edge |
| Walking foot | Boventransportvoet | Several layers, quilting, velvet, fabric that shifts |
| Glide foot | Glijvoet | Leather, vinyl, oilcloth: anything that sticks |

All six come with the machine. A button foot does not.

**Changing:** needle and foot up, press the lever at the back. Put the new foot's pin under the slot and lower the lifter until it clicks (manual 14).

**Pressure:** more for very thick fabric, less for very thin. Usually leave it alone.`],
['clean', 'Cleaning the machine', 'Machine', ['schoonmaken', 'onderhoud', 'lint'], `After every few projects, or when you see fluff. Needle up, machine **off** and unplugged.

1. Take off the foot, the bobbin cover and the bobbin.
2. Brush out the bobbin area with the little brush.
3. For a deeper clean, unscrew the metal plate and brush underneath.
4. Put everything back.

Do not blow into it, and do not oil it (manual 25).`],
['seam', 'Sewing a straight seam', 'Technique', ['rechte naad', 'stikken', 'straight seam', 'seam guide'], `{{set:A1,m}}

1. Right sides together, edges level. Pin or clip across the seam.
2. Both threads under the foot and to the back.
3. Line the fabric edge up with the 10 mm line on the metal plate.
4. Lower the needle, then the foot. **The foot must be down.**
5. Sew a few stitches forward, a few back, then on. See [[Securing a seam]].
6. Watch the **guide line**, not the needle. Guide the fabric, never pull it.
7. Handwheel towards you to lift the needle, foot up, and pull the fabric out to the back.

Take pins out before the needle reaches them. Then press the seam: [[Pressing]].

Related: [[Seam allowance]], [[Turning a corner]]`],
['secure', 'Securing a seam', 'Technique', ['afhechten', 'aanhechten', 'backstitch', 'achteruit naaien'], `At the start and end, sew 3 or 4 stitches backwards over your own line. Hold the reverse lever down. It only goes backwards while you hold it (manual 16).

Skip it when you are basting or gathering. On leather and vinyl, leave long tails and knot them by hand, because extra holes weaken the edge.`],
['corner', 'Turning a corner', 'Technique', ['hoek', 'pivot', 'draaien'], `1. Slow down. Use the handwheel for the last stitches.
2. Stop with the needle **down** in the fabric, one seam allowance from the edge.
3. Foot up, turn the fabric round the needle, foot down.
4. Continue.

For a corner that will be turned right side out, sew one or two stitches diagonally across the point, then trim the corner to about 3 mm. It turns out sharper.`],
['topstitch', 'Topstitching', 'Technique', ['doorstikken', 'edge stitching'], `A visible line on the right side that keeps layers flat.

{{job:top}}

- Press first. Topstitching holds whatever shape is there.
- Use the edge of the foot as your guide and move the **needle position** for the distance you want.
- Speed slider low, and stop with the needle down when you need to move your hands.`],
['edges', 'Finishing raw edges', 'Technique', ['afwerken', 'rafelen', 'fraying', 'overlock'], `Woven fabric frays, inside a bag as well. Finish edges that will not be enclosed by a lining.

{{job:fray}}

Let the needle land just past the edge on the right-hand swing. If the edge curls, use the multi-step zigzag, a lower tension, or thin paper underneath.`],
['hem', 'Hems', 'Technique', ['zoom', 'omzomen', 'hemming'], `{{job:hem}}

**Double-fold hem**
1. Press 1 cm to the wrong side.
2. Fold again by the hem depth (2 to 4 cm) and press.
3. Sew 2 to 3 mm from the inner fold.

For trouser legs, take off the accessory box and slide the leg over the free arm.

To hide the stitching: [[Blind hem]].`],
['blind', 'Blind hem', 'Technique', ['blindzoom', 'blindzomen', 'invisible hem'], `{{job:hidden}}

1. Finish the raw edge (woven fabric only). Fold the hem to the wrong side and press.
2. Fold the hem back under, so about 1 cm of the finished edge sticks out. Wrong side is up.
3. Lay the fold against the guide on foot F.
4. The big swing should catch **only a thread or two** of the fold. Adjust with the screw on the foot.

(manual 19). Expect to need two or three tries on a scrap.`],
['stretch', 'Sewing stretch fabric', 'Technique', ['tricot', 'jersey', 'elastische stof', 'knits'], `The seam has to stretch as much as the fabric, or the thread snaps.

{{job:join,k}}

- Stretch needle. A universal one skips stitches.
- Do not pull. If the seam goes wavy, lower the foot pressure or use the walking foot.
- Never start right on the edge, because thin knits get sucked in. Start 1 cm in, or on a scrap.`],
['zip', 'Zip in a lined pouch', 'Technique', ['rits', 'ritssluiting', 'zipper pouch', 'etui'], `{{set:zip,A1,m}}

1. Outer fabric right side **up**. Zip on top, teeth **down**, edges level.
2. Lining on top, right side **down**. The zip is now the filling of a sandwich.
3. Sew about 7 mm from the edge with the [[Presser feet|zip foot]].
4. Near the slider: stop with the needle down, foot up, move the slider past, continue.
5. Fold both fabrics away from the zip, press, and [[Topstitching|topstitch]] 3 mm from the fold.
6. Repeat with the other outer and lining.
7. **Open the zip halfway** before you close the pouch, or you cannot turn it.

Buy a plastic coil zip a few centimetres too long. You can sew across the coil and cut it. Never sew across metal teeth.`],
['czip', 'Centred zip', 'Technique', ['gecentreerde rits', 'zipper in a seam'], `{{set:zip,A1,m}}

1. Right sides together. Mark where the zip ends.
2. Baste the zip section (length 4, tension 2). Sew the rest of the seam normally.
3. Press the seam open. Lay the zip face down over it and hold it with tape.
4. Turn to the right side. Sew down one side, across the bottom and up the other. Move the zip foot to the other side of the needle halfway.
5. Remove the tape and the basting.

(manual 24)`],
['boxed', 'Boxed corners', 'Technique', ['bodem', 'hoeken', 'boxed bottom', 'gusset'], `Turns a flat bag into one with a bottom.

1. Cut a square from each bottom corner. Its side is **half the finished depth**. Your design already has this in the pattern.
2. Sew the sides and the bottom, but not the cut-out edges.
3. Pull the corner open until the side seam lies on the bottom seam. The cut edges now form one straight line.
4. Fold the two seam allowances in opposite directions, so it stays flat.
5. Sew across with the normal seam allowance, twice for a bag.

Why half: the square is measured from the raw edge, and the seam allowances cancel out. A 5 cm square gives a 10 cm deep bottom.`],
['strap', 'Making straps', 'Technique', ['hengsel', 'band', 'handles'], `Cut the strip **four times** as wide as the finished strap.

1. Fold in half lengthwise, press, open.
2. Fold both long edges to that middle line, press.
3. Fold in half again. All raw edges are inside.
4. Topstitch 3 mm from both long edges, both in the same direction, or the strap twists.

{{job:strap}}`],
['lining', 'Lining and turning', 'Technique', ['voering', 'bag out', 'turning gap', 'keergat'], `1. Sew the outer bag and the lining separately. Leave a gap of 10 to 15 cm in the **bottom of the lining**.
2. Outer bag right side out. Lining wrong side out. Slide the outer **into** the lining, so right sides touch.
3. Match the side seams and sew round the top.
4. Pull everything through the gap.
5. Close the gap: fold the edges in and sew close to the edge.
6. Push the lining in, press the top, and topstitch.

Backstitch on both sides of the gap, because turning pulls hard on it.`],
['thick', 'Sewing thick layers', 'Technique', ['dikke stof', 'bulk', 'canvas', 'denim', 'afstandsplaatje', 'spacer plate'], `- Denim needle 100, stitch length 3 to 3.5, speed slider low.
- Turn the **handwheel** over the worst part instead of using the pedal.
- The foot tips when it climbs a seam, and the needle can hit it. Put the **spacer plate** (afstandsplaatje) under the high side to keep the foot level (manual 3).
- The [[Presser feet|walking foot]] stops the top layer creeping.
- Trim the layers inside the seam to different widths, so they do not all end at the same place.
- There is 6.5 mm of room under the foot. If the stack does not slide in easily, redesign the spot: move a strap or a seam a few centimetres.

Your designs show the thickest point for you.`],
['buttonhole', 'Buttonholes', 'Technique', ['knoopsgat', 'knoopsgaten'], `{{set:buttonhole,A12,m}}

1. Reinforce with [[Interfacing]]. Test on the same layers first.
2. Put the button in the back of the foot and close the holder on it.
3. Thread through the hole in the foot and under it.
4. Pull the buttonhole lever **all the way down** and push it gently away from you.
5. Sew. It goes from front to back. **It may not stop by itself: watch it and stop when it is done.**
6. Foot up, lever up.
7. Cut open from both ends to the middle. A pin across each end stops you cutting too far.

One column denser than the other: adjust the buttonhole balance screw on the side (manual 22 and 23).`],
['button', 'Sewing on a button', 'Technique', ['knoop', 'knopen aannaaien'], `{{set:button,A2,m}}

1. Lower the feed teeth with the lever at the back of the free arm.
2. Set the width to the distance between the holes.
3. Turn the handwheel by hand first. The needle must go into both holes.
4. Sew a few stitches slowly. Leave a long tail, wrap it under the button and knot it.
5. Raise the feed teeth again and turn the handwheel one full turn.

(manual 23)`],
['mend', 'Mending holes and tears', 'Technique', ['repareren', 'verstellen', 'stoppen', 'patch'], `{{job:mend}}

**Large hole:** pin a patch on the right side, sew round its edge with a zigzag, then trim the damaged fabric away from the back (manual 20).

**Tear:** put a slightly larger scrap behind it and sew over the tear in overlapping rows (manual 21).`],
['press', 'Pressing', 'Technique', ['persen', 'strijken', 'ironing'], `Press after every seam, before you sew across it. Nothing makes more difference to how the result looks.

- **Press, do not slide.** Lift the iron and put it down again.
- First flat as sewn, then open or to one side.
- Test the heat on a scrap. Use a cloth on synthetics. Never iron vinyl.`],
['allowance', 'Seam allowance', 'Technique', ['naadtoeslag', 'naad'], `The strip between the stitching and the cut edge. The designs here use **1 cm** unless you change it, and it is already included in every piece.

- Follow the 10 mm line on the metal plate.
- Dutch and German patterns often **leave it out**. Check before you cut.
- What matters most is that it is the same everywhere.`],
['interfacing', 'Interfacing', 'Fabric', ['vlieseline', 'tussenvoering', 'versteviging', 'stabiliser'], `An extra layer that makes fabric firmer. The iron-on kind has a shiny, bumpy side that goes on the wrong side of the fabric.

- Pouches from quilting cotton: medium iron-on on the outer pieces.
- Totes from canvas: usually none.
- Behind buttonholes, snaps and decorative stitches: always.

Cut it without seam allowance if you want thinner seams.`],
['grain', 'Grainline', 'Fabric', ['draadrichting', 'stofrichting', 'selvedge', 'zelfkant'], `Woven fabric barely stretches along its length, a little across, and a lot diagonally. The arrow on a pattern piece runs **parallel to the finished edge** (selvedge, zelfkant).

Straps cut along the length stretch the least.`],
['fabric', 'Choosing fabric', 'Fabric', ['stof', 'stoffen', 'fabric guide'], `| Project | Good first choice | Harder |
| --- | --- | --- |
| Pouch | Quilting cotton with interfacing | Vinyl, velvet |
| Tote | Canvas or light denim | Slippery nylon |
| Cushion | Cotton, linen | Velvet, knits |

- **Wash cotton and linen before cutting.** They shrink.
- Red and dark blue fleece and denim can stain other fabric and the machine. Wash them first (manual 17).
- Buy 10% extra. The designs here show how much you need.

See [[Needles]] and [[Grainline]].`],
['trouble', 'Troubleshooting', 'Fix', ['problemen oplossen', 'problems', 'help', 'storing'], `Try these three first. They fix most problems:
1. Rethread the top **with the foot up**: [[Threading the machine]]
2. New needle, flat side to the back, pushed fully up: [[Needles]]
3. Take the bobbin out and put it back in: [[Winding and placing the bobbin]]

| Problem | Likely cause |
| --- | --- |
| Loops or a nest underneath | Top thread is not in the tension discs or take-up lever |
| Bobbin thread shows on top | Top tension too high, or thread caught somewhere |
| Skipped stitches | Needle bent, blunt, the wrong type or not fully in |
| Needle breaks | Pulling the fabric, or a needle too thin |
| Top thread breaks | Thread caught on the spool, wrong threading, tension too high |
| Fabric puckers | Tension too high, stitch too short, or stabiliser needed |
| Fabric does not move | Foot is up, feed teeth are down, or length is 0 |
| Machine does not sew | Bobbin spindle is still to the right |
| Tangle at the start | Hold both thread ends for the first stitches |
| Loud banging | Thread is out of the take-up lever |

(manual 26 to 29)`],
['draw', 'Drawing your own pieces', 'Project', ['tekenen', 'draw', 'shapes', 'patroon tekenen', 'mirror', 'spiegelen', 'link sliders'], `Open a design, or start one with **Own drawing**, and choose **Draw a piece**.

1. Tap to place corners. Or hold and draw a line freehand: it is tidied into straight lines and smooth curves.
2. Tap the first point to close the shape, or choose Finish shape.
3. Every edge gets a letter on the drawing and its own slider. Give the sliders names you understand.

**Board width** sets how much fabric you see. **Zoom in** to place a point precisely: use the + button, pinch with two fingers, or hold Ctrl and scroll. Snapping gets finer as you zoom in, down to 1 mm. To move around, scroll, drag with two fingers, or use **Move the view**.

## Mirror
- **Left–right, top–bottom or both:** draw one half or quarter and the rest follows. The dashed line is the fold.
- **Flip** turns the piece over.
- **Cut half of them mirrored** makes left and right pieces, for example for a sleeve.

## Edges and corners
- An edge slider sets the **sewn length** of that edge, the dashed line. The piece grows or shrinks at the far end of the edge, and what lies beyond it moves along. In a rectangle the opposite edge therefore changes too.
- Tap an edge to type its length, to curve it or to add a point. Tap a corner to round it.
- Drag a corner to resize. Corners that line up move together. **Move separately** gives a corner its own position.
- **Overall size and corner positions** holds the full width and height, and the exact place of each corner.

## Link sliders
Choose **Link** next to a slider and tick the others that should follow. This works between pieces too, so a lining can follow the outer.
- **Keep proportions:** one doubles, the others double.
- **Keep the difference:** 2 cm more here is 2 cm more there.
- **Make them equal:** always the same size.

You draw the finished size, and the [[Seam allowance]] is added around it. If you drew the cutting line, set **I drew the** to cutting line. New pieces in the design then follow that choice.`],
['testfit', 'Test fit in 3D', 'Project', ['passen', 'proefpassen', '3d', 'test fit', 'seams', 'naden'], `Every design has a **Test fit** part. It sews the flat pieces together on screen, so you can see before cutting whether they fit.

## Zip pouch and tote
The seams are already filled in. Choose **Sew together in 3D**, drag the shape to turn it, and move a size slider to see what changes. Outer and lining are fitted separately.

## Your own pieces
1. Draw the pieces first. Help: [[Drawing your own pieces]]
2. Seams are made automatically where it is clear which edges belong together: cut-out corners, a front and a back, a strip or zip, a round or square base, and ends that fold shut. Edges must have the same sewn length.
3. To make a seam yourself, tap an edge, then the edge it is sewn to, and choose **Make this seam**. After that the seams of this design stay as you leave them. **Make seams automatically** fills in what is still open.
4. Your first tap is one side of the seam, every later tap joins the other side. For a strip round a bag, tap the long edge of the strip and then the three edges it follows.
5. An edge can be in more than one seam, for example when you stitch a tab or a strip over a seam that is already there. Tap its number and choose **Sew another seam on** that edge.
6. Under **Sewing order** you drag the seams into the order you sew them. That order is also used in the steps.
7. **Add a fold** makes the cloth bend along a line you choose. Tap where it starts and where it ends on the outline. Then set the direction and the angle, also while you look at the 3D shape.
8. **Use the whole outline** is for a round base. **Fold this edge in half** is for one piece of cloth folded double.

Do you need a front and a back? Set the count of the piece to 2.

## What the checks mean
- **Longer than:** the two edges of a seam do not match. Change a size, or mark the seam as gathered if you want gathers.
- **Ease in:** the difference is small enough to spread out while you pin.
- **Twists the shape:** the ends are the wrong way round. Tap the seam and choose **Swap the ends**.
- **Only fits turned over:** cut that piece mirrored, or its wrong side ends up outside.
- **Problem spots** colours cloth that is pulled tight red, and cloth with too much room blue.

Lengths are measured on the stitching line, not on the cut edge. Under **Sizes used** you see both sizes of every piece. Did you draw the line you cut along? Then choose **I drew the cutting line** there, and the [[Seam allowance]] is taken off inside your drawing instead of added around it.

The 3D shape is an approximation. It shows whether edges match and the overall shape, not exact folds or how the cloth drapes.`],
['frompdf', 'Pattern from a PDF', 'Project', ['pdf', 'import', 'upload', 'inlezen', 'patroon pdf', 'scan'], `Have a pattern as a PDF? Open **Designs** and choose **From a PDF pattern**. In a design with drawn pieces, **From a PDF** adds the pieces to that design. The file stays on your device.

## What the app does
- It finds closed outlines, in drawn and in scanned patterns, at their real size.
- It tapes sheets together: one big sheet over many pages, or parts with a dashed edge and the same letter.
- It reads names, how many to cut, main fabric or lining, the fold, and the [[Seam allowance]]. Sizes that are only written down, like “cut 2, 37 × 42 cm”, become rectangles.
- It uses the test square to check the scale.

## Check before you save
1. Untick what is not a piece.
2. Compare one size with the pattern. If it is off, correct the width and all pieces follow.
3. Is a part missing its other half? Tap the edge, choose **Tape to another edge**, and tap the edge it belongs to.
4. Cut on the fold? Tap that edge and choose **Cut on the fold here**.
5. Several sizes in one drawing? Pick the line under **Size**, or switch layers off under **How the pages are read**.

## What it leaves out
Darts, notches, pleats and the order of sewing are not taken over. Keep the PDF at hand. Seams for [[Test fit in 3D]] are only made where edges clearly match, so a bag with many parts needs you to tap the rest.`],
['projector', 'Cutting with a projector', 'Project', ['beamer', 'projector', 'projecteren', 'projection', 'snijden', 'knippen', 'calibrate', 'kalibreren'], `Open a design and choose **Project pieces**. The pieces appear on your table at real size, so you can cut along the light.

## Set up
1. Point the projector at the table and let it show the same screen as your laptop, or drag this window to the projector screen. Choose **Go full screen**.
2. Switch off anything in the projector that changes the picture by itself, such as automatic keystone or auto focus.
3. From now on, do not move the projector, the table or the zoom. If one moves, calibrate again.

## Calibrate
Use a large rectangle on your cutting mat. Type its size and drag **A, B, C and D** onto its corners. The projector may stand at an angle: the corners correct that. Check that the lines in the middle match the mat too. If only the corners match, the lens bends the picture. Use a smaller rectangle then.

## Fabric that lies higher
Light from the side lands too early on something that lies higher than the mat. Under **Fabric height**, fill in how far the top of the fabric is above the mat, in millimetres. Count every layer, and anything that lies under the fabric. Also fill in how high the lens is, and which spot is straight below it. Then measure the test square on top of the fabric.

This works best with the fabric flat. Smooth it out first.

## Cut
- Check the [[Grainline]]: the small arrow runs along the grain.
- The solid line is where you cut. The dashed line is where you sew.
- Tick **Cut** when a piece is done, and it disappears from the table.
- Is a piece larger than the light? Cut what you see and mark two corners with chalk. Slide the fabric, then drag the piece until it meets your marks.
- Keys: arrows move the chosen piece 1 mm, with Shift 1 cm. H hides the controls.`],
];

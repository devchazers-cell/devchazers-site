# Devchazers website design plan

Status: built on the redesign branch on 30 December 2026, with the evening red colours and the headline "Pick a world. Press play.". This file is kept for reference. Open `website-design-2.html`. The bar at the bottom switches pages, mobile view, colours and headline; it is not part of the website. `website-design.html` is the first design, kept for comparison.

## What changed from the first design

| Mukaram's note | Change |
|---|---|
| Large D on the homepage | Removed. The logo now appears at normal size |
| Too plain | A live 3D floating golf island opens the homepage. More game images, moving screenshots and clickable game features |
| Headline and text | Three headlines to choose from, and shorter text |
| Colours and font | Two colour sets to choose from. Headlines now use Passion One and body text uses Figtree |

## The idea

Each game is a floating world. The golf game is the first one, and the smaller islands around it hint at worlds still to come. When a new game launches, it can get its own island.

The island is studio artwork, not footage of the game. Real screenshots follow directly below it.

## Pages

Homepage, games page and game page are designed. News, contact, remove ads, privacy and terms will use the same style.

## What must happen in the build

- Games keep coming from the current admin and Supabase, so adding a game stays the same. A new game does not need an island.
- The 3D scene uses three.js, a free library. Load it after the text, show a still image on weak phones, and test it on a real low-cost Android phone. It has not been tested on one yet.
- The scene already pauses when it is off screen and stays still for people who ask for less motion.
- Shrink the images. The five golf screenshots are about 6 MB together.
- Store the fonts and three.js on the site itself.
- Give every page its own address, title and description, plus a proper "not found" page.
- Keep the admin login box from the current footer in some form. It is not shown in the design.
- Update the font section of the brand guidelines once this design is approved.

## Text to confirm

- The news text says the first games are "on the way", but the golf game is already out.
- The "24/7 Player Support" claim was left out because support replies within 24 hours.

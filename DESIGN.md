---
name: Virtual Christmas Tree
description: A shared tree in an illustrated cabin, with a handwritten greeting and warm paper for making an ornament.
colors:
  berry: "#931a28"
  berry-hover: "#77121e"
  gold: "#ffdfaa"
  ivory: "#fffae9"
  paper: "#fff7e8"
  ink: "#341c17"
  muted: "#6f5549"
  line: "#63241635"
  wash: "#8b412308"
  field: "#fffcf5"
  button-text: "#fffaee"
  cabin: "#211109"
  overlay: "#1b090859"
typography:
  display:
    fontFamily: "Lettering, cursive"
    fontSize: "clamp(34px, 3.8vw, 74px)"
    fontWeight: 400
    lineHeight: 1.2
  headline:
    fontFamily: "Newsreader, Georgia, serif"
    fontSize: "clamp(34px, 4vw, 62px)"
    fontWeight: 480
    lineHeight: 1.02
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Newsreader, Georgia, serif"
    fontSize: "32px"
    fontWeight: 480
    lineHeight: 1.08
    letterSpacing: "-0.03em"
  ribbon:
    fontFamily: "Newsreader, Georgia, serif"
    fontSize: "min(22px, 5.65vw)"
    fontWeight: 530
    lineHeight: 1
    letterSpacing: "-0.018em"
  body:
    fontFamily: "Hanken, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 430
    lineHeight: 1.45
  label:
    fontFamily: "Hanken, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 610
    lineHeight: 1.45
    letterSpacing: "-0.01em"
  action:
    fontFamily: "Hanken, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 650
    lineHeight: 1.45
    letterSpacing: "-0.01em"
rounded:
  control: "8px"
  paper: "14px"
  sheet: "16px"
  circle: "50%"
spacing:
  icon-gap: "8px"
  row: "10px"
  inset: "12px"
  gutter: "20px"
  editor: "24px"
  dialog: "28px"
components:
  ribbon:
    width: "min(362px, 91vw)"
    textColor: "{colors.ivory}"
    typography: "{typography.ribbon}"
  button-primary:
    backgroundColor: "{colors.berry}"
    textColor: "{colors.button-text}"
    typography: "{typography.action}"
    rounded: "{rounded.control}"
    padding: "0 20px"
  button-primary-hover:
    backgroundColor: "{colors.berry-hover}"
  button-soft:
    backgroundColor: "{colors.wash}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    typography: "{typography.label}"
    padding: "0 20px"
  button-text:
    textColor: "{colors.ink}"
    padding: "0"
  field:
    backgroundColor: "{colors.field}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "10px 13px"
  navigation:
    backgroundColor: "{colors.overlay}"
    textColor: "{colors.ivory}"
    rounded: "{rounded.control}"
    typography: "{typography.label}"
    padding: "0 16px 0 11px"
  search:
    size: "44px"
    rounded: "{rounded.circle}"
    backgroundColor: "{colors.overlay}"
    textColor: "{colors.ivory}"
  dialog:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.paper}"
    padding: "{spacing.dialog}"
    width: "min(438px, calc(100% - 32px))"
---

# Design System: Virtual Christmas Tree

## Overview

**Creative North Star: "A Christmas card from the cabin"**

The illustrated room fills the screen. Ivory handwriting sits against the rafters, and the folded red ribbon echoes the gifts beneath the tree.

Each ornament carries a short story signed in gold. Warm paper appears when someone needs to read instructions, search or edit their contribution.

**Key Characteristics:**

- A softly lit evergreen framed by the cabin.
- One folded ribbon with fine gold stitching.
- Dark ink on warm paper for forms and instructions.

## Colors

### Primary

Berry fills the main paper action and darkens on hover. Pale button text keeps its label distinct.

### Secondary

Gold marks signatures, keyboard focus in the cabin and progress through the stories.

### Neutral

Ivory lettering sits over dark wood. A translucent brown overlay backs navigation. Paper carries ink for instructions and muted brown for supporting text. A thin brown line separates the lighter fields and outlines washed buttons.

**The Focus Rule.** Use a gold outline over the cabin and a berry outline on paper.

## Typography

Great Vibes loads as Lettering. Newsreader sets story headlines, dialog titles and the ribbon. Hanken Grotesk loads as Hanken for text and controls.

In portrait, the greeting scales with both viewport dimensions. Story headings scale from 29px to 53px, with a smaller setting for short screens. Story text spans up to 36ch in portrait and 38ch on wide screens. Dialog titles step down to 28px at widths up to 600px.

**The Signature Rule.** Reserve calligraphy for the greeting and the contributor’s name.

## Layout

The scene fills the dynamic viewport. In wide layouts the reader and editor sit on the right, up to 490px wide. At aspect ratios of 94:100 or narrower, stories center beneath the ornament and the editor becomes a bottom sheet. The sheet usually occupies up to 60dvh and can grow to 70dvh on very short phones. Its fields scroll independently of the publish action.

Rows use a 10px gap. Phone dialogs leave at least 16px on either side and use 25px vertical and 22px horizontal padding. Respect the bottom safe area.

## Elevation & Depth

The cabin darkens at its edges. A masked blur keeps the selected ornament sharp. Dialogs add a dim, blurred backdrop and a broad brown shadow. The ribbon casts a shorter shadow that follows its folds.

## Shapes

Paper has rounded corners. The bottom sheet rounds only its top corners. Fields and rectangular actions share a tighter curve. Search, paging controls and color swatches are circles.

## Components

- **Ribbon.** A curved SVG with mirrored tails frames the ornament icon and serif label. Hover lifts it by 2px.
- **Paper actions.** The solid button and outlined alternative share a 49px minimum height by default. Text actions use an icon or plain label. Pressing a control scales it to 97.5%.
- **Fields.** A one-pixel inset line defines the edge. The editor draws the focus ring inside each field.
- **Navigation.** A translucent back button and circular search control sit over the scene. Pager arrows flank a gold meter and tabular numbers.
- **Dialogs.** A serif heading introduces the task. Numbered instructions use berry numerals. Supporting notes sit below the actions.

## Do's and Don'ts

- **Do** keep the selected miniature visible above the portrait editor.
- **Do** switch off transitions, snowfall and camera travel for reduced motion.
- **Don't** repeat the folded ribbon on secondary actions.
- **Don't** use script for instructions or field labels.

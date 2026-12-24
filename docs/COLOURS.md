# Colour themes

Default: **Sky**. Pale blue headers, white cards, soft blue for links and choices, one peach action per screen, and a light stage behind the muscle body.

Why:
- Studies on colour and exercise disagree. Green gave a better mood and lower felt effort in one cycling study (https://pubmed.ncbi.nlm.nih.gov/22857379/), but higher felt effort when running in another (https://pmc.ncbi.nlm.nih.gov/articles/PMC6379348). So no colour is chosen as a performance aid.
- Dark text on a light background is easier to read, most of all at small sizes (https://www.nngroup.com/articles/dark-mode/). People split about evenly between light, dark and both (https://nngroup.com/articles/dark-mode-users-issues), so dark themes are offered.
- Design guides link orange with energy (https://www.uxpin.com/studio/blog/color-schemes-in-design/), and most exercise apps use red and orange (https://decode.agency/article/choose-color-palette-for-apps). Here red-orange already means "this muscle works", so only the one start button is warm, in a soft peach, and blue does the rest. Blue and orange also stay apart for most colour-blind people.

Others, in Profile: Sage and Blossom (light), Black (black and lime), Night (dark blue), Midnight (light with navy and orange). `tests/theme.test.ts` checks that all text has a contrast of 4.5 to 1 or better in every theme.

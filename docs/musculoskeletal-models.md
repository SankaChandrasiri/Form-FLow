# Musculoskeletal models for FormFlow

**Bottom line:** no single model does everything. Use BodyParts3D for the visible muscles, and use published biomechanics data to control how the figure is proportioned and how it moves. The refined figure (v2) is built this way.

## Which models exist, and what each is good for

| Model | What it gives | Use in a paid app? | Role for FormFlow |
|---|---|---|---|
| [BodyParts3D](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html) | A separate mesh for each muscle and bone, one male body | Yes with credit: CC BY 4.0 (page updated 27 Feb 2025) | The visible figure |
| [Rajagopal 2016, OpenSim](https://pmc.ncbi.nlm.nih.gov/articles/PMC5507211) | 37 degrees of freedom, 80 leg muscle-tendon units; the upper body is driven by 17 torque actuators, not muscles | Licence not checked | Reference for leg joints |
| [Lai 2017](https://pmc.ncbi.nlm.nih.gov/articles/PMC5989715) | Extends it to 120° hip and 140° knee flexion | Licence not checked | Cycling, lunges |
| [Catelli 2019](https://simtk.org/projects/high-hip-flex) | Extends it to 138° hip and 145° knee flexion, made for squats | Licence not checked | Best reference for deep squats |
| [Seth 2019 shoulder model](https://pmc.ncbi.nlm.nih.gov/articles/PMC6856649) | Shoulder blade moves separately from the arm; includes trapezius, serratus and rhomboids | Licence not checked | Reference for presses, raises, pull-ups |
| [SKEL 2023](https://skel.is.tue.mpg.de/license.html) | Body surface with a biomechanical skeleton inside | **No**, non-commercial only without a separate agreement | Do not use |

OpenSim models describe muscles as lines of force, so they cannot supply the look. They can supply correct movement.

## What was changed, and the evidence

| Item | First proposal | Published value | Refined v2 |
|---|---|---|---|
| Hip bend, bottom of squat | 134° | [112 ± 8°](https://pmc.ncbi.nlm.nih.gov/articles/PMC8217455) (25 lifters); [116°](https://ntrs.nasa.gov/api/citations/20150020811/downloads/20150020811.pdf) (NASA, parallel) | 120° |
| Knee bend | 113° | 125 ± 7°; 128° (same sources) | 123° |
| Knees opened outward | 27° | 14 ± 8°; 31° | 27° |
| Ankle bend | 33° | 34° parallel, 39° deep (NASA) | 39° |
| Female shoulder width ÷ height | 0.208 | about 0.226 (36.7 cm; height assumed 162 cm) | 0.223 |
| Female hip width ÷ height, relative to male | +4% | [+3%](https://pmc.ncbi.nlm.nih.gov/articles/PMC3011859/table/T1) | +3% |
| Shoulder blade when the arm lifts | fixed 8–10° | [0.43° per 1° at the shoulder joint](https://pmc.ncbi.nlm.nih.gov/articles/PMC2841046) | follows this ratio, starting after the first 15° |

Angles are for the male figure; the female figure is within about 1°.

**Muscle size.** In a study of 31 male and 22 female sprinters, men's muscles relative to body mass were larger by 19% (quadriceps) and 17% (gluteus maximus), with no difference for the calves as a group ([source](https://pmc.ncbi.nlm.nih.gov/articles/PMC11365543/)). The female figure now has leaner thighs but full calves, instead of being evenly thinner.

**Muscle bulge.** Muscles now thicken as they shorten and thin as they stretch, keeping roughly constant volume. This is a visual approximation, not a force simulation.

## Limits

- The squat leans forward less (32°) than one study's 49 ± 12°. That study measures the torso differently, so the two are not directly comparable. Have a coach look at it.
- The female figure is adapted from the male scan. A [2024 review](https://arxiv.org/pdf/2411.00071v3) reports that current musculoskeletal models do not accurately represent female muscle either.
- The squat, curl and lateral raise are posed, and only the squat was checked against published joint angles. The other 28 exercises are not done.
- Colours show which muscles an exercise targets. They are not measured activation.
- The downloaded copy of BodyParts3D is labelled with the older share-alike licence (CC BY-SA 2.1 Japan). Replace it with the publisher's own files before release and confirm the licence. The publisher's page does not say which data versions it covers.
- Some figures were read through page summaries rather than the full papers. Speed on a real phone has not been tested.

# Recipe photo prompts

Prompts for the recipe photos, one per meal. Paste a prompt into an image tool, check the result against "Look for", then save it under the file name shown.

## Where finished photos go

- Folder: `src/photos/`
- Name: `<recipe id>-<number>.webp`. The number is 1, 2 or 3: the meal's place in the recipe's `starters` list. `.jpg` and `.png` work too.
- Shape: vertical, 4:5, about 1,200 pixels wide, under 300 KB, with the bowl in the middle.
- Alt text: add one line for the photo in `src/photos/alt.json`, saying what the photo shows. `npm test` fails without it.
- The welcome screen uses `src/photos/welcome.webp`, if it exists.

A photo appears only for that exact meal. If someone swaps an ingredient, the app shows "Photo to come". Beside each photo the app says "AI-generated image. Your dish may look different."

Add photos in their own pull request. Nothing here calls an image service.

## Batch 1

### 1. Soy-ginger chicken with carrot and rice

- Recipe id: `soy-ginger-braise`
- File name: `soy-ginger-braise-1.webp`
- Look for: 6 pieces of chicken, orange carrot chunks, plain green chye sim, white rice

```text
Create a new food photo: Soy-ginger chicken with carrot and rice. In the bowl: 160 g chicken thigh (raw weight), braised in 6 glossy brown pieces of about 4 cm; 100 g carrot in soft 2 cm chunks; 100 g boiled chye sim in 5 cm lengths, on one side; about 130 g cooked white jasmine rice (from 60 g dry), on the other side. A thin, glossy soy and ginger braising sauce with a few thin slices of ginger. Photorealistic, home-cooked, slightly uneven, freshly cooked and appetising. One serving in the same plain, round, shallow white 20 cm bowl on a pale wood table. A folded leaf-green linen napkin and a glass of water sit behind it, with green plants by a bright window out of focus. Fresh morning daylight from the left. Camera at seated eye level, about 40 degrees above the bowl. The whole bowl is in frame, in the middle, with plain space above it. Vertical, 4:5. Show only the food listed. No spring onion, coriander, chilli, sesame, nuts, lemon or other garnish. No text, logos, packaging, hands or people.
```

### 2. Chicken and broccoli stir-fry

- Recipe id: `garlic-oyster-stir-fry`
- File name: `garlic-oyster-stir-fry-1.webp`
- Look for: thin chicken slices, 6 or 7 broccoli florets, white rice, no carrot or capsicum

```text
Create a new food photo: Chicken and broccoli stir-fry. Use the same table, bowl, light and camera angle as the last photo, but clear the bowl completely and put only this meal in it. In the bowl: 150 g chicken breast (raw weight), stir-fried in thin 5 mm slices; 100 g bright green broccoli in 6 or 7 small florets; about 130 g cooked white jasmine rice (from 60 g dry), on one side. A light coat of brown oyster sauce with small bits of chopped garlic. Photorealistic, home-cooked, slightly uneven, freshly cooked and appetising. One serving in the same plain, round, shallow white 20 cm bowl on a pale wood table. A folded leaf-green linen napkin and a glass of water sit behind it, with green plants by a bright window out of focus. Fresh morning daylight from the left. Camera at seated eye level, about 40 degrees above the bowl. The whole bowl is in frame, in the middle, with plain space above it. Vertical, 4:5. Show only the food listed. No spring onion, coriander, chilli, sesame, nuts, lemon or other garnish. No text, logos, packaging, hands or people.
```

### 3. Chicken and kidney bean pasta

- Recipe id: `tomato-bean-mince`
- File name: `tomato-bean-mince-1.webp`
- Look for: pasta, small pale mince, whole red beans, no cheese and no basil

```text
Create a new food photo: Chicken and kidney bean pasta. Use the same table, bowl, light and camera angle as the last photo, but clear the bowl completely and put only this meal in it. In the bowl: about 155 g cooked short pasta tubes (from 70 g dry); 140 g minced chicken (raw weight), browned and broken up small; 80 g red kidney beans; 200 g tomato and 50 g onion, chopped and cooked down into a thick sauce. The mince sauce sits on top of the pasta, with a little black pepper. Photorealistic, home-cooked, slightly uneven, freshly cooked and appetising. One serving in the same plain, round, shallow white 20 cm bowl on a pale wood table. A folded leaf-green linen napkin and a glass of water sit behind it, with green plants by a bright window out of focus. Fresh morning daylight from the left. Camera at seated eye level, about 40 degrees above the bowl. The whole bowl is in frame, in the middle, with plain space above it. Vertical, 4:5. Show only the food listed. No spring onion, coriander, chilli, sesame, nuts, lemon or other garnish. No text, logos, packaging, hands or people.
```

### 4. Sliced fish bee hoon soup

- Recipe id: `ginger-tomato-soup`
- File name: `ginger-tomato-soup-1.webp`
- Look for: white fish slices, tomato wedges, chye sim, thin white noodles, clear soup

```text
Create a new food photo: Sliced fish bee hoon soup. Use the same table, bowl, light and camera angle as the last photo, but clear the bowl completely and put only this meal in it. In the bowl: 150 g white fish fillet (raw weight) in opaque 1 cm slices; 120 g tomato in soft wedges; 100 g chye sim in 5 cm lengths; thin white rice vermicelli (bee hoon) from 60 g dry, about 150 g once soaked. Clear, light ginger and tomato broth, with a few thin slices of ginger and a little pepper. The fish sits on top of the noodles, above the broth. Photorealistic, home-cooked, slightly uneven, freshly cooked and appetising. One serving in the same plain, round, shallow white 20 cm bowl on a pale wood table. A folded leaf-green linen napkin and a glass of water sit behind it, with green plants by a bright window out of focus. Fresh morning daylight from the left. Camera at seated eye level, about 40 degrees above the bowl. The whole bowl is in frame, in the middle, with plain space above it. Vertical, 4:5. Show only the food listed. No spring onion, coriander, chilli, sesame, nuts, lemon or other garnish. No text, logos, packaging, hands or people.
```

### 5. Tomato and egg with rice

- Recipe id: `tomato-egg-stir-fry`
- File name: `tomato-egg-stir-fry-1.webp`
- Look for: yellow egg curds, red tomato wedges, white rice, nothing green

```text
Create a new food photo: Tomato and egg with rice. Use the same table, bowl, light and camera angle as the last photo, but clear the bowl completely and put only this meal in it. In the bowl: 3 eggs (150 g) in soft, fully set scrambled curds; 250 g tomato in soft, saucy wedges; about 130 g cooked white jasmine rice (from 60 g dry), on one side. The egg and tomato are folded together in a light tomato sauce. Photorealistic, home-cooked, slightly uneven, freshly cooked and appetising. One serving in the same plain, round, shallow white 20 cm bowl on a pale wood table. A folded leaf-green linen napkin and a glass of water sit behind it, with green plants by a bright window out of focus. Fresh morning daylight from the left. Camera at seated eye level, about 40 degrees above the bowl. The whole bowl is in frame, in the middle, with plain space above it. Vertical, 4:5. Show only the food listed. No spring onion, coriander, chilli, sesame, nuts, lemon or other garnish. No text, logos, packaging, hands or people.
```

### 6. Chickpea and spinach curry with rice

- Recipe id: `spinach-tomato-curry`
- File name: `spinach-tomato-curry-1.webp`
- Look for: whole chickpeas, dark green spinach, one spoonful of white yoghurt, white rice

```text
Create a new food photo: Chickpea and spinach curry with rice. Use the same table, bowl, light and camera angle as the last photo, but clear the bowl completely and put only this meal in it. In the bowl: 180 g chickpeas; 180 g tomato and 50 g onion, cooked down into the curry; 100 g wilted spinach stirred through; an 80 g spoonful of plain Greek yoghurt on top of the curry; about 130 g cooked white jasmine rice (from 60 g dry), on one side. A thick, golden-brown curry sauce. Photorealistic, home-cooked, slightly uneven, freshly cooked and appetising. One serving in the same plain, round, shallow white 20 cm bowl on a pale wood table. A folded leaf-green linen napkin and a glass of water sit behind it, with green plants by a bright window out of focus. Fresh morning daylight from the left. Camera at seated eye level, about 40 degrees above the bowl. The whole bowl is in frame, in the middle, with plain space above it. Vertical, 4:5. Show only the food listed. No spring onion, coriander, chilli, sesame, nuts, lemon or other garnish. No text, logos, packaging, hands or people.
```

### 7. Ginger-soy salmon with broccoli and rice

- Recipe id: `ginger-soy-fish`
- File name: `ginger-soy-fish-1.webp`
- Look for: one piece of salmon, 6 or 7 broccoli florets, white rice, no lemon

```text
Create a new food photo: Ginger-soy salmon with broccoli and rice. Use the same table, bowl, light and camera angle as the last photo, but clear the bowl completely and put only this meal in it. In the bowl: one 150 g salmon fillet (raw weight), baked whole, opaque and just flaking; 100 g bright green broccoli in 6 or 7 small florets; about 130 g cooked white jasmine rice (from 60 g dry), on one side. A thin, glossy ginger-soy sauce spooned over the salmon, with a little grated ginger. Photorealistic, home-cooked, slightly uneven, freshly cooked and appetising. One serving in the same plain, round, shallow white 20 cm bowl on a pale wood table. A folded leaf-green linen napkin and a glass of water sit behind it, with green plants by a bright window out of focus. Fresh morning daylight from the left. Camera at seated eye level, about 40 degrees above the bowl. The whole bowl is in frame, in the middle, with plain space above it. Vertical, 4:5. Show only the food listed. No spring onion, coriander, chilli, sesame, nuts, lemon or other garnish. No text, logos, packaging, hands or people.
```

### 8. Egg fried rice with mixed vegetables

- Recipe id: `egg-fried-rice`
- File name: `egg-fried-rice-1.webp`
- Look for: separate rice grains, yellow egg pieces, peas, carrot cubes and corn, no meat or prawns

```text
Create a new food photo: Egg fried rice with mixed vegetables. Use the same table, bowl, light and camera angle as the last photo, but clear the bowl completely and put only this meal in it. In the bowl: about 140 g cooked jasmine rice (from 65 g dry), fried; 2 eggs (100 g) scrambled into small, fully set pieces; 100 g frozen mixed vegetables: peas, small carrot cubes and sweetcorn; 30 g onion, chopped small. Everything is tossed together, lightly browned by soy and oyster sauce. Photorealistic, home-cooked, slightly uneven, freshly cooked and appetising. One serving in the same plain, round, shallow white 20 cm bowl on a pale wood table. A folded leaf-green linen napkin and a glass of water sit behind it, with green plants by a bright window out of focus. Fresh morning daylight from the left. Camera at seated eye level, about 40 degrees above the bowl. The whole bowl is in frame, in the middle, with plain space above it. Vertical, 4:5. Show only the food listed. No spring onion, coriander, chilli, sesame, nuts, lemon or other garnish. No text, logos, packaging, hands or people.
```

## Batch 2

### 9. Soy-ginger tofu with mushrooms

- Recipe id: `soy-ginger-braise`
- File name: `soy-ginger-braise-2.webp`
- Look for: 7 tofu cubes, mushrooms, dark green kai lan, brown rice

```text
Create a new food photo: Soy-ginger tofu with mushrooms. In the bowl: 200 g firm tofu, braised in 7 browned cubes of about 3 cm; 100 g mushrooms, the larger ones halved; 100 g boiled kai lan, thin-sliced stems and 5 cm leaves, on one side; about 150 g cooked brown rice (from 60 g dry), on the other side. A thin, glossy soy and ginger braising sauce with a few thin slices of ginger. Photorealistic, home-cooked, slightly uneven, freshly cooked and appetising. One serving in the same plain, round, shallow white 20 cm bowl on a pale wood table. A folded leaf-green linen napkin and a glass of water sit behind it, with green plants by a bright window out of focus. Fresh morning daylight from the left. Camera at seated eye level, about 40 degrees above the bowl. The whole bowl is in frame, in the middle, with plain space above it. Vertical, 4:5. Show only the food listed. No spring onion, coriander, chilli, sesame, nuts, lemon or other garnish. No text, logos, packaging, hands or people.
```

### 10. Prawn and capsicum soba

- Recipe id: `garlic-oyster-stir-fry`
- File name: `garlic-oyster-stir-fry-2.webp`
- Look for: about 10 prawns, red capsicum strips, spinach, brown noodles

```text
Create a new food photo: Prawn and capsicum soba. Use the same table, bowl, light and camera angle as the last photo, but clear the bowl completely and put only this meal in it. In the bowl: 150 g peeled prawns (raw weight), about 10, pink and firm; 100 g red capsicum in strips; 100 g just-cooked spinach; brown buckwheat soba from 60 g dry, about 150 g once boiled. A light coat of brown oyster sauce with small bits of chopped garlic. Photorealistic, home-cooked, slightly uneven, freshly cooked and appetising. One serving in the same plain, round, shallow white 20 cm bowl on a pale wood table. A folded leaf-green linen napkin and a glass of water sit behind it, with green plants by a bright window out of focus. Fresh morning daylight from the left. Camera at seated eye level, about 40 degrees above the bowl. The whole bowl is in frame, in the middle, with plain space above it. Vertical, 4:5. Show only the food listed. No spring onion, coriander, chilli, sesame, nuts, lemon or other garnish. No text, logos, packaging, hands or people.
```

### 11. Beef and mushroom mince with rice

- Recipe id: `tomato-bean-mince`
- File name: `tomato-bean-mince-2.webp`
- Look for: brown mince, chopped mushrooms, tomato sauce, white rice, no beans

```text
Create a new food photo: Beef and mushroom mince with rice. Use the same table, bowl, light and camera angle as the last photo, but clear the bowl completely and put only this meal in it. In the bowl: 140 g lean minced beef (raw weight), browned and broken up small; 80 g mushrooms, chopped; 200 g tomato and 50 g onion, chopped and cooked down into a thick sauce; about 130 g cooked white jasmine rice (from 60 g dry), on one side. A thick tomato mince sauce with a little black pepper. Photorealistic, home-cooked, slightly uneven, freshly cooked and appetising. One serving in the same plain, round, shallow white 20 cm bowl on a pale wood table. A folded leaf-green linen napkin and a glass of water sit behind it, with green plants by a bright window out of focus. Fresh morning daylight from the left. Camera at seated eye level, about 40 degrees above the bowl. The whole bowl is in frame, in the middle, with plain space above it. Vertical, 4:5. Show only the food listed. No spring onion, coriander, chilli, sesame, nuts, lemon or other garnish. No text, logos, packaging, hands or people.
```

### 12. Salmon and mushroom soba soup

- Recipe id: `ginger-tomato-soup`
- File name: `ginger-tomato-soup-2.webp`
- Look for: pink salmon slices, tomato, sliced mushrooms, brown noodles, clear soup, no leafy greens

```text
Create a new food photo: Salmon and mushroom soba soup. Use the same table, bowl, light and camera angle as the last photo, but clear the bowl completely and put only this meal in it. In the bowl: 150 g salmon fillet (raw weight) in opaque pink 1 cm slices; 120 g tomato in soft wedges; 60 g mushrooms, sliced; brown buckwheat soba from 60 g dry, about 150 g once boiled. Clear, light ginger and tomato broth, with a few thin slices of ginger and a little pepper. The salmon sits on top of the noodles, above the broth. Photorealistic, home-cooked, slightly uneven, freshly cooked and appetising. One serving in the same plain, round, shallow white 20 cm bowl on a pale wood table. A folded leaf-green linen napkin and a glass of water sit behind it, with green plants by a bright window out of focus. Fresh morning daylight from the left. Camera at seated eye level, about 40 degrees above the bowl. The whole bowl is in frame, in the middle, with plain space above it. Vertical, 4:5. Show only the food listed. No spring onion, coriander, chilli, sesame, nuts, lemon or other garnish. No text, logos, packaging, hands or people.
```

### 13. High-protein tomato egg with greens

- Recipe id: `tomato-egg-stir-fry`
- File name: `tomato-egg-stir-fry-2.webp`
- Look for: plenty of pale egg, tomato wedges, chye sim, white rice

```text
Create a new food photo: High-protein tomato egg with greens. Use the same table, bowl, light and camera angle as the last photo, but clear the bowl completely and put only this meal in it. In the bowl: 3 eggs (150 g) beaten with 100 g egg whites, in a generous amount of soft, pale yellow, fully set scrambled curds; 250 g tomato in soft, saucy wedges; 100 g chye sim in 5 cm lengths, cooked through the dish; about 130 g cooked white jasmine rice (from 60 g dry), on one side. Everything is folded together in a light tomato sauce. Photorealistic, home-cooked, slightly uneven, freshly cooked and appetising. One serving in the same plain, round, shallow white 20 cm bowl on a pale wood table. A folded leaf-green linen napkin and a glass of water sit behind it, with green plants by a bright window out of focus. Fresh morning daylight from the left. Camera at seated eye level, about 40 degrees above the bowl. The whole bowl is in frame, in the middle, with plain space above it. Vertical, 4:5. Show only the food listed. No spring onion, coriander, chilli, sesame, nuts, lemon or other garnish. No text, logos, packaging, hands or people.
```

### 14. Lentil and spinach curry with sweet potato

- Recipe id: `spinach-tomato-curry`
- File name: `spinach-tomato-curry-2.webp`
- Look for: small brown lentils, spinach, orange sweet potato, no rice and no yoghurt

```text
Create a new food photo: Lentil and spinach curry with sweet potato. Use the same table, bowl, light and camera angle as the last photo, but clear the bowl completely and put only this meal in it. In the bowl: about 170 g soft cooked brown lentils (from 70 g dry); 180 g tomato and 50 g onion, cooked down into the curry; 100 g wilted spinach stirred through; 200 g sweet potato in soft orange 3 cm chunks, on one side. A thick, golden-brown curry sauce. Photorealistic, home-cooked, slightly uneven, freshly cooked and appetising. One serving in the same plain, round, shallow white 20 cm bowl on a pale wood table. A folded leaf-green linen napkin and a glass of water sit behind it, with green plants by a bright window out of focus. Fresh morning daylight from the left. Camera at seated eye level, about 40 degrees above the bowl. The whole bowl is in frame, in the middle, with plain space above it. Vertical, 4:5. Show only the food listed. No spring onion, coriander, chilli, sesame, nuts, lemon or other garnish. No text, logos, packaging, hands or people.
```

### 15. Ginger-soy white fish with French beans and potato

- Recipe id: `ginger-soy-fish`
- File name: `ginger-soy-fish-2.webp`
- Look for: one piece of white fish, green beans, potato chunks with skin, no lemon

```text
Create a new food photo: Ginger-soy white fish with French beans and potato. Use the same table, bowl, light and camera angle as the last photo, but clear the bowl completely and put only this meal in it. In the bowl: one 150 g white fish fillet (raw weight), baked whole, opaque and just flaking; 100 g French beans in 4 cm lengths; 200 g boiled potato in 3 cm chunks, skin on, on one side. A thin, glossy ginger-soy sauce spooned over the fish, with a little grated ginger. Photorealistic, home-cooked, slightly uneven, freshly cooked and appetising. One serving in the same plain, round, shallow white 20 cm bowl on a pale wood table. A folded leaf-green linen napkin and a glass of water sit behind it, with green plants by a bright window out of focus. Fresh morning daylight from the left. Camera at seated eye level, about 40 degrees above the bowl. The whole bowl is in frame, in the middle, with plain space above it. Vertical, 4:5. Show only the food listed. No spring onion, coriander, chilli, sesame, nuts, lemon or other garnish. No text, logos, packaging, hands or people.
```

### 16. Prawn egg fried rice

- Recipe id: `egg-fried-rice`
- File name: `egg-fried-rice-2.webp`
- Look for: about 7 prawns, egg pieces, peas, carrot cubes and corn

```text
Create a new food photo: Prawn egg fried rice. Use the same table, bowl, light and camera angle as the last photo, but clear the bowl completely and put only this meal in it. In the bowl: about 140 g cooked jasmine rice (from 65 g dry), fried; 2 eggs (100 g) scrambled into small, fully set pieces; 100 g peeled prawns (raw weight), about 7, pink and firm; 100 g frozen mixed vegetables: peas, small carrot cubes and sweetcorn; 30 g onion, chopped small. Everything is tossed together, lightly browned by soy and oyster sauce. Photorealistic, home-cooked, slightly uneven, freshly cooked and appetising. One serving in the same plain, round, shallow white 20 cm bowl on a pale wood table. A folded leaf-green linen napkin and a glass of water sit behind it, with green plants by a bright window out of focus. Fresh morning daylight from the left. Camera at seated eye level, about 40 degrees above the bowl. The whole bowl is in frame, in the middle, with plain space above it. Vertical, 4:5. Show only the food listed. No spring onion, coriander, chilli, sesame, nuts, lemon or other garnish. No text, logos, packaging, hands or people.
```

## Batch 3

### 17. Soy-ginger tempeh with cabbage

- Recipe id: `soy-ginger-braise`
- File name: `soy-ginger-braise-3.webp`
- Look for: 8 tempeh slices, pale green cabbage, white rice, no leafy greens on the side

```text
Create a new food photo: Soy-ginger tempeh with cabbage. In the bowl: 130 g tempeh, braised in 8 browned slices, 1 cm thick; 100 g soft cabbage in 4 cm pieces; about 130 g cooked white jasmine rice (from 60 g dry), on one side. A thin, glossy soy and ginger braising sauce with a few thin slices of ginger. Photorealistic, home-cooked, slightly uneven, freshly cooked and appetising. One serving in the same plain, round, shallow white 20 cm bowl on a pale wood table. A folded leaf-green linen napkin and a glass of water sit behind it, with green plants by a bright window out of focus. Fresh morning daylight from the left. Camera at seated eye level, about 40 degrees above the bowl. The whole bowl is in frame, in the middle, with plain space above it. Vertical, 4:5. Show only the food listed. No spring onion, coriander, chilli, sesame, nuts, lemon or other garnish. No text, logos, packaging, hands or people.
```

### 18. Beef and French bean bee hoon

- Recipe id: `garlic-oyster-stir-fry`
- File name: `garlic-oyster-stir-fry-3.webp`
- Look for: thin beef slices, green beans, thin white noodles

```text
Create a new food photo: Beef and French bean bee hoon. Use the same table, bowl, light and camera angle as the last photo, but clear the bowl completely and put only this meal in it. In the bowl: 150 g lean beef (raw weight), stir-fried in thin 5 mm slices, browned all over; 100 g French beans in 4 cm lengths; thin white rice vermicelli (bee hoon) from 60 g dry, about 150 g once soaked. A light coat of brown oyster sauce with small bits of chopped garlic. Photorealistic, home-cooked, slightly uneven, freshly cooked and appetising. One serving in the same plain, round, shallow white 20 cm bowl on a pale wood table. A folded leaf-green linen napkin and a glass of water sit behind it, with green plants by a bright window out of focus. Fresh morning daylight from the left. Camera at seated eye level, about 40 degrees above the bowl. The whole bowl is in frame, in the middle, with plain space above it. Vertical, 4:5. Show only the food listed. No spring onion, coriander, chilli, sesame, nuts, lemon or other garnish. No text, logos, packaging, hands or people.
```

### 19. Tempeh and chickpea sweet potato bowl

- Recipe id: `tomato-bean-mince`
- File name: `tomato-bean-mince-3.webp`
- Look for: crumbled tempeh, chickpeas, spinach, orange sweet potato, no meat and no rice

```text
Create a new food photo: Tempeh and chickpea sweet potato bowl. Use the same table, bowl, light and camera angle as the last photo, but clear the bowl completely and put only this meal in it. In the bowl: 130 g tempeh, crumbled small and browned; 80 g chickpeas; 80 g spinach, chopped and wilted; 200 g tomato and 50 g onion, chopped and cooked down into a thick sauce; 200 g sweet potato in soft orange 3 cm chunks, on one side. A thick tomato sauce with a little black pepper. Photorealistic, home-cooked, slightly uneven, freshly cooked and appetising. One serving in the same plain, round, shallow white 20 cm bowl on a pale wood table. A folded leaf-green linen napkin and a glass of water sit behind it, with green plants by a bright window out of focus. Fresh morning daylight from the left. Camera at seated eye level, about 40 degrees above the bowl. The whole bowl is in frame, in the middle, with plain space above it. Vertical, 4:5. Show only the food listed. No spring onion, coriander, chilli, sesame, nuts, lemon or other garnish. No text, logos, packaging, hands or people.
```

### 20. Silken tofu and spinach soup with rice

- Recipe id: `ginger-tomato-soup`
- File name: `ginger-tomato-soup-3.webp`
- Look for: about 10 white tofu cubes, tomato, spinach, rice in clear soup

```text
Create a new food photo: Silken tofu and spinach soup with rice. Use the same table, bowl, light and camera angle as the last photo, but clear the bowl completely and put only this meal in it. In the bowl: 300 g silken tofu in about 10 smooth white 3 cm cubes; 120 g tomato in soft wedges; 100 g just-wilted spinach; about 130 g cooked white jasmine rice (from 60 g dry), under the soup. Clear, light ginger and tomato broth, with a few thin slices of ginger and a little pepper. Photorealistic, home-cooked, slightly uneven, freshly cooked and appetising. One serving in the same plain, round, shallow white 20 cm bowl on a pale wood table. A folded leaf-green linen napkin and a glass of water sit behind it, with green plants by a bright window out of focus. Fresh morning daylight from the left. Camera at seated eye level, about 40 degrees above the bowl. The whole bowl is in frame, in the middle, with plain space above it. Vertical, 4:5. Show only the food listed. No spring onion, coriander, chilli, sesame, nuts, lemon or other garnish. No text, logos, packaging, hands or people.
```

### 21. Tomato and egg bee hoon

- Recipe id: `tomato-egg-stir-fry`
- File name: `tomato-egg-stir-fry-3.webp`
- Look for: yellow egg curds, tomato wedges, thin white noodles, nothing green

```text
Create a new food photo: Tomato and egg bee hoon. Use the same table, bowl, light and camera angle as the last photo, but clear the bowl completely and put only this meal in it. In the bowl: 3 eggs (150 g) in soft, fully set scrambled curds; 250 g tomato in soft, saucy wedges; thin white rice vermicelli (bee hoon) from 60 g dry, about 150 g once soaked. The egg and tomato sit on the noodles in a light tomato sauce. Photorealistic, home-cooked, slightly uneven, freshly cooked and appetising. One serving in the same plain, round, shallow white 20 cm bowl on a pale wood table. A folded leaf-green linen napkin and a glass of water sit behind it, with green plants by a bright window out of focus. Fresh morning daylight from the left. Camera at seated eye level, about 40 degrees above the bowl. The whole bowl is in frame, in the middle, with plain space above it. Vertical, 4:5. Show only the food listed. No spring onion, coriander, chilli, sesame, nuts, lemon or other garnish. No text, logos, packaging, hands or people.
```

### 22. Chicken and spinach curry with rice

- Recipe id: `spinach-tomato-curry`
- File name: `spinach-tomato-curry-3.webp`
- Look for: chicken pieces, spinach, white rice, no yoghurt

```text
Create a new food photo: Chicken and spinach curry with rice. Use the same table, bowl, light and camera angle as the last photo, but clear the bowl completely and put only this meal in it. In the bowl: 150 g chicken breast (raw weight), simmered in 2 cm pieces; 180 g tomato and 50 g onion, cooked down into the curry; 100 g wilted spinach stirred through; about 130 g cooked white jasmine rice (from 60 g dry), on one side. A thick, golden-brown curry sauce. Photorealistic, home-cooked, slightly uneven, freshly cooked and appetising. One serving in the same plain, round, shallow white 20 cm bowl on a pale wood table. A folded leaf-green linen napkin and a glass of water sit behind it, with green plants by a bright window out of focus. Fresh morning daylight from the left. Camera at seated eye level, about 40 degrees above the bowl. The whole bowl is in frame, in the middle, with plain space above it. Vertical, 4:5. Show only the food listed. No spring onion, coriander, chilli, sesame, nuts, lemon or other garnish. No text, logos, packaging, hands or people.
```

### 23. Ginger-soy mackerel soba with kai lan

- Recipe id: `ginger-soy-fish`
- File name: `ginger-soy-fish-3.webp`
- Look for: one piece of mackerel, kai lan, brown noodles, no lemon

```text
Create a new food photo: Ginger-soy mackerel soba with kai lan. Use the same table, bowl, light and camera angle as the last photo, but clear the bowl completely and put only this meal in it. In the bowl: one 150 g mackerel fillet (raw weight), baked whole, opaque and just flaking; 100 g kai lan, thin-sliced stems and 5 cm leaves; brown buckwheat soba from 60 g dry, about 150 g once boiled, on one side. A thin, glossy ginger-soy sauce spooned over the mackerel, with a little grated ginger. Photorealistic, home-cooked, slightly uneven, freshly cooked and appetising. One serving in the same plain, round, shallow white 20 cm bowl on a pale wood table. A folded leaf-green linen napkin and a glass of water sit behind it, with green plants by a bright window out of focus. Fresh morning daylight from the left. Camera at seated eye level, about 40 degrees above the bowl. The whole bowl is in frame, in the middle, with plain space above it. Vertical, 4:5. Show only the food listed. No spring onion, coriander, chilli, sesame, nuts, lemon or other garnish. No text, logos, packaging, hands or people.
```

### 24. Chicken and cabbage egg fried rice

- Recipe id: `egg-fried-rice`
- File name: `egg-fried-rice-3.webp`
- Look for: small chicken pieces, shredded cabbage, egg pieces, no peas, carrot or corn

```text
Create a new food photo: Chicken and cabbage egg fried rice. Use the same table, bowl, light and camera angle as the last photo, but clear the bowl completely and put only this meal in it. In the bowl: about 140 g cooked jasmine rice (from 65 g dry), fried; 2 eggs (100 g) scrambled into small, fully set pieces; 100 g chicken breast (raw weight), in 1 cm pieces; 100 g cabbage, finely shredded; 30 g onion, chopped small. Everything is tossed together, lightly browned by soy and oyster sauce. Photorealistic, home-cooked, slightly uneven, freshly cooked and appetising. One serving in the same plain, round, shallow white 20 cm bowl on a pale wood table. A folded leaf-green linen napkin and a glass of water sit behind it, with green plants by a bright window out of focus. Fresh morning daylight from the left. Camera at seated eye level, about 40 degrees above the bowl. The whole bowl is in frame, in the middle, with plain space above it. Vertical, 4:5. Show only the food listed. No spring onion, coriander, chilli, sesame, nuts, lemon or other garnish. No text, logos, packaging, hands or people.
```

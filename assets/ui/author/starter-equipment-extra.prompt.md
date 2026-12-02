# Complementos do conjunto inicial — arte aprovada

Método: ferramenta integrada de geração de imagens, com referências locais do mc-main. Atlas raster transparente de três colunas por duas linhas, para uso em slots de 48 px. Novas artes autorais; arquivos originais consultados apenas como referência.

## Referências verificadas

Fonte: `mcgame-main/mcgame-main/docs/database/game_data/TBL_EQUIPT_TEMPLATE.json`; ícones resolvidos pelo mesmo esquema de `dashboard/src/lib/icons/resolver.ts`.

| Peça | Registro | Nome original | Recurso em frontend/s/res |
|---|---|---|---|
| Colar | 1007 | Tân Thủ Hạng Liên | c812ff35e19a9ae2f374b6a0f8cd2eff |
| Ombreira | 756 | Tân Thủ Hộ Kiên | f268f440c76559adb19ca4777041db66 |
| Acessório 1 | 1009 | Tân Thủ Trang Sức (Trái) | 05102dbf6d3706698115da71847f2bec |
| Acessório 2 | 1010 | Tân Thủ Trang Sức (Phải) | f7d579d5a560672452f835e316052b24 |
| Asa | 1675 | Cánh Ánh Sáng | 7a721c4ced530677fbca32bc7bf417cd |
| Coleta | 1123 | Thu Thập Hộ Thủ Tân Thủ | 16784b7220a4e666d9f9f4728937276d |

Os seis ícones foram inspecionados. A geração recebeu o atlas inicial e as referências de colar, ombreira, asa e luva; os dois braceletes foram descritos a partir da inspeção visual dos originais.

## Prompt

Use case: stylized-concept. Create ONE coherent additional equipment sprite atlas, a transparent PNG in an exact 3-column by 2-row grid of equal square cells. One isolated item centered in each cell, 75% cell occupancy, no frame, no text, no grid, no background or glow. Reference roles: image 1 is the existing starter atlas, use its painterly leather/bronze/teal material style only; images 2–7 are original MC game icons, use their object categories and recognizable forms as visual inspiration, do not upscale or trace their pixels. Reading order of NEW output: TOP LEFT a delicate bronze chain necklace with a small warm amber pendant, inspired by the original white necklace with golden-orange pendant. TOP MIDDLE a single layered bronze and dark brown leather shoulder pauldron with a muted teal strap, inspired by the original layered golden pauldron. TOP RIGHT accessory 1: a round bronze wrist bangle with a small blue-teal inset stone, inspired by the original gold bracelet. BOTTOM LEFT accessory 2: a slimmer green jade and bronze wrist bangle with a small blue inset stone, distinguish it clearly from the first bracelet. BOTTOM MIDDLE a single elegant cream-colored feather wing angled up-right with a modest bronze attachment clasp, inspired by the original feather-wing icon, NOT a glider and no magical glow. BOTTOM RIGHT a gathering work gauntlet, articulated bronze knuckle plates over brown leather with reinforced fingertips, inspired by the original gold collecting glove; NOT a pickaxe. All six are humble starter items belonging to the same colorful isometric fantasy RPG set. Polished hand-painted 2D inventory game art, moderate material shading, strong silhouettes that remain legible at 48x48, no excessive tiny ornament, no particles, no external shadows. Actual transparent alpha outside every item, not a colored poster background. Preserve the 3x2 cell boundaries with generous transparent separation.

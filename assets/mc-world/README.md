# Recursos MC importados para teste

Origem: pasta local `mcgame-main`, subdiretório `frontend/s/res`. Os nomes abaixo são MD5 dos caminhos lógicos. A pasta original não foi alterada. As artes pertencem aos respectivos titulares e não são abrangidas pela licença Apache do servidor MCGame.

| Arquivo convertido | Caminho lógico | Hash da origem |
|---|---|---|
| village.jpg | resource/scene/SCENE_FOLDER_000001/MAP_0_0.jpg | 36d51dd37392edf908666bced3544007 |
| outskirts.jpg | resource/scene/SCENE_FOLDER_000002/MAP_0_0.jpg | 477aabea8ca323a4bbdd92b87e502618 |
| Máscara vila | resource/scene/SCENE_FOLDER_000001/MAP_HIT_NEW.swf | 4081417bc8ccedcb4dadcdacc73615f4 |
| Máscara arredores | resource/scene/SCENE_FOLDER_000002/MAP_HIT_NEW.swf | c237fec775b15b0b5c2c184878816c95 |
| ../mc-test/mushroom.png | resource/creature/NPC_CRE_000015.swf | 28af28f7cb24a4660eccf8576a787c5d |
| ../mc-test/guide.png | resource/creature/NPC_FUNC_000001.swf | 695827cf4ae73fde8b4f02d84c35cc19 |

Máscaras: SWF DefineBinaryData (tag 87), seis bytes de cabeçalho, zlib. Bit `1` significa transitável. Índice original `y*stride+x`, sendo stride 2031 na vila e 2450 nos arredores, diferentes das larguras dos JPGs. A grade exportada amostra centro e quatro pontos de margem por célula de 20 pixels.

Âncoras extraídas dos construtores: cogumelo 60/59; Guia 98/151. Filtram-se somente labels numéricos `direção-comportamento`; aliases descritivos do NPC não devem cortar as sequências de animação.

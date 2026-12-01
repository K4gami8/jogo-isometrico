# Personagens MC para teste

Extraídos dos arquivos fornecidos na pasta `mcgame-main`, sem executar Flash ou ActionScript. Os PNGs mantêm transparência e os JSONs registram os recortes, deslocamentos em relação aos pés e sequências originais. `manifest.js` permite usar os metadados também ao abrir o HTML diretamente por arquivo.

| Visual | Recurso original | Arquivo de origem (MD5 do caminho lógico) | Âncora dos pés |
|---|---|---|---|
| Masculino | `resource/creature/PC_MALE_000001.swf` | `b68e68f7e6ed33ca378b507e60664d2b` | 100, 102 |
| Feminino | `resource/creature/PC_FEMALE_000001.swf` | `d0f31343c4877922fc9201747607b3b3` | 87, 101 |

Cada modelo contém 74 quadros únicos, com 704 posições na timeline, 24 FPS e 64 sequências (oito direções × oito comportamentos). O renderer usa repouso, caminhada, ataque, reação, magia e pose de queda. Monstros continuam representados por retângulos.

As artes são materiais de terceiros fornecidos para este teste. A licença Apache do servidor MCGame não se estende a essas artes; os direitos permanecem com os respectivos titulares. Não são artes originais do Projeto Alpha.

Para reproduzir a conversão com Python e Pillow: `python tools/extract_mc.py CAMINHO_DA_RAIZ_MCGAME`. A pasta de origem é lida sem alterações. As imagens `*-preview.png` são apenas folhas de inspeção locais e não são necessárias ao jogo.

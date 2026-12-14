# QuixClient: o site

A página em https://quixlauncher.github.io/. Não há nada para instalar ou compilar:

- `index.html`: a página, em português.
- `words.js`: os mesmos textos em inglês.
- `site.js`: o movimento. O scroll só escolhe a cena (`steps`); a cena corre sozinha, em filme e CSS.
  O que segue o scroll (`scene`) só se desloca, roda ou muda de opacidade. Ao mudar `style.css`,
  `site.js` ou `words.js`, sobe o `?v=` em `index.html`.
- `style.css`: o desenho. É um dia no vale do Quix: manhã, pôr do sol e noite.

Em `film/` e `img/`, o que tem texto existe duas vezes: `-pt` e `-en` (ou `pt/` e `en/`). São filmes
verdadeiros do launcher e do jogo. Fazem-se de novo no repositório da aplicação:

- o vale: `scripts/sky-art/film.mjs`
- o launcher: `tests/e2e/site-film.spec.ts`
- o jogo: `SiteFilm.java`, nos testes do mod

O botão de transferir aponta sempre para a última versão em `quix-releases`, com o nome
`QuixClient-setup.exe`. A letra é a Geist (`font/LICENSE.txt`).

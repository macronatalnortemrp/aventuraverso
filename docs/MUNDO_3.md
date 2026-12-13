# MUNDO_3.md — José do Egito

Plano aprovado pelo responsável em 12/12/2026: sete missões de Gênesis 37 a 50, cada uma com um jogo diferente,
no mesmo molde do Mundo 2. Regras pedidas: **pouca leitura e muita interatividade**, falas curtas com voz, tudo cabe
no celular deitado, dificuldade que sobe devagar e sem punição forte, Pedrito e Diretora Cecília como companhia,
um distintivo por missão, o portal novo no acampamento (que é o centro) e o mundo muda ao concluir.

| Missão | Jogo | Texto | Princípio |
|---|---|---|---|
| 1. Túnica e sonhos | montar a túnica arrastando as cores; correr pelo campo juntando os molhos que se inclinam | Gn 37:3-11 | sincero |
| 2. Poço e caravana | cesto na corda até José e caminho da caravana | Gn 37:23-28 | confiar em Deus (Gn 39:2) |
| 3. Casa de Potifar | tarefas cronometradas e escolha rápida de fazer o certo (José recusa e sai, cena suave) | Gn 39 | puro e fiel |
| 4. Prisão | quebra-cabeça ligando sonhos aos significados | Gn 40 | prestativo |
| 5. Sonhos do Faraó | jogo da memória e de ordem com vacas e espigas | Gn 41:1-36 | reverente |
| 6. Celeiros | guardar grãos antes da fome | Gn 41:46-57 | cuidadoso |
| 7. Reencontro | escolha de perdoar, Gn 50:20, e volta ao acampamento | Gn 42-50 | gentil |

## Decisões
- Personagens aprovados em 13/12/2026 (`src/world/builders/jose.ts`, prévia em `mundo-3/previa-personagens-jose.png` na pasta do projeto). Nomes como na ACF.
- A túnica de José é vermelha e azul, em listras verticais, com filete dourado sempre entre as duas cores (pedido do responsável, 13/12/2026). Nada de arco-íris na roupa.
- A esposa de Potifar não tem nome inventado e não aparece em cena imprópria: na Missão 3 José recusa e sai.
- Egípcios sem símbolos religiosos: sem serpente na coroa do Faraó, sem cajado e mangual.
- Em Gn 37 Deus não fala. Por isso a Missão 1 termina sem a Voz: à noite, José conta o segundo sonho com um trecho exato de Gn 37:9, e o sol, a lua e onze estrelas aparecem no céu (`voiceScene` em `src/game/days/base.ts`). As missões em que Deus age (Gn 39:2, 41:16, 50:20) podem voltar a usar a Voz só com palavras ditas por Deus no texto, ou com o narrador.
- "Sincero" não é uma das palavras da Lei do Aventureiro (obediente, puro, reverente, bondoso, colaborador); aparece como princípio da missão no resumo e na missão real, como o plano aprovado pediu.

## Os Campos de Canaã
Ficam na mesma cena do acampamento, longe ao sul (`CANAA` em `src/world/terrain.ts`, x 0, z 400); só se chega pelo
portal "José do Egito" do acampamento, que abre com a Arca de Noé concluída. Zonas (`src/world/canaaLayout.ts`):
tendas de Jacó no meio, com fogueira, varal e o cavalete da túnica; campo de trigo ao norte; poço a leste; curral
dos irmãos com ovelhas a nordeste; morro a oeste (sobe pulando nas pedras); portal de volta ao sul.

## Missão 1: a túnica e os sonhos (Gn 37:3, 37:7, 37:9) — pronta, versículos conferidos
`src/game/jose/mission1.ts`, textos em `public/data/days/jose01.json`.

| Etapa | O que a criança faz |
|---|---|
| Chegada | Tico apresenta Canaã; Jacó conta que ama José e está fazendo uma túnica de várias cores |
| Panos (mecânica nova: costurar) | busca três panos (vermelho no varal, azul no poço, dourado no alto do morro) e leva até o cavalete; cada um aparece na túnica. Leitura Gn 37:3 e pergunta depois do primeiro. No último, minijogo: arrastar o vermelho e o azul até as faixas da túnica (o filete dourado aparece sozinho entre elas; também dá para tocar na cor e na faixa, ou usar o botão Costurar). José chega vestido com a túnica |
| Pedrito | conta o sonho dos molhos; Leitura Gn 37:7 e pergunta. A criança corre pelo campo de trigo e encosta nos seis molhos caídos: cada um pula para a roda em volta do molho de José; com todos, eles se inclinam |
| O sonho das estrelas | perto de Jacó, anoitece e José diz: "Eis que o sol, e a lua, e onze estrelas se inclinavam a mim." (Gn 37:9); o sol, a lua e as estrelas aparecem e descem um pouco. Tico conta que os irmãos tiveram inveja e o pai guardou tudo no coração (Gn 37:11) |
| Fim | resumo, Distintivo "Coração Sincero" (não oficial), missão real e feedback |

O que fica: José com a túnica nova perto de Jacó e os molhos em roda no campo de trigo.

## Missão 2: o poço e a caravana (Gn 37:12-28 e 39:2) — pronta, versículos conferidos
`src/game/jose/mission2.ts`, cenário em `src/world/canaaDota.ts`, textos em `public/data/days/jose02.json`.

Decisão do responsável (12/12/2026): na cena da cova, a criança desce pela corda um cesto com pão e água até
José, para consolá-lo. Ela nunca tira José da cova: quem o tira são os irmãos, para vendê-lo (Gn 37:28).

| Etapa | O que a criança faz |
|---|---|
| Chegada | Jacó manda José ver como estão os irmãos (Gn 37:13-14); José responde "Eis-me aqui" e anda junto da criança |
| Desafio (3 partes) | no curral vazio, um homem conta que os irmãos foram a Dotã (falas exatas de Gn 37:15-17). Em Dotã os irmãos tiram a túnica e põem José na cova vazia (a tela escurece; Rúben pede para não fazerem mal, Gn 37:21-22). Leitura Gn 37:24 e pergunta. Rúben dá pão; a criança enche o odre no poço e, na beira da cova, desce o cesto pela corda (minijogo `ropeGame`: segurar desce e faz o cesto balançar, soltar acalma; bater numa pedra só sobe um pouco) |
| Pedrito | chega a caravana de Gileade com camelos (Gn 37:25). Leitura Gn 37:28 e pergunta. Judá propõe vender José (a tela escurece) e a caravana o leva. A criança segue o caminho e acende seis marcos de pedra pulando em cima deles; a cada marco a caravana anda; no fim ela some rumo ao Egito |
| Fim | no fim do caminho, ao pôr do sol, o narrador lê "E o Senhor estava com José." (trecho exato de Gn 39:2). Deus não fala aqui, então não há a Voz. Resumo, distintivo "Confio em Deus" (não oficial), missão real e feedback |

Dotã fica a sudeste das tendas (`DOTA`, `COVA` em `canaaLayout.ts` e `terrain.ts`); o caminho da caravana (`ROAD`)
cruza o sul dos campos, de Gileade (nordeste) até a beira do deserto (sudoeste), longe do portal.
O que fica: José e a túnica saem dos campos; o caminho fica com os marcos acesos; os irmãos voltam ao curral.
O sangue na túnica e a tristeza de Jacó (Gn 37:31-35) ficam de fora; Jacó só diz que sente saudade.

## O Egito
Pedido do responsável em 13/12/2026: pirâmides, palácios e a arquitetura da época, para a criança se sentir lá.
Fica na mesma cena, longe ao norte (`EGITO` em `src/world/terrain.ts`, x 0, z -400), em `src/world/egito.ts`:
o Nilo a oeste (fora da área de jogo) com barcos de junco e papiros; três pirâmides de degraus na outra margem
(na época de José elas já existiam havia séculos); o palácio de Faraó ao norte, com escadaria, pórtico de colunas
pintadas e espelhos d'água; a casa de Potifar a leste, com jardim e piscina; os celeiros a sudeste; casas de tijolo
cru e o mercado no meio. Sem templos, esfinge, obeliscos ou estátuas de deuses. Cenário aprovado em 13/12/2026;
o portal de entrada vem junto com a Missão 3 (por enquanto só pela depuração, `travel('egito')`).

## Pendências
- As vozes das falas novas são geradas pelo workflow "Vozes" depois do merge em `main`.

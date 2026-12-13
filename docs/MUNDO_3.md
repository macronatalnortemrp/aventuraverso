# MUNDO_3.md — José do Egito

Plano aprovado pelo responsável em 12/12/2026: sete missões de Gênesis 37 a 50, cada uma com um jogo diferente,
no mesmo molde do Mundo 2. Regras pedidas: **pouca leitura e muita interatividade**, falas curtas com voz, tudo cabe
no celular deitado, dificuldade que sobe devagar e sem punição forte, Pedrito e Diretora Cecília como companhia,
um distintivo por missão, o portal novo no acampamento (que é o centro) e o mundo muda ao concluir.

| Missão | Jogo | Texto | Princípio |
|---|---|---|---|
| 1. Túnica e sonhos | montar a túnica arrastando as cores; correr pelo campo juntando os molhos que se inclinam | Gn 37:3-11 | sincero |
| 2. Poço e caravana | resgate com corda e travessia do deserto | Gn 37:23-28 | confiar em Deus (Gn 39:2) |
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

## Missão 1: a túnica e os sonhos (Gn 37:3, 37:7, 37:9) — pronta, aguardando a conferência dos versículos
`src/game/jose/mission1.ts`, textos em `public/data/days/jose01.json`.

| Etapa | O que a criança faz |
|---|---|
| Chegada | Tico apresenta Canaã; Jacó conta que ama José e está fazendo uma túnica de várias cores |
| Panos (mecânica nova: costurar) | busca três panos (vermelho no varal, azul no poço, dourado no alto do morro) e leva até o cavalete; cada um aparece na túnica. Leitura Gn 37:3 e pergunta depois do primeiro. No último, minijogo: arrastar o vermelho e o azul até as faixas da túnica (o filete dourado aparece sozinho entre elas; também dá para tocar na cor e na faixa, ou usar o botão Costurar). José chega vestido com a túnica |
| Pedrito | conta o sonho dos molhos; Leitura Gn 37:7 e pergunta. A criança corre pelo campo de trigo e encosta nos seis molhos caídos: cada um pula para a roda em volta do molho de José; com todos, eles se inclinam |
| O sonho das estrelas | perto de Jacó, anoitece e José diz: "Eis que o sol, e a lua, e onze estrelas se inclinavam a mim." (Gn 37:9); o sol, a lua e as estrelas aparecem e descem um pouco. Tico conta que os irmãos tiveram inveja e o pai guardou tudo no coração (Gn 37:11) |
| Fim | resumo, Distintivo "Coração Sincero" (não oficial), missão real e feedback |

O que fica: José com a túnica nova perto de Jacó e os molhos em roda no campo de trigo.

## Pendências
- Conferência de Gn 37:3, 37:7 e 37:9 pelo responsável antes do merge.
- As vozes das falas novas são geradas pelo workflow "Vozes" depois do merge em `main`.

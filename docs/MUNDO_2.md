# MUNDO_2.md — A Arca de Noé

Plano aprovado pelo responsável em 11/12/2026 (Claude Doc "Plano do Mundo 2: A Arca de Noé"): sete missões de
Gênesis 6 a 9, no mesmo molde dos Dias 3 a 7, com **pouca leitura e muita ação** (pedido explícito: o jogo precisa
ser divertido). O acampamento é o centro e terá os portais de todos os mundos; o portal "Arca de Noé" abre com os
sete dias do Éden concluídos.

## Decisões
- Falas da Missão 1 e os versículos Gn 6:14, 6:15, 6:18 e 6:22 aprovados pelo responsável em 11/12/2026. Noé explica que Deus deu chances às pessoas e elas não quiseram mudar; a família de Noé foi salva porque obedeceu.
- Noé, a esposa, Sem, Cam, Jafé e as três esposas dos filhos aparecem como bonecos (`src/world/builders/arca.ts`).
  A Bíblia não dá o nome das esposas: o jogo diz "esposa de Noé", "esposa de Sem"...
- O filho do meio se chama **Cam** no jogo, embora a ACF escreva "Cão" (decisão do responsável, 11/12/2026).
  Evitar leituras que tragam o nome sem perguntar antes.
- O dilúvio é contado de forma suave, sem distorcer a Bíblia. Nenhuma cena mostra pessoas se afogando.
- Deus não é representado: só a Voz e a luz.
- Cada missão destaca uma palavra da Lei (Missão 1: obediente).

## O Vale da Arca
Fica na mesma cena do acampamento, longe a leste (`VALE` em `src/world/terrain.ts`); só se chega pelo portal, e o
lugar onde a criança não está fica escondido. A arca segue Gn 6:15 (300 x 50 x 30 côvados) na escala de 0,3 m por
côvado: 90 x 15 x 9 (`src/world/valeLayout.ts`). Zonas: obra da arca no pátio, bosque a oeste, riacho raso ao
norte (atravessa andando), pedreira a leste (sobe pulando nas pedras), casa da família a sudeste e o portal de
volta ao sul.

## Missão 1: Deus avisa Noé (Gn 6) — pronta
`src/game/arca/mission1.ts`, textos em `public/data/days/arca01.json`.

| Etapa | O que a criança faz |
|---|---|
| Chegada | Tico apresenta o vale; Noé conta, de forma suave, por que Deus pediu a arca |
| Tábuas | busca três tábuas (bosque, do outro lado do riacho e no alto da pedreira) e entrega na marca amarela; cada uma sobe uma fileira do casco. Leitura curta Gn 6:14 e pergunta |
| Pedrito | ele duvida do tamanho: correm com a corda de ponta a ponta (comprimento), na popa (largura) e sobem o andaime pulando (altura). Leitura Gn 6:15 e pergunta |
| A Voz | perto de Noé, luz sobre a arca e a Voz: "Contigo estabelecerei a minha aliança; e entrarás na arca." (Gn 6:18) |
| Fim | resumo, Distintivo "Construtor Obediente" (não oficial), missão real e feedback |

## Missão 2: a arca fica pronta (Gn 6:14-16, 21) — pronta
`src/game/arca/mission2.ts`, textos em `public/data/days/arca02.json`. Noé é o mesmo boneco da Missão 1
(`ArcaMission1.noe`); conversar com ele começa a próxima missão da arca que estiver aberta. Palavra da Lei: colaborador.

| Etapa | O que a criança faz |
|---|---|
| Chegada | Tico lembra que o casco está pronto; Noé pede betume, porta e janela, e diz que ali todo mundo ajuda |
| Betume (mecânica nova) | pega o balde na panela perto da proa e anda encostada no lado sul da arca: cada faixa fica preta. Leitura Gn 6:14 e pergunta |
| Porta | pega a porta na oficina e leva até a marca amarela, "ao seu lado" (Gn 6:16) |
| Telhado | sobe o andaime pulando e põe o telhado; entre a parede e o telhado fica a janela, com luz por dentro |
| Pedrito | pergunta o que todos vão comer: a criança pega feno (esposa de Cam), frutas (esposa de Sem) e pães (esposa de Noé) e leva até a porta. Leitura Gn 6:21 e pergunta |
| A Voz | perto de Noé: "Farás na arca uma janela, e de um côvado a acabarás em cima; e a porta da arca porás ao seu lado." (Gn 6:16) |
| Fim | resumo, Distintivo "Ajudante Colaborador" (não oficial), missão real e feedback |

O plano previa a Diretora Cecília pedindo ajuda; no vale quem pede é Noé, para a criança não precisar voltar ao acampamento.

## Missão 3: os animais chegam (Gn 6:20, 7:9) — pronta
`src/game/arca/mission3.ts`, textos em `public/data/days/arca03.json`. Palavra da Lei: bondoso.

| Etapa | O que a criança faz |
|---|---|
| Chegada | Noé abre a porta, que deita no chão como rampa, e pede que a criança traga os casais com calma |
| Casais (mecânica nova: pastoreio) | ovelhas, girafas e elefantes pastam no campo ao sul e se afastam de quem chega perto; a criança fica atrás do casal e anda devagar até a porta. Com os dois na marca, eles entram. Leitura Gn 6:20 e pergunta |
| Pedrito | jogo da memória com 12 cartas (6 pares de animais do jogo, desenhados com os mesmos modelos 3D). Leitura Gn 7:9 e pergunta |
| A Voz | perto de Noé: "Entra tu e toda a tua casa na arca, porque tenho visto que és justo diante de mim nesta geração." (Gn 7:1) |
| Fim | resumo, Distintivo "Amigo dos Animais" (não oficial), missão real e feedback |

Os animais limpos (sete casais, Gn 7:2) ficam de fora desta missão, para não confundir as crianças pequenas.
Os animais de blocos agora ficam em `src/world/builders/animals.ts` (o Dia 6 usa os mesmos).

## Missão 4: a porta se fecha (Gn 7:7, 7:17) — pronta
`src/game/arca/mission4.ts`, interior em `src/world/arkInside.ts`, textos em `public/data/days/arca04.json`. Palavra da Lei: reverente.

| Etapa | O que a criança faz |
|---|---|
| Chegada | Noé chama a criança para dentro; a tela escurece e ela aparece no andar de baixo da arca (cena de casa de bonecas, com três andares ligados por escadas) |
| Cuidar da arca (mecânica nova: andares e escadas) | leva água do barril ao cocho (andar de baixo), leva feno ao cocho de cima (segundo andar) e acende as três lamparinas (terceiro andar). Leitura Gn 7:7 e pergunta |
| Pedrito | com medo do trovão, monta com a criança as palavras do Voto e depois faz carinho nos animais. Leitura Gn 7:17 e pergunta |
| A Voz | perto de Noé: "E o Senhor o fechou dentro." (Gn 7:16) |
| Fim | a porta se fecha com um som forte, a chuva começa na janela e a arca balança de leve. Resumo, Distintivo "Cuidador da Arca" (não oficial), missão real e feedback |

A criança não sai da arca durante o dilúvio. Depois da Missão 4, a porta da arca no vale fica fechada; o vale ainda está seco, e as águas do lado de fora aparecem na Missão 5.

## Missão 5: Deus se lembra de Noé (Gn 8:2, 8:4-5) — pronta
`src/game/arca/mission5.ts`, textos em `public/data/days/arca05.json`. Palavra da Lei: colaborador.
O que as missões dentro da arca têm em comum (entrar, sair, andares, escadas, família) fica em `src/game/arca/inside.ts`.

| Etapa | O que a criança faz |
|---|---|
| Chegada | começa direto dentro da arca, no andar de cima; a chuva está parando e a arca ainda balança |
| Arrumar a arca | a tempestade derrubou sacos, jarros e cestos: dois em cada andar. A criança toca em Arrumar e cada coisa volta ao lugar. Leitura Gn 8:2 e pergunta |
| Pedrito (minijogo novo: o vento) | num quadro desenhado, a criança arrasta o dedo (ou toca em Soprar) e o vento faz a água baixar; ela marca os três cumes que aparecem e a arca repousa no monte mais alto. Leitura Gn 8:4-5 e pergunta |
| A Voz | perto de Noé: "E lembrou-se Deus de Noé, e de todos os seres viventes" (Gn 8:1); o sol entra pela janela |
| Fim | resumo, Distintivo "Ajudante da Arca" (não oficial), missão real e feedback; a criança volta ao acampamento |

Durante o dilúvio (do fim da Missão 4 até a saída da arca na Missão 7) a criança não fica no vale: ao sair de uma missão volta ao acampamento, e ao entrar pelo portal vai direto para dentro da arca.

## Missão 6: o corvo e a pomba (Gn 8:9, 8:12) — pronta
`src/game/arca/mission6.ts`, textos em `public/data/days/arca06.json`. Palavra da Lei: puro.

| Etapa | O que a criança faz |
|---|---|
| Chegada | dentro da arca, com sol na janela; Noé conta que vai abrir a janela |
| A pomba (minijogo novo: voo planado) | Noé abre a janela e o corvo sai voando. A criança leva a pomba do poleiro até a janela três vezes: na primeira voa com ela sobre as águas (toca para bater as asas) e não acha onde pousar; na segunda voa até a oliveira e pega a folha; na terceira a pomba vai embora. Leitura Gn 8:9 depois do primeiro voo e pergunta |
| Pedrito | põe os fatos em ordem: o corvo saiu, a pomba voltou, a pomba trouxe a folha, a pomba não voltou. Leitura Gn 8:12 e pergunta |
| A Voz | perto de Noé: "e eis, arrancada, uma folha de oliveira no seu bico" (Gn 8:11) |
| Fim | resumo, Distintivo "Amigo da Pomba" (não oficial), missão real e feedback; a criança volta ao acampamento |

## Missão 7: o arco-íris (Gn 8:16, 9:15) — pronta
`src/game/arca/mission7.ts`, textos em `public/data/days/arca07.json`. Palavra da Lei: reverente.

| Etapa | O que a criança faz |
|---|---|
| Chegada | dentro da arca, no andar de cima; Noé conta que Deus mandou sair |
| Sair, pastos e altar | desce as escadas e abre a porta da arca (Leitura Gn 8:16 e pergunta); no vale, cada casal (ovelhas, girafas, elefantes) sai pela rampa e anda atrás da criança até o seu pasto, marcado com um anel; depois ela leva três pedras até o altar, e o fogo se acende (Gn 8:20, só pedras e fogo, sem animais) |
| Pedrito | pinta o arco-íris tocando nas cores de fora para dentro. Leitura Gn 9:15 e pergunta |
| A Voz | perto do altar: "O meu arco tenho posto nas nuvens; este será por sinal da aliança entre mim e a terra." (Gn 9:13); o arco-íris aparece sobre a arca e fica no céu do vale |
| Fim | resumo do Mundo 2, Distintivo "Guardião da Promessa" (não oficial), missão real e feedback; a criança volta ao acampamento (pedido do responsável, 11/12/2026) |

Simplificação: a arca repousa "sobre os montes de Ararate" (Gn 8:4, mostrado no minijogo da Missão 5), mas a saída acontece no próprio Vale da Arca, para a criança não precisar de um mapa novo.

## Pendências
- Gn 8 e 9 (Missões 5 a 7): conferência dispensada pelo responsável em 11/12/2026 ("já li todos, tá correto").
- Gn 7:7, 7:16 e 7:17 conferidos pelo responsável em 11/12/2026.
- Gn 6:20, 7:1 e 7:9 conferidos pelo responsável em 11/12/2026.
- Gn 6:16 e 6:21 conferidos pelo responsável em 11/12/2026.
- Falas marcadas com `_revisar` aguardam a liderança.

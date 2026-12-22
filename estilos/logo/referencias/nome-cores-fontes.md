# Nome, cores e fontes

## O nome

Use as palavras do pedido. Sem nome no pedido: `conta/marca.json` → `nome`. Separe em dois:

- `nome`: a palavra que distingue a empresa ("Fluxo", "Jota", "Equilíbrio", "Dra. Ana Lima"), com os
  acentos certos. É o que fica grande. Até 24 letras.
- `complemento`: a área e as palavras genéricas (Restaurante, Loja, Sistemas, Studio, Espaço, Advocacia,
  Barbearia, Clínica), na ordem natural do português. Até 40 letras. Pode ficar vazio (`""`) quando o
  nome já diz tudo.

| O cliente escreveu | nome | complemento |
| --- | --- | --- |
| Fluxo Sistemas | Fluxo | Sistemas |
| Cervejaria Casa Lúpulo | Casa Lúpulo | Cervejaria |
| Empório Equilíbrio Natural | Equilíbrio | Empório Natural |
| Jota Barbearia | Jota | Barbearia |
| Dra. Ana Lima Dermatologia | Dra. Ana Lima | Dermatologia |
| Odonto Sorriso | Sorriso | Odontologia |
| Escritório Raiz de Contabilidade | Raiz | Escritório de Contabilidade |

- Nunca tire nem troque uma palavra própria do cliente. As genéricas você pode ligar com "de".
- Sem slogan, telefone, endereço, número de registro (CNPJ, OAB, CRM).

## As cores

Quatro, sempre hex (`#4e7d5b`):

- `cor1`: a cor da marca (o símbolo). `cor2`: a segunda cor do símbolo, opcional (sem ela, tudo em cor1).
- `texto`: o nome no fundo claro, quase preto puxado para a cor1 (contraste ≥ 4,5 no branco).
- `escuro`: o fundo das versões escuras e da folha, a cor1 bem escura (contraste ≥ 7 com o branco).
- `complemento`: o papel da cor do complemento no claro: `cor1`, `cor2` ou `texto`.

De onde vêm, nesta ordem:

1. O pedido diz uma cor ("azul", "verde e dourado"): ela é a `cor1`; a `cor2` é a segunda que ele disse.
2. Sem cor no pedido, mas com uma arte para seguir: as cores dela, tiradas do pixel (`AGENTS.md`, "As
   cores são as da arte").
3. Sem cor no pedido nem arte: `conta/marca.json` → `cores`, menos quando são `#2563eb` e `#0f766e` (o
   padrão da estação, não da conta: trate como sem cor).
4. Sem cor nenhuma: a linha da área.

| Área | cor1 | cor2 | texto | escuro |
| --- | --- | --- | --- | --- |
| tecnologia, aplicativo, software | `#4f46e5` índigo | `#22b8a0` menta | `#1c1b33` | `#121127` |
| loja, varejo, moda | `#c0466e` framboesa | `#f4a259` pêssego | `#2e1a22` | `#1d1016` |
| restaurante, café, padaria, confeitaria | `#b5452f` vermelho-tijolo | `#e0a83a` mostarda | `#2b1a15` | `#1c110d` |
| bar, cervejaria, bebidas | `#b86b14` âmbar | `#3d5a3a` verde-garrafa | `#2a1d0f` | `#1a1209` |
| empório, alimentação natural | `#4e7d5b` verde-sálvia | `#9cbf6e` verde-folha | `#1f2b24` | `#15201a` |
| escritório, advocacia, contabilidade, finanças | `#1e3a5f` azul-marinho | `#b8924a` dourado | `#172333` | `#0f1825` |
| imobiliária, construção | `#3c5a73` azul-ardósia | `#c9a24a` areia dourada | `#1b2631` | `#111a22` |
| serviços (limpeza, reforma, oficina, pet shop) | `#e0682b` laranja | `#2f4858` petróleo escuro | `#1f2a30` | `#151d22` |
| educação, infantil, família (escola, curso, loja infantil) | `#2f9db3` azul alegre | `#f2b33d` amarelo | `#1e2a33` | `#12202a` |
| academia, esporte | `#2f5d9e` azul | `#e88a3c` laranja | `#1a2433` | `#111a27` |
| barbearia, salão masculino | `#b8732e` cobre | `#3a3a3a` grafite | `#161616` | `#121212` |
| salão de beleza, estética | `#a8707d` rosê | `#c9a66b` dourado | `#3a2a2e` | `#211719` |
| saúde (clínica, odontologia, dermatologia, fisioterapia, nutrição, pediatria) | `#2563a6` azul | `#2ba58b` verde | `#17222f` | `#0f1823` |
| psicologia, terapia | `#6f5a96` lavanda | `#d39a7a` terracota | `#28223a` | `#1a1626` |
| outro | `#2f6f6a` verde-azulado | `#c58b4a` caramelo | `#1d2726` | `#141c1b` |

Cor pedida pelo nome: azul `#2563a6`, azul-marinho `#1e3a5f`, verde `#3f7d4f`, verde-água `#3aa597`,
roxo `#6f4fa0`, lilás `#9a7cc0`, rosa `#c45d82`, vermelho `#c0392b`, laranja `#e07a2e`, amarelo `#e8b22a`,
dourado `#b8924a`, marrom `#7a5232`, cinza `#5f6b73`, preto `#1a1a1a`. "Minimalista": uma cor só (sem
`cor2`).

## As fontes

Pela personalidade que o pedido diz ("elegante", "moderna", "forte"); sem palavra, pela área.

| Personalidade | Nome (família peso) | Complemento |
| --- | --- | --- |
| minimalista, moderna, saúde, tecnologia | Outfit 500 · Plus Jakarta Sans 600 · Manrope 600 · Figtree 600 | a mesma família, 500, caixa alta |
| elegante, estética, moda, psicologia | Cormorant Garamond 600 · Playfair Display 500 · Josefin Sans 400 | Josefin Sans 400 ou Manrope 500, caixa alta |
| acolhedora, infantil, família, padaria, pet shop | Nunito 800 · Quicksand 700 · Rubik 600 | a mesma, 700, caixa alta |
| forte, barbearia, academia, cervejaria, oficina | Bebas Neue 400 · Oswald 600 · League Spartan 800 · Archivo Black 400 | Barlow 600 ou Oswald 500, caixa alta |
| clássica, tradicional, escritório, advocacia | Libre Baskerville 700 · Lora 600 · DM Serif Display 400 | Manrope 600, caixa alta |

- Use só pesos que a família tem (`fontes lista <família>`). Bebas Neue só tem maiúsculas.
- Manuscrita (Great Vibes, Pacifico, Dancing Script, Caveat) só se o cliente pedir "assinatura" ou
  "escrita à mão".
- Confira a família: `fontes usar "<família>"` (diz os pesos que ela tem e a linha para usar).
- Fonte que o cliente mandou (`entrada/*.ttf|otf`): `projeto midia por entrada/arquivo.otf` e use
  `midia:<id>` como a família.

## Os campos do `projeto logo montar`

```
projeto logo montar --simbolo out/logo/simbolo.svg --nome "Fluxo" --complemento "Sistemas" --fonte "Outfit" --peso 500 --cores '{"cor1":"#4f46e5","cor2":"#22b8a0","texto":"#1c1b33","escuro":"#121127"}'
```

| Campo | Valores |
| --- | --- |
| `--espacamento` | em em. Nome em caixa normal 0 a 0,03; em caixa alta 0,04 a 0,12. Nunca negativo |
| `--caixa` | `normal` (como escrito) ou `alta` (MAIÚSCULAS). Minúsculas, ar moderno: escreva o `--nome` em minúsculas |
| `--peso`, `--peso-do-complemento` | um peso que a família tem |
| `cor2` (em `--cores`) | opcional |
| `--tamanho-do-simbolo` | 1 = padrão; 0,8–0,9 se o símbolo é largo (mais largo que alto) e parece grande ao lado do nome; 1,1–1,2 se é estreito e alto. Vai de 0,7 a 1,4 |
| `--avatar` | `cor1` ou `cor2` (símbolo branco sobre a cor; cor clara demais, o comando troca pelo escuro) ou `branco` (símbolo nas cores sobre o branco) |
| `--fonte-do-complemento` | outra família só para o complemento (ele sai sempre pequeno, com espaço entre as letras) |
| `complemento` (em `--cores`) | quem pinta o complemento: `cor1`, `cor2` ou `texto` |
| `--so-nome` | no lugar de `--simbolo`: a logo é só o nome escrito. A letra carrega tudo, então escolha uma família com desenho próprio e confira o nome a 32 px. O ícone e o avatar levam a 1ª letra |
| `--grupo` | o nome do conjunto. Só para uma SEGUNDA logo no mesmo projeto: sem ele, montar de novo troca as peças da primeira |

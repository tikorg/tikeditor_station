# Edição de cortes

Abra quando o pedido muda cortes que já existem. O projeto volta como o cliente deixou: uma peça por corte,
com o que ele mexeu à mão (`AGENTS.md`, "Numa edição"). Comece por `projeto ver`. Para achar momentos
novos, leia a fala de novo (`entrada/fala.txt` ou `projeto falas --midia <id>`).

- **Mudar um corte** ("troca o título do 3", "o 2 acaba cedo", "a cabeça tá cortada no 5"): mude só a peça
  dele. O título: `projeto mudar <cartão> campos.texto="…" --peca <id>`. O fim: `projeto mudar <trecho>
  ate='fim:"…"' --peca <id>`. A cabeça: `enquadrar --peca <id>`, abra a folha e acerte o `x`. Os outros
  cortes ficam como estão no editor do cliente.
- **Mais cortes** ("faz mais 5"): ache momentos novos, diferentes dos que já existem. Cada um é uma peça
  nova (`projeto peca nova`), com o número seguinte, a nota e o motivo. Enquadre e olhe cada um.
- **Tirar um corte** ("tira o 7"): `projeto peca tirar <id>`. Ele sai da lista do cliente.
- **O visual de todos** ("troca a cor", "refaz todos"): a mesma mudança em cada peça (a cor da faixa:
  `projeto mudar <cartão> campos.cor="#…" --peca <id>`). Avise numa linha que vai mexer em todos. Abra a
  folha de cada um depois: a faixa continua fora do rosto?
- **Nunca renumere um corte que já existe.** O número é o que liga o corte ao que o cliente já viu e
  baixou.
- Nunca desfaça o que ele mexeu à mão num corte que o pedido não cita.

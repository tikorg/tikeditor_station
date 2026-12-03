# tikeditor_station

A imagem que edita os pedidos do [tikeditor.ai](https://tikeditor.ai) no computador de quem conecta o próprio
agente (Claude Code, Codex, opencode ou outro cliente MCP). Ela tem as ferramentas, o motor de render, as fontes e os
estilos. Nenhuma chave vai junto: cada pedido recebe a sua do tikeditor.

O pacote do tikeditor baixa a imagem sozinho. Pra baixar à mão:

```bash
docker pull ghcr.io/tikorg/tikeditor_station:latest
```

Cada versão do pacote usa a tag da mesma versão. As fontes são da SIL Open Font License (`container/fonts/LICENCAS.md`).
O resto é © OneTik, todos os direitos reservados.

Este repositório é gerado a partir do código da estação do tikeditor. `ORIGEM` diz de qual commit.

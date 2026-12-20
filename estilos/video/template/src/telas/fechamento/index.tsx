import { useContext } from "react";
import { AbsoluteFill, Img, useCurrentFrame } from "remotion";
import { clamp01, ease, F, fadeIn, LetterDrop, ramp, Ring, SPRINGS, spr, squash } from "../../take";
import { initials, MARCA } from "../../marca";
import { MarcaCtx, marcaDaCaixa, useBloco, useLinha } from "../../peca/contexto";
import { alpha, c, fonts, logoDaMarca, luminance, mix, useLayout } from "../../theme";
import { Lugar, Pedaco, tonsDoCartao, usePedaco, type TelaBase } from "../base";
import { cantoDa, useIdentidade } from "../identidade";
import { pesoDoTexto, pesoDoTitulo, tomDoChaoDaFicha } from "../peso_da_ficha";
import { Icone } from "../icones";
import { GradeDaFicha } from "../vida_do_cartao";
import { useFolha } from "../numero/folha";

export type Acao = "link" | "whatsapp" | "agenda" | "comprar";

export type LinhaDoFechamento = {
  texto: string;
  /** quando a pessoa diz esta linha */
  em: number;
  /** a linha é um botão: afunda meio segundo depois de entrar, como um toque */
  botao?: boolean;
  /** a linha é digitada letra a letra, sem pílula; a marca só chega depois de as linhas digitadas saírem */
  digitado?: boolean;
};

export type FechamentoProps = TelaBase & {
  /** "cheia" (padrão): corte seco para o fundo claro da marca, a tela inteira. "sobre": um cartão com a marca e o botão sobre a imagem; "toque": só o chamado, solto sobre a imagem (a linha, o botão grande, o dedo que toca e as setas) */
  forma?: "cheia" | "sobre" | "toque";
  /** (só na "cheia") o chão: "claro" ou "escuro" (a cor da marca bem escura, letra branca). Sem dizer, é o da
      peça: escuro numa peça de fundo `vivo:escuro`, claro em todas as outras */
  chao?: "claro" | "escuro";
  /** as linhas do chamado que a fala faz, cada uma na palavra em que é dita; sem nenhuma, só a marca */
  linhas?: LinhaDoFechamento[];
  /** um botão com ícone embaixo da marca: o texto, a ação (o ícone e a cor), quando entra e quando é tocado */
  botao?: string;
  acao?: Acao;
  botaoEm?: number;
  toqueEm?: number;
  /** uma linha pequena embaixo do botão (o endereço, o horário, a condição) */
  linha?: string;
  /** true: o logo da conta já traz o nome escrito; o nome não é escrito de novo */
  semNome?: boolean;
  /** só na forma "sobre": o segundo em que o nome da marca cai, letra a letra (padrão: logo depois de o cartão entrar) */
  nomeEm?: number;
  /** o segundo em que a `linha` entra (a oferta dita: "Primeira consulta"); sem ele, com o cartão */
  linhaEm?: number;
  /** (K9) com `linhaEm`, na "sobre": o segundo em que a ÚLTIMA palavra da oferta pousa (quando é dita:
      "Primeira" e depois "consulta"); sem ele a linha entra inteira em `linhaEm` */
  linhaFimEm?: number;
};

const ICONE: Record<Acao, string> = { link: "link", whatsapp: "chat", agenda: "calendar", comprar: "bag" };

/** O nome da marca que vale: o do documento, ou o do projeto. */
const useNome = () => {
  const marca = useContext(MarcaCtx);
  return (typeof marca?.nome === "string" && marca.nome.trim()) || MARCA.nome;
};

/** A marca da conta: o logo dela, ou um disco na cor da marca com as iniciais do nome. */
const Marca: React.FC<{ altura: number; nome: string; largo?: boolean }> = ({ altura, nome, largo }) => {
  const logo = logoDaMarca();
  return logo ? (
    <Img src={logo} style={{ height: altura, width: largo ? "auto" : altura, maxWidth: largo ? altura * 4.5 : altura, objectFit: "contain", display: "block" }} />
  ) : (
    <span style={{ width: altura, height: altura, borderRadius: 999, background: c.accent, color: c.onAccent, display: "grid", placeItems: "center", fontFamily: fonts.display, fontWeight: 800, fontSize: altura * 0.38, flex: "none" }}>{initials(nome)}</span>
  );
};

/** O botão com ícone: salta quando entra, respira, e afunda com um anel no toque. */
const Botao: React.FC<{ texto: string; acao: Acao; em: number; toqueEm?: number; corpo: number }> = ({ texto, acao, em, toqueEm, corpo }) => {
  const frame = useCurrentFrame();
  const e = spr(frame, F(em), SPRINGS.pop);
  const toque = toqueEm === undefined ? { sx: 1, sy: 1 } : squash(frame, F(toqueEm), 0.12, 12);
  const anel = toqueEm === undefined ? 0 : ramp(frame, F(toqueEm) - 3, F(toqueEm) + 10);
  const respira = 1 + Math.sin(frame * 0.3) * 0.02;
  // (ponto 3) numa marca com ficha o botão é o do site: a cor, a letra, o canto e o peso dela (o do WhatsApp fica verde)
  const ficha = useIdentidade();
  const fundo = acao === "whatsapp" ? "#25d366" : (ficha?.botao?.fundo ?? c.accent);
  const letra = acao === "whatsapp" ? "#ffffff" : (ficha?.botao?.texto ?? c.onAccent);
  const canto = ficha?.botao?.canto;
  const raio = canto === undefined || canto === "pilula" ? 999 : Math.min(corpo * 1.1, (canto * corpo) / 18);
  return (
    <div style={{ position: "relative", height: corpo * 2.2, display: "flex", alignItems: "center", gap: corpo * 0.36, padding: `0 ${corpo}px 0 ${corpo * 0.75}px`, borderRadius: raio, background: fundo, color: letra, fontFamily: fonts.display, fontWeight: pesoDoTexto(ficha, 700), fontSize: corpo, whiteSpace: "nowrap", boxShadow: `0 14px 34px ${alpha(fundo, 0.45)}`, transform: `scale(${e * toque.sx * respira}, ${e * toque.sy * respira})`, opacity: frame < F(em) ? 0 : fadeIn(e) }}>
      {/* (peças) o ícone do botão vem da `acao`: trocar só ele é uma peça sem campo */}
      <Pedaco id="botao.@icone" como="span" style={{ display: "grid", flex: "none" }} icone={nome => <Icone nome={nome} tamanho={corpo * 1.1} cor={letra} traco={2.8} />}>
        <Icone nome={ICONE[acao]} tamanho={corpo * 1.1} cor={letra} traco={2.8} />
      </Pedaco>
      {texto}
      {toqueEm !== undefined && <span style={{ position: "absolute", left: "50%", top: "50%", width: corpo * 2.6, height: corpo * 2.6, marginLeft: -corpo * 1.3, marginTop: -corpo * 1.3, borderRadius: 99, background: "rgba(255,255,255,.25)", border: "3px solid rgba(255,255,255,.8)", opacity: Math.sin(Math.PI * anel), transform: `scale(${1.6 - 0.6 * anel})` }} />}
    </div>
  );
};

/** Quantas letras cabem numa linha de `largura` px com o corpo `corpo` (a letra dos títulos, com folga). */
const corpoQueCabe = (texto: string, corpo: number, largura: number) => Math.min(corpo, Math.floor(largura / (0.6 * Math.max(1, texto.length))));

/** O cartão sobre a imagem: a marca com o nome ao lado, o botão e a linha. */
/* (2026-11-11: era uma pílula de 43% da largura, com a marca pequena e parada. Agora o cartão tem a largura
   da coluna dos cartões, a marca salta com o anel e o nome cai letra a letra, como o cartão da marca dos
   filmes de onde vem; a `linha` entra na palavra dela.) */
const Sobre: React.FC<FechamentoProps & { nome: string }> = ({ em, ate, lado = "centro", botao, acao = "link", botaoEm, toqueEm, linha, linhaEm, linhaFimEm, semNome, nome, nomeEm }) => {
  const { p } = useFolha();
  const f = useCurrentFrame();
  // (ponto 3) numa marca com ficha o cartão é o cartão da marca, com o peso dela
  const ficha = useIdentidade();
  const pele = ficha?.cartao ? tonsDoCartao("claro", ficha) : null;
  // (o dono 2026-11-25) uma marca feita (com ficha) e sem logo: só o nome, nunca a inicial num disco
  const soNome = !!ficha && !ficha.escolhida && logoDaMarca() === null;
  const at = F(em) + 4;
  const salta = spr(f, at, { mass: 0.7, damping: 9, stiffness: 150 });
  const nomeAt = F(nomeEm ?? em + 0.25);
  // (peças) o nome da marca trocado por outro texto cai letra a letra como o nome
  const trocado = usePedaco("@nome")?.troca;
  const nomeVisto = trocado?.tipo === "texto" && typeof trocado.texto === "string" ? trocado.texto : nome;
  const bate = squash(f, nomeAt + nomeVisto.length * 1.4 + 6, 0.06, 16);
  const eLinha = linhaEm === undefined ? 1 : spr(f, F(linhaEm), SPRINGS.pop);
  const altura = p(botao || linha ? 84 : 104);
  const ofertaDita = !!linha && linhaEm !== undefined;
  // (K9) a oferta em dois tempos, como no cartão de chamada de onde vem: o começo entra em `linhaEm` e a última
  // palavra POUSA quando é dita (`linhaFimEm`), guardando o lugar dela até lá (a linha nunca pula). Só com as duas
  // palavras ou mais e o fim depois do começo; senão a linha entra inteira, como sempre.
  const palavrasDaLinha = (linha ?? "").trim().split(/\s+/).filter(Boolean);
  const emDois = ofertaDita && linhaFimEm !== undefined && linhaFimEm > linhaEm! && palavrasDaLinha.length > 1;
  const ePouso = emDois ? spr(f, F(linhaFimEm!), SPRINGS.pop) : 1;
  // (H2) só a marca no cartão (sem botão nem linha): o nome com a letra do filme de onde vem (era 64 px num
  // cartão de 820: o nome saía 21% menor)
  const so = !botao && !linha;
  const logoAnimado = (conteudo: React.ReactNode) => (
    <span style={{ position: "relative", display: "grid", flex: "none", transform: `scale(${0.3 + 0.7 * salta})`, opacity: fadeIn(salta) }}>
      <Ring frame={f} at={at + 2} size={altura * 1.7} color={c.accent} len={18} />
      {conteudo}
    </span>
  );
  const nomeAnimado = (texto: string) => (
    <span style={{ fontFamily: fonts.brand, fontWeight: pesoDoTitulo(ficha, 800), fontSize: p(corpoQueCabe(texto, so ? 80 : 52, so ? 680 : 600)), letterSpacing: "-0.02em", whiteSpace: "nowrap", transform: `scale(${bate.sx}, ${bate.sy})`, transformOrigin: "left center" }}>
      <LetterDrop text={texto} frame={f} at={nomeAt} stagger={1.4} from={-60} tilt={-10} />
    </span>
  );
  return (
    <Lugar em={em} ate={ate} lado={lado} abraca>
      <div style={{ width: p(so ? 900 : 820), maxWidth: "100%", boxSizing: "border-box", background: pele ? pele.fundo : c.light, border: `2px solid ${pele ? pele.linha : "#e3e3ea"}`, borderRadius: p(pele ? cantoDa(ficha, 36) : 36), boxShadow: pele?.sombra ?? "0 24px 60px rgba(8,10,20,.35), 0 4px 14px rgba(8,10,20,.18)", fontFamily: fonts.text, color: pele ? pele.texto : c.ink, padding: `${p(30)}px ${p(40)}px ${p(34)}px`, display: "flex", flexDirection: "column", alignItems: "center", gap: p(22) }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: p(20), maxWidth: "100%" }}>
          {/* (peças) o logo e o nome: peças sem campo (`pedacos` do cartão) */}
          {!soNome && <Pedaco id="@logo" em={(at + 2) / 30} style={{ display: "grid", flex: "none" }} imagem={src => logoAnimado(<Img src={src} style={{ height: altura, width: semNome ? "auto" : altura, maxWidth: semNome ? altura * 4.5 : altura, objectFit: "contain", display: "block" }} />)}>
            {logoAnimado(<Marca altura={altura} nome={nome} largo={semNome} />)}
          </Pedaco>}
          {(!semNome || soNome) && (
            <Pedaco id="@nome" em={nomeAt / 30} como="span" style={{ display: "flex" }} texto={nomeAnimado}>
              {nomeAnimado(nomeVisto)}
            </Pedaco>
          )}
        </div>
        {/* (H2) a `linha` DITA (com `linhaEm`: a oferta, "Primeira consulta") é o título do cartão, grande, acima
            do botão, como no cartão de chamada de onde vem; sem `linhaEm` é a linha pequena de sempre, embaixo */}
        {ofertaDita && <Pedaco id="linha" em={linhaEm} como="span" style={{ display: "block", maxWidth: p(720) }}><span style={{ display: "block", fontFamily: fonts.display, fontWeight: pesoDoTitulo(ficha, 800), fontSize: p(corpoQueCabe(linha!, 60, 700)), lineHeight: 1.1, letterSpacing: "-0.02em", color: pele ? pele.texto : c.ink, textAlign: "center", maxWidth: p(720), opacity: f < F(linhaEm!) ? 0 : fadeIn(eLinha), transform: `scale(${0.7 + 0.3 * eLinha})` }}>{emDois ? <>{palavrasDaLinha.slice(0, -1).join(" ")}{" "}<span style={{ display: "inline-block", opacity: f < F(linhaFimEm!) ? 0 : fadeIn(ePouso), transform: `translateY(${(1 - ePouso) * -p(26)}px) scale(${0.8 + 0.2 * ePouso})` }}>{palavrasDaLinha[palavrasDaLinha.length - 1]}</span></> : linha}</span></Pedaco>}
        {botao && (
          <Pedaco id="botao" em={botaoEm ?? em + 0.3}>
            <Botao texto={botao} acao={acao} em={botaoEm ?? em + 0.3} toqueEm={toqueEm} corpo={p(corpoQueCabe(botao, 46, 600))} />
          </Pedaco>
        )}
        {linha && !ofertaDita && (
          <Pedaco id="linha" como="span" style={{ display: "block", maxWidth: p(720) }}>
            <span style={{ display: "block", fontFamily: fonts.display, fontWeight: pesoDoTitulo(ficha, 700), fontSize: p(40), color: pele ? pele.texto : c.ink, textAlign: "center", maxWidth: p(720) }}>{linha}</span>
          </Pedaco>
        )}
      </div>
    </Lugar>
  );
};

/** A tela inteira: o fundo claro da marca, o logo com o anel, o nome letra a letra, o chamado. */
const Cheia: React.FC<FechamentoProps & { nome: string }> = ({ em, ate, chao, linhas = [], botao, acao = "link", botaoEm, toqueEm, linha, semNome, nome }) => {
  const f = useCurrentFrame();
  const layout = useLayout();
  const bloco = useBloco();
  const { u } = useFolha();
  // o chão escuro (2026-11-24, o filme de lançamento): o fecho não volta ao branco num filme que é todo escuro
  const daPeca = useLinha();
  // (o da peça: o fundo vivo escuro, ou uma COR escura que o pedido escolheu; a peça sem fundo dito fica clara)
  const corDaPeca = daPeca && !daPeca.fundoPadrao && !daPeca.fundo.midia && !daPeca.fundo.vivo ? daPeca.fundo.cor : null;
  const pecaEscura = daPeca?.fundo.vivo === "escuro" || (!!corDaPeca && /^#[0-9a-f]{6}$/i.test(corDaPeca) && luminance(corDaPeca) < 0.12);
  // (ponto 3) numa marca com ficha o chão é o da marca (a cor ou o degradê do site), acima do `chao` do cartão e do
  // fundo da peça: "Não aparece o cartão da casa numa marca já feita". O claro e o escuro saem da cor dele
  const ficha = useIdentidade();
  const chaoDaMarca = ficha?.chao?.degrade ?? ficha?.chao?.cor ?? null;
  // (o mesmo tom que quem fica por cima lê: `tomDoChao.daMarca` no tela.json, legenda/chao.ts)
  const tomDaMarca = tomDoChaoDaFicha(ficha);
  const noite = tomDaMarca ? tomDaMarca === "escuro" : chao ? chao === "escuro" : pecaEscura;
  const tinta = ficha?.escolhida ? c.ink : noite ? "#ffffff" : c.ink;
  // (192) no escuro escolhido, a 2ª pílula é só o contorno: a letra dela é clara
  const vazada = !!ficha?.escolhida && luminance(c.ink) > 0.5;
  // (ponto 3) no chão escuro da marca o logo vai numa placa na cor do cartão da ficha: um logo de cor some no chão
  // da própria marca (o azul da Wedofi no azul escuro). Só com logo: as iniciais já têm o disco delas
  const comPlaca = tomDaMarca === "escuro" && logoDaMarca() !== null;
  // (ponto 3, o dono 2026-11-25) uma marca feita (com ficha) e sem logo: só o nome, nunca a inicial num disco
  const soNome = !!ficha && !ficha.escolhida && logoDaMarca() === null;
  const placa = (conteudo: React.ReactNode) =>
    comPlaca ? (
      <div data-placa-do-logo="1" style={{ background: ficha?.cartao?.fundo ?? "#ffffff", borderRadius: cantoDa(ficha, 28), padding: "26px 40px", display: "grid", placeItems: "center", boxShadow: ficha?.cartao?.sombra }}>
        {conteudo}
      </div>
    ) : (
      conteudo
    );
  // (peças) o nome trocado por outro texto
  const trocado = usePedaco("@nome")?.troca;
  if (f < F(em) || f >= F(ate)) return null;
  const nomeVisto = trocado?.tipo === "texto" && typeof trocado.texto === "string" ? trocado.texto : nome;
  // (peças) cada linha com o índice dela em `linhas` (a peça `linhas.<i>`)
  const comIndice = linhas.map((l, i) => ({ ...l, i }));
  const digitadas = comIndice.filter(l => l.digitado);
  const pilulas = comIndice.filter(l => !l.digitado);
  const cps = 22;
  // as linhas digitadas: cada uma escreve a 22 letras por segundo; 1,1 s depois de a última acabar elas saem letra a letra, e a marca chega 0,85 s depois
  const escrita = Math.max(0, ...digitadas.map(l => l.em + l.texto.length / cps));
  const saem = escrita + 1.1;
  const marcaEm = digitadas.length ? saem + 0.85 : em;
  const at = F(marcaEm) + 4;
  const marca = spr(f, at, { mass: 0.7, damping: 9, stiffness: 150 });
  const nomeAt = at + 8;
  const bate = squash(f, nomeAt + nomeVisto.length * 1.6 + 6, 0.06, 16);
  const deriva = Math.sin(f * 0.03) * 40;
  const logoH = semNome ? 190 : 230;
  const largura = layout.width / u;
  const centro = layout.id === "reels" ? 43 : layout.id === "youtube" ? 44 : 45;
  const logoAnimado = (conteudo: React.ReactNode) => (
    <div style={{ position: "relative", height: logoH, transform: `translateY(${Math.sin(f * 0.07) * 6}px) scale(${0.3 + 0.7 * marca})`, opacity: fadeIn(marca) }}>
      <Ring frame={f} at={at + 2} size={logoH * 1.7} color={c.accent} len={20} />
      {conteudo}
    </div>
  );
  const nomeAnimado = (texto: string) => (
    <div style={{ fontFamily: fonts.display, fontWeight: pesoDoTitulo(ficha, 800), fontSize: corpoQueCabe(texto, texto.length > 18 ? 76 : 104, largura * 0.88), lineHeight: 1.1, color: tinta, whiteSpace: "nowrap", transform: `scale(${bate.sx}, ${bate.sy})` }}>
      <LetterDrop text={texto} frame={f} at={nomeAt} stagger={1.6} from={-120} tilt={-14} />
    </div>
  );
  return (
    <AbsoluteFill {...marcaDaCaixa(bloco?.id)} style={{ background: chaoDaMarca ?? (noite ? mix(c.accent, "#07050c", 0.88) : "#fbfbfd") }}>
      {!chaoDaMarca && <AbsoluteFill style={{ background: `radial-gradient(900px 700px at ${30 + deriva / 10}% 22%, ${noite ? alpha(mix(c.accent, "#000000", 0.2), 0.55) : mix(c.accent, "#ffffff", 0.82)} 0%, ${noite ? alpha(c.accent, 0) : "rgba(255,255,255,0)"} 70%), radial-gradient(800px 800px at ${78 - deriva / 12}% 85%, ${noite ? alpha(mix(c.second, "#000000", 0.2), 0.5) : mix(c.second, "#ffffff", 0.86)} 0%, ${noite ? alpha(c.second, 0) : "rgba(255,255,255,0)"} 70%)` }} />}
      {/* (145) a grade da ficha da conta, quando ela pede */}
      <GradeDaFicha tom={noite ? "escuro" : "claro"} />
      {digitadas.length > 0 && f < F(marcaEm) && (
        <div style={{ position: "absolute", left: "6%", right: "6%", top: "50%", transform: "translateY(-50%)", textAlign: "center", fontFamily: fonts.display, fontWeight: pesoDoTexto(ficha, 600), fontSize: (layout.id === "youtube" ? 64 : 58) * (u / (layout.id === "youtube" ? 0.8 : u)), lineHeight: 1.3, color: tinta }}>
          {digitadas.map((l, i) => {
            const letras = Array.from(l.texto);
            const n = Math.floor(clamp01((f / 30 - l.em) / (letras.length / cps)) * letras.length);
            const some = (j: number) => 1 - clamp01((f / 30 - saem - (i * 4 + j) * 0.012) / 0.25);
            return (
              <Pedaco key={i} id={`linhas.${l.i}`}>
                <div data-inteiro={l.texto}>
                  {letras.map((ch, j) => (
                    <span key={j} style={{ opacity: j < n ? some(j) : 0 }}>
                      {ch}
                    </span>
                  ))}
                </div>
              </Pedaco>
            );
          })}
        </div>
      )}
      {f >= F(marcaEm) && (
        <div style={{ position: "absolute", left: 0, right: 0, top: `${centro}%`, transform: `translateY(-50%) scale(${u})`, display: "flex", flexDirection: "column", alignItems: "center" }}>
          {/* (peças) o logo e o nome: peças sem campo; o botão e a linha: os campos deles */}
          {!soNome && <Pedaco id="@logo" em={(at + 2) / 30} style={comPlaca ? { margin: "30px 0" } : undefined} imagem={src => logoAnimado(placa(<Img src={src} style={{ height: logoH, width: semNome ? "auto" : logoH, maxWidth: semNome ? logoH * 4.5 : logoH, objectFit: "contain", display: "block" }} />))}>
            {logoAnimado(placa(<Marca altura={logoH} nome={nome} largo={semNome} />))}
          </Pedaco>}
          {(!semNome || soNome) && (
            <Pedaco id="@nome" em={nomeAt / 30} style={{ marginTop: 26 }} texto={nomeAnimado}>
              {nomeAnimado(nomeVisto)}
            </Pedaco>
          )}
          {botao && (
            <Pedaco id="botao" em={botaoEm ?? marcaEm + 0.8} style={{ marginTop: 44 }}>
              <Botao texto={botao} acao={acao} em={botaoEm ?? marcaEm + 0.8} toqueEm={toqueEm} corpo={corpoQueCabe(botao, 50, largura * 0.8)} />
            </Pedaco>
          )}
          {linha && (
            <Pedaco id="linha" style={{ marginTop: 28, maxWidth: largura * 0.84 }}>
              <div style={{ fontFamily: fonts.text, fontWeight: pesoDoTexto(ficha, 600), fontSize: 40, color: noite ? alpha("#ffffff", 0.7) : c.muted, textAlign: "center", maxWidth: largura * 0.84 }}>{linha}</div>
            </Pedaco>
          )}
          {pilulas.length > 0 && (
            <div style={{ marginTop: 52, display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
              {pilulas.map((l, i) => {
                const e = spr(f, F(l.em) - 2, SPRINGS.pop);
                // uma linha que ainda não foi dita guarda o lugar dela: a coluna nunca pula
                const primeira = i === 0;
                const toque = l.botao ? squash(f, F(l.em) + 14, 0.12, 12) : { sx: 1, sy: 1 };
                return (
                  <Pedaco key={i} id={`linhas.${l.i}`} em={(F(l.em) - 2) / 30}>
                  <div style={{ padding: primeira ? "26px 54px" : "18px 40px", borderRadius: 999, background: primeira ? c.accent : vazada ? "rgba(255,255,255,.08)" : "#fff", color: primeira ? c.onAccent : c.ink, border: primeira ? "none" : `4px solid ${c.accent}`, fontFamily: fonts.display, fontWeight: pesoDoTitulo(ficha, 700), fontSize: corpoQueCabe(l.texto, primeira ? 60 : 50, largura * 0.8), whiteSpace: "nowrap", boxShadow: primeira ? `0 18px 40px ${alpha(mix(c.accent, "#000000", 0.2), 0.33)}` : "0 10px 24px rgba(23,19,31,.10)", opacity: f < F(l.em) - 2 ? 0 : fadeIn(e), transform: `scale(${(0.6 + 0.4 * e) * toque.sx}, ${(0.6 + 0.4 * e) * toque.sy})` }}>
                    {l.texto}
                  </div>
                  </Pedaco>
                );
              })}
            </div>
          )}
        </div>
      )}
    </AbsoluteFill>
  );
};

/* (2026-12-20) O toque: o fim de um anúncio, com o botão que a rede põe embaixo do vídeo. A linha ("Toque em"), o botão
   grande com a luz dele, o dedo que chega e aperta, e as setas que apontam para baixo. Vai com `escurece`: a pessoa atrás
   escurece e desfoca. Sem a marca: ela já apareceu, ou está no botão da rede. */
const Toque: React.FC<FechamentoProps> = ({ em, ate, lado = "centro", botao = "", botaoEm, toqueEm, linha = "" }) => {
  const f = useCurrentFrame();
  const { p } = useFolha();
  const ficha = useIdentidade();
  const entra = F(botaoEm ?? em + 0.25);
  const aperta = F(toqueEm ?? (botaoEm ?? em + 0.25) + 0.9);
  const fundo = ficha?.botao?.fundo ?? c.accent;
  const letra = ficha?.botao?.texto ?? c.onAccent;
  const e = spr(f, entra, SPRINGS.pop);
  const eLinha = spr(f, F(em) + 2, SPRINGS.soft);
  const mao = ramp(f, aperta - 14, aperta - 2, ease.out);
  const dentro = ramp(f, aperta - 2, aperta + 2) - ramp(f, aperta + 4, aperta + 10);
  const onda = ramp(f, aperta, aperta + 16);
  const corpo = corpoQueCabe(botao, 68, 600);
  const canto = ficha?.botao?.canto;
  return (
    <Lugar em={em} ate={ate} lado={lado} abraca>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: `${p(10)}px ${p(40)}px`, fontFamily: fonts.display }}>
        {linha && <Pedaco id="linha">
          <div style={{ fontWeight: pesoDoTitulo(ficha, 800), fontSize: p(corpoQueCabe(linha, 92, 820)), letterSpacing: "-.035em", lineHeight: 1.15, color: "#ffffff", whiteSpace: "nowrap", textShadow: `0 ${p(4)}px ${p(26)}px rgba(0,0,0,.6)`, opacity: fadeIn(eLinha), transform: `translateY(${((1 - eLinha) * p(34)).toFixed(1)}px)` }}>{linha}</div>
        </Pedaco>}
        {botao && <div style={{ position: "relative", marginTop: p(26) }}>
          <div style={{ height: p(146), minWidth: p(560), padding: `0 ${p(62)}px`, boxSizing: "border-box", borderRadius: canto === undefined || canto === "pilula" ? 999 : p(Math.min(73, canto * 3)), background: `linear-gradient(180deg, ${mix(fundo, "#ffffff", 0.16)}, ${fundo})`, boxShadow: `0 0 ${p(64 + 22 * Math.sin(f * 0.2))}px ${alpha(fundo, 0.55)}, inset 0 ${p(3)}px 0 rgba(255,255,255,.28)`, display: "flex", alignItems: "center", justifyContent: "center", gap: p(22), color: letra, opacity: f < entra ? 0 : fadeIn(e), transform: `scale(${(e * (1 - 0.06 * dentro)).toFixed(4)})` }}>
            <Pedaco id="botao" em={entra / 30}>
              <div style={{ fontWeight: pesoDoTexto(ficha, 800), fontSize: p(corpo), letterSpacing: "-.025em", whiteSpace: "nowrap" }}>{botao}</div>
            </Pedaco>
            <svg width={p(30)} height={p(46)} viewBox="0 0 30 46" style={{ flex: "none", transform: `translateX(${(Math.sin(f * 0.25) * p(4)).toFixed(1)}px)` }}>
              <path d="M6 6L23 23L6 40" fill="none" stroke={letra} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          {/* o dedo: chega de baixo, encosta no canto do botão e aperta */}
          {mao > 0 && (
            <div style={{ position: "absolute", right: p(52 - 190 * (1 - mao)), bottom: p(-26 - 260 * (1 - mao)), width: p(88), height: p(88), opacity: mao }}>
              <div style={{ position: "absolute", inset: p(-50 * onda), borderRadius: 999, border: `${p(5)}px solid rgba(255,255,255,${(0.8 * (1 - onda) * (onda > 0 ? 1 : 0)).toFixed(3)})` }} />
              <div style={{ position: "absolute", inset: 0, borderRadius: 999, background: "rgba(255,255,255,.66)", boxShadow: `0 ${p(8)}px ${p(30)}px rgba(0,0,0,.35)`, transform: `scale(${(1 - 0.24 * dentro).toFixed(3)})` }} />
            </div>
          )}
        </div>}
        <div style={{ marginTop: p(64), display: "flex", flexDirection: "column", alignItems: "center", gap: p(8), opacity: f < entra ? 0 : fadeIn(e) }}>
          {[0, 1, 2].map(i => (
            <svg key={i} width={p(76)} height={p(40)} viewBox="0 0 84 44" style={{ opacity: 1 - i * 0.28, transform: `translateY(${(Math.sin(f * 0.23 - i * 0.6) * p(8)).toFixed(1)}px)` }}>
              <path d="M8 8L42 36L76 8" fill="none" stroke="#ffffff" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ))}
        </div>
      </div>
    </Lugar>
  );
};

/** O fim do vídeo: a marca da conta e o chamado que a fala faz. Só a marca da conta, nunca outra. */
export const Fechamento: React.FC<FechamentoProps> = props => {
  const nome = useNome();
  if (props.forma === "toque") return <Toque {...props} />;
  return props.forma === "sobre" ? <Sobre {...props} nome={nome} /> : <Cheia {...props} nome={nome} />;
};

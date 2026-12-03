import type { Def } from "../peca";
import { barras, type Barras } from "./barras";
import { caixa, type Caixa } from "./caixa";
import { calendario, type Calendario } from "./calendario";
import { carimbo, type Carimbo } from "./carimbo";
import { cartao, type Cartao } from "./cartao";
import { celular, type Celular } from "./celular";
import { contadores, type Contadores } from "./contadores";
import { etiqueta, type Etiqueta } from "./etiqueta";
import { fachada, type Fachada } from "./fachada";
import { funil, type Funil } from "./funil";
import { lanterna, type Lanterna } from "./lanterna";
import { chamado, type Chamado } from "./marca";
import { medalha, type Medalha } from "./medalha";
import { moedas, type Moedas } from "./moedas";
import { numero, type Numero } from "./numero";
import { painel, type Painel } from "./painel";
import { pessoa, type Pessoa } from "./pessoa";
import { receita, type Receita } from "./receita";
import { relogio, type Relogio } from "./relogio";
import { seta, type Seta } from "./seta";
import { chip, mensagem, texto, type Chip, type Mensagem, type Texto } from "./textos";

/* Every piece kind of the scene, by its `tipo`. A scene lists pieces as data ({ tipo: "cartao", … });
   the screen draws each one with its kind's Desenho and regras.ts reads its box, times, sounds and
   numbers. tela.json (`pecas`) documents each one's fields. */

export type Peca =
  | Barras
  | Caixa
  | Calendario
  | Carimbo
  | Cartao
  | Celular
  | Chamado
  | Chip
  | Contadores
  | Etiqueta
  | Fachada
  | Funil
  | Lanterna
  | Medalha
  | Mensagem
  | Moedas
  | Numero
  | Painel
  | Pessoa
  | Receita
  | Relogio
  | Seta
  | Texto;

export const PECAS: { [K in Peca["tipo"]]: Def<Extract<Peca, { tipo: K }>> } = {
  barras,
  caixa,
  calendario,
  carimbo,
  cartao,
  celular,
  chamado,
  chip,
  contadores,
  etiqueta,
  fachada,
  funil,
  lanterna,
  medalha,
  mensagem,
  moedas,
  numero,
  painel,
  pessoa,
  receita,
  relogio,
  seta,
  texto,
};

/** The kind of a piece (typed loosely: the film handles every kind the same way). */
export const defDe = (p: Peca) => (Object.hasOwn(PECAS, p.tipo) ? (PECAS[p.tipo] as unknown as Def<Peca>) : (undefined as unknown as Def<Peca>));

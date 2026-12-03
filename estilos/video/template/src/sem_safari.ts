/* (2026-11-29, Safari no iPhone e no Mac: o palco borrado e o relógio parado, para sempre) O Remotion 4.0.532 (e o
   4.0.547) tem UM caminho só do Safari, escolhido pelo nome do navegador (`isSafari()`: "safari" sem "chrome" nem
   "android" no `navigator.userAgent`). Depois de cada pulo do vídeo (o começo, cada corte) ele segura o player até o
   `<video>` mostrar um quadro (`bufferUntilFirstFrame`: `requestVideoFrameCallback`, `canplay`, `pause` ou `ended`),
   mesmo com o vídeo já carregado. No Safari de verdade (Simulador do iPhone, iOS 26.5, com toque no "Tocar") esse
   quadro nunca chega: o `<video>` fica pausado, o Remotion pula para o mesmo segundo duas vezes por segundo, o aviso de
   espera liga e desliga a cada quadro e o relógio não sai do 0 (2 de 3 rodadas; 0 de 5 sem o caminho). Sem ele o
   Remotion faz o que faz no Chrome: segue quando o vídeo já tem dados (`HAVE_FUTURE_DATA`). As fotos do Simulador logo
   depois de cada corte mostram o segundo certo, sem quadro velho nem preto.

   Aqui a palavra "Safari" sai da identidade que ESTA página lê, antes de o player montar. Só isso muda: as outras
   leituras do Remotion (iOS + WebKit, `isIosSafari`, para o `#t=` de um `blob:`) procuram "AppleWebKit", "Chrome/" e
   "iPhone", que ficam. O app da OneTik já se identifica sem "Safari" (`OneTikApp/x`) e toca sem travar. A página é
   só do player (o render usa o Chrome); o teste `video_projeto_player` "a second Safari check" avisa se um Remotion
   novo passar a ler o nome em outro lugar. */

const SAFARI = /^((?!chrome|android).)*safari/i;

if (typeof window !== "undefined" && SAFARI.test(window.navigator.userAgent)) {
  const semSafari = window.navigator.userAgent.replace(/\s*safari(\/[\d.]+)?/gi, "");

  Object.defineProperty(window.navigator, "userAgent", { configurable: true, get: () => semSafari });
}

export {};

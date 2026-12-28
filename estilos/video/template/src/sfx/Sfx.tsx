import { Audio, getRemotionEnvironment, Sequence, staticFile, useVideoConfig } from "remotion";
import { useMemo } from "react";
import { noMisturador } from "../peca/misturador";
import { KIT, keyChoices, type SfxEvent } from "./kit";

/** Plays a score: every event is one <Audio> placed on its frame. `master` scales the whole track. A key
    plays one of the keyboard's keystrokes (`keyChoices`), the rest their kit's file. */
export const Sfx: React.FC<{ events: SfxEvent[]; master?: number }> = ({ events, master = 1 }) => {
  const { fps } = useVideoConfig();
  const keys = useMemo(() => keyChoices(events), [events]);
  return (
    <>
      {events.map((event, i) => {
        const sound = KIT[event.kind];
        // (2026-11-18) a sound this kit does not have (a project of a newer editor in an old bundle): the
        // player leaves it out (a preview never breaks for a missing sound); a render says which one
        if (!sound) {
          if (getRemotionEnvironment().isPlayer) return null;
          throw new Error(`sfx: o kit não tem o som "${event.kind}"`);
        }
        const key = keys[i];
        return (
          <Sequence key={`${event.kind}-${i}`} from={Math.max(0, Math.round((event.t - sound.lead) * fps))} layout="none" name={`${event.kind} · ${event.on ?? ""}`}>
            <Audio src={staticFile(key ? key.file : sound.file)} volume={(event.gain ?? sound.gain) * (key ? key.factor : 1) * master} {...noMisturador()} />
          </Sequence>
        );
      })}
    </>
  );
};

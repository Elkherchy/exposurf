"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Square } from "lucide-react";
import { parseVoiceLog } from "@/lib/ocean";

interface Recognition {
  lang: string; interimResults: boolean;
  onresult: ((event: { results: { [index: number]: { [index: number]: { transcript: string } } } }) => void) | null;
  onerror: (() => void) | null; onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
}
type SpeechWindow = Window & { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };

export function VoiceLog({ spots, onApply }: { spots: { id: string; label: string }[]; onApply: (log: ReturnType<typeof parseVoiceLog>, text: string) => void }) {
  const [text, setText] = useState("");
  const [listening, setListening] = useState(false);
  const [message, setMessage] = useState("");
  const recognition = useRef<Recognition | null>(null);
  useEffect(() => () => { recognition.current?.abort(); }, []);
  function listen() {
    if (listening) { recognition.current?.stop(); return; }
    const Constructor = (window as SpeechWindow).SpeechRecognition ?? (window as SpeechWindow).webkitSpeechRecognition;
    if (!Constructor) { setMessage("Dictée indisponible ici : saisissez ou collez votre phrase ci-dessous."); return; }
    const speech = new Constructor();
    speech.lang = "fr-FR";
    speech.interimResults = false;
    speech.onresult = (event) => setText(event.results[0][0].transcript);
    speech.onerror = () => { setMessage("Microphone indisponible. Vous pouvez saisir votre phrase."); setListening(false); };
    speech.onend = () => setListening(false);
    recognition.current = speech;
    setMessage("La reconnaissance vocale peut utiliser le service de votre navigateur. Vérifiez le texte avant de l’appliquer.");
    try { speech.start(); setListening(true); } catch { setListening(false); setMessage("La dictée n’a pas pu démarrer. Saisissez votre phrase."); }
  }
  return <details className="panel mb-5 p-4">
    <summary className="min-h-8 cursor-pointer font-medium">Dicter ma session</summary>
    <p className="mt-3 text-sm text-ink-muted">Par exemple : « 2 heures à Hossegor, foule modérée, crème solaire, bouteilles en plastique. »</p>
    <label className="mt-3 block text-sm" htmlFor="voice-log">Votre phrase</label>
    <textarea id="voice-log" value={text} onChange={(e) => setText(e.target.value)} maxLength={500} rows={3} className="field mt-2 w-full py-3" />
    <div className="mt-3 flex flex-wrap gap-3"><button type="button" onClick={listen} aria-pressed={listening} className="inline-flex min-h-12 items-center gap-2 rounded-lg border border-line-strong px-4">{listening ? <Square aria-hidden="true" className="size-4" /> : <Mic aria-hidden="true" className="size-4" />}{listening ? "Arrêter" : "Utiliser le micro"}</button><button type="button" disabled={!text.trim()} onClick={() => { onApply(parseVoiceLog(text, spots), text); setMessage("Suggestions appliquées. Vérifiez le spot, les horaires et chaque carte avant l’envoi."); }} className="min-h-12 rounded-lg bg-ink px-4 text-canvas disabled:opacity-40">Préremplir les cartes</button></div>
    <p role="status" className="mt-3 text-sm text-ink-muted">{message}</p>
  </details>;
}

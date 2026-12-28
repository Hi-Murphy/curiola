/**
 * Wire every [data-say] button to speak its word with the browser's voice.
 * Buttons ship `hidden` and are only shown when speech is supported.
 */
export function wireSayIt(
  doc = document,
  speech = globalThis.speechSynthesis,
  Utterance = globalThis.SpeechSynthesisUtterance,
) {
  const supported = Boolean(speech && Utterance);
  const reveal = () => {
    for (const button of doc.querySelectorAll('[data-say]')) button.hidden = !supported;
  };
  const onClick = (event) => {
    const button = event.target.closest?.('[data-say]');
    if (!button || !supported) return;
    speech.cancel();
    const utterance = new Utterance(button.dataset.say);
    utterance.rate = 0.85;
    utterance.lang = 'en-US';
    speech.speak(utterance);
  };
  doc.addEventListener('click', onClick);
  reveal();
  return { reveal, destroy: () => doc.removeEventListener('click', onClick) };
}

/**
 * MarketAnnouncer
 * Re-exports the audio engine. Stateless render-null component kept for
 * backward compatibility — actual logic lives in useMarketAudio.
 */
export { default as useMarketAudio } from "../hooks/useMarketAudio";
export default function MarketAnnouncer() { return null; }

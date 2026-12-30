import type { CSSProperties } from 'react';
import { isSeparatelyNumbered } from '@/api/manuscripts';
import Goldwork from '@/app/components/goldwork';

/**
 * The gold drawing at the head of a text (GOLDWORK in globals.css). Nine of the best known texts have one of their own, of
 * what they speak about; the others share the incense burner, for his words, "perfumed by prophetic discourse" (Raḍī, 0.3).
 */
const DRAWINGS: Record<string, string> = {
  '1.1': 'heavens',
  '1.3': 'quern',
  '1.112': 'rain',
  '1.158': 'basket',
  '1.190': 'house',
  '2.31': 'gourd',
  '2.45': 'acacia',
  '2.53': 'papyrus',
  '3.26': 'pillars',
};

/** The same texts in ʿAṭṭār's edition, which counts in its own way (it has no Letters 31 and 53) */
const ATTAR_DRAWINGS: Record<string, string> = {
  '1.1': 'heavens',
  '1.3': 'quern',
  '1.114': 'rain',
  '1.160': 'basket',
  '1.192': 'house',
  '2.45': 'acacia',
  '3.27': 'pillars',
};

/** `section`: the text's number with its part, such as "1.3" */
export default function TextDrawing({ section, edition }: { section: string; edition: string }) {
  const name = (isSeparatelyNumbered(edition) ? ATTAR_DRAWINGS : DRAWINGS)[section] ?? 'censer';
  const files = Object.fromEntries(
    ['small', 'middle', 'wide'].flatMap((size) => [
      [`--drawing-${size}`, `url("/goldwork/${name}-${size}.svg")`],
      [`--drawing-${size}-ground`, `url("/goldwork/${name}-${size}-ground.svg")`],
    ]),
  );
  return <Goldwork className="goldwork--text" style={files as CSSProperties} />;
}

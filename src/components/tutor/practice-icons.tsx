import { Brush, SquareArrowOutUpRight, type LucideProps } from 'lucide-react';

/** Shared writing icons: Trace uses the neutral brush; Recall uses the same brush
 * in the theme's yellow, without a crown. Standard Lucide props; no state. */
export const PracticeIcon = Brush;

export function ExpertPracticeIcon({ className, ...props }: LucideProps) {
  return <Brush {...props} className={`recall-brush${className ? ` ${className}` : ''}`}/>;
}

/**
 * Details action icon: the standard "open record" square-with-arrow glyph, so it
 * reads as navigation to the detail card and never as the thin outlined (i)
 * source-note buttons elsewhere. Shared by card footers, flashcards and the
 * Practice header, so every detail shortcut shows the same mark.
 */
export const DetailsIcon = SquareArrowOutUpRight;

import { createFileRoute } from '@tanstack/react-router';
import { PreferencesPage } from '@/components/tutor/preferences';
import { pageHead } from '@/lib/mandarin';

export const Route = createFileRoute('/preferences')({ head: () => pageHead('Preferences', 'Set character typography, frequency ranking sources, study card visibility, handwriting and audio preferences in Mandarin Tutor.'), component: PreferencesPage });

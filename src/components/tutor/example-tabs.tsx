import { useContext, useEffect, useId, useMemo, useState, type ReactNode, type Ref } from 'react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { ChevronDown, ChevronUp, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { stableContext } from '@/lib/stable-context';
import { exampleTabSearch, type ExampleTab } from '@/lib/detail-example-tabs';
import { DetailLoading, useDetailLoading } from './detail-loading';
import { SectionPlaceholder } from './section-placeholder';

type Section = { id: ExampleTab; label: string; icon: LucideIcon; count?: number | undefined };
type ExampleContext = { active: ExampleTab | undefined; panelId: string; register: (section: Section) => () => void; loading: ReturnType<typeof useDetailLoading> };
const Context = stableContext<ExampleContext | null>('detailExampleTabs', null);
const order: ExampleTab[] = ['character', 'component', 'word', 'phrase', 'idiom', 'lesson'];
/** Layout observers re-arm after a previously hidden example body mounts. */
export const useExampleTab = () => useContext(Context)?.active;

const formatTabLabel = (label: string, count?: number) => typeof count === 'number' ? `${label} (${count})` : label;

/** One shared examples drawer for glyph, vocabulary and sound details. Sections
 * register availability after exact source loading; only the selected body mounts.
 * URL selection/collapse preserves browser Back and exact record links independently
 * of the Decomposition/Etymology drawer and its remembered open preference. */
export function ExampleTabs({ children }: { children: ReactNode }) {
  const search = useSearch({ strict: false });
  const navigate = useNavigate();
  const loading = useDetailLoading();
  const selected = exampleTabSearch(search.examples);
  const [sections, setSections] = useState<Section[]>([]);
  const panelId = `example-drawer-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const register = useMemo(() => (section: Section) => {
    setSections(current => [...current.filter(item => item.id !== section.id), section].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)));
    return () => setSections(current => current.filter(item => item.id !== section.id));
  }, []);
  // An absent count means that section's exact source is still loading. Do not treat it
  // as available: otherwise an idiom can open briefly, then jump to In a word when the
  // slower word bank arrives. Wait for every registered section before choosing any tab.
  const waiting = selected !== 'off' && sections.length > 0 && sections.some(section => section.count === undefined);
  // Empty sections (count === 0) stay visible as disabled tabs so learners know the
  // card is complete; if every tab in the row is empty, hide the drawer arrow too.
  const enabledSections = sections.filter(section => typeof section.count === 'number' && section.count > 0);
  const chosen = enabledSections.find(section => section.id === selected)?.id ?? enabledSections[0]?.id;
  const active = selected === 'off' || waiting ? undefined : chosen;
  const value = useMemo(() => ({ active, panelId, register, loading }), [active, panelId, register, loading]);
  // Show feedback before the URL update mounts and measures a potentially large
  // phrase/idiom list. Collapse needs no placeholder because no content is loading.
  const select = (next: ExampleTab | 'off') => {
    const action = () => navigate({ to: '.', search: prev => ({ ...prev, examples: next }), resetScroll: false });
    if (next === 'off') void action();
    else void loading.run('', action);
  };
  return <Context.Provider value={value}>
    {sections.length > 0 && <div className={`stroke-guide example-tabs${active ? ' is-open' : ''}`}>
      <div className="stroke-tabs">
        <div className="stroke-tab-list" role="tablist" aria-label="Examples">
          {sections.map(({ id, label, icon: Icon, count }) => {
            const disabled = waiting || count === 0;
            return <span className="stroke-tab-item" key={id}>
              <Button variant="ghost" role="tab" id={`${panelId}-${id}`} className="stroke-tab" disabled={disabled} aria-disabled={disabled || undefined} aria-selected={active === id} aria-controls={active === id ? panelId : undefined} onClick={() => { if (!disabled) select(active === id ? 'off' : id); }}><Icon size={13} aria-hidden="true"/>{formatTabLabel(label, count)}</Button>
            </span>;
          })}
        </div>
        {!waiting && enabledSections.length > 0 && <Button variant="ghost" size="icon" className="stroke-tabs-collapse" aria-label={active ? 'Collapse examples' : 'Expand examples'} title={active ? 'Collapse' : 'Expand'} aria-expanded={Boolean(active)} onClick={() => { if (active) select('off'); else if (chosen) select(chosen); }}>{active ? <ChevronUp size={18} aria-hidden="true"/> : <ChevronDown size={18} aria-hidden="true"/>}</Button>}
      </div>
    </div>}
    {waiting && <SectionPlaceholder heading={null} label="Examples" shape={sections.some(section => section.id === 'phrase' || section.id === 'idiom') ? 'cards' : 'tiles'} rows={2}/>}
    {children}
  </Context.Provider>;
}

/** Reuses the original standalone heading outside an examples drawer (fixtures
 * and other consumers). In a drawer, availability registers one tab, avoiding
 * duplicate headings and keeping empty optional source sections hidden. */
export function ExampleSection({ id, label, icon: Icon, available = true, count, className = 'glyph-usage-section', sectionRef, children }: { id: ExampleTab; label: string; icon: LucideIcon; available?: boolean; count?: number | undefined; className?: string; sectionRef?: Ref<HTMLElement>; children: ReactNode }) {
  const context = useContext(Context);
  const register = context?.register;
  useEffect(() => {
    if (!available || !register) return;
    return register({ id, label, icon: Icon, count });
  }, [register, available, count, id, label, Icon]);
  if (!available || (context && context.active !== id)) return null;
  return <section ref={sectionRef} className={`${className}${context ? ' stroke-drawer example-tab-panel' : ''}`} aria-label={label} {...(context ? { id: context.panelId, role: 'tabpanel', 'aria-labelledby': `${context.panelId}-${id}` } : {})}>
    {!context && <h3 className="eyebrow"><Icon size={13} aria-hidden="true"/>{formatTabLabel(label, count).toUpperCase()}</h3>}
    {context ? <DetailLoading loading={context.loading} variant="examples">{children}</DetailLoading> : children}
  </section>;
}
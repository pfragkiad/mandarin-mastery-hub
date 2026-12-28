import { useContext, useEffect, useId, useMemo, useRef, useState, type ComponentType, type ReactNode, type Ref } from 'react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { ChevronLeft, ChevronRight, Info, type LucideIcon, type LucideProps } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { stableContext } from '@/lib/stable-context';
import { exampleTabSearch, type ExampleTab } from '@/lib/detail-example-tabs';
import { DetailLoading, useDetailLoading } from './detail-loading';
import { SectionPlaceholder } from './section-placeholder';
import { SourceInfo } from './source-info';
import { ClickHint } from './click-hint';

type Section = { id: ExampleTab; label: string; icon: LucideIcon; count?: number | undefined; emphasized?: boolean; hint?: string | undefined };
type ExampleContext = { active: ExampleTab | undefined; panelId: string; register: (section: Section) => () => void; loading: ReturnType<typeof useDetailLoading> };
const Context = stableContext<ExampleContext | null>('detailExampleTabs', null);
const order: ExampleTab[] = ['character', 'component', 'radical', 'word', 'phrase', 'idiom', 'lesson'];
/** Layout observers re-arm after a previously hidden example body mounts. */
export const useExampleTab = () => useContext(Context)?.active;

const formatTabLabel = (label: string, count?: number) => typeof count === 'number' ? `${label} (${count})` : label;

/** One controlled Secondary readings/meanings switch for the Sound card and Search everything: the
 * same shared Switch + label row as the Decomposition tools, with the shared click-open (i) hint
 * beside its name (the same trigger as the View panel's Minimal row). Callers retain their exact
 * matching and remembered choice. */
export function SecondaryEntriesToggle({ checked, onCheckedChange, hint, label = 'Secondary readings' }: { checked: boolean; onCheckedChange: (checked: boolean) => void; hint: string; label?: string }) {
  return <label className="decomposition-structure-switch sound-secondary-toggle"><Switch checked={checked} onCheckedChange={onCheckedChange} aria-label={label}/><span className="flex items-center gap-2">{label}<ToggleHint label={label} hint={hint}/></span></label>;
}

/** The (i) beside a library switch: the shared click hint and trigger used by the View panel's
 * Minimal row, so every explanatory (i) in the app opens the same way. */
export function ToggleHint({ label, hint }: { label: string; hint: string }) {
  return <ClickHint side="bottom" content={<p className="text-sm">{hint}</p>}><span className="inline-flex size-6 items-center justify-center text-muted-foreground" aria-label={`About ${label.toLowerCase()}`}><Info className="size-4" aria-hidden="true"/></span></ClickHint>;
}

/** Shared horizontal viewport for Search and every detail tab row. Arrows only scroll;
 * the original tab controls retain selection, disabled states and keyboard behaviour. */
export function ScrollableTabStrip({ children }: { children: ReactNode }) {
  const strip = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ overflow: false, left: false, right: false });
  // Measure against the full strip, not the arrow-reduced viewport, so narrowing and
  // widening have the same overflow threshold. Scrolling never selects another tab.
  useEffect(() => {
    if (!strip.current || !list.current) return;
    const viewport = list.current, frame = strip.current;
    const measure = () => setEdges({ overflow: viewport.scrollWidth > frame.clientWidth + 1, left: viewport.scrollLeft > 1, right: viewport.scrollLeft + viewport.clientWidth < viewport.scrollWidth - 1 });
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(frame); observer?.observe(viewport);
    for (const child of viewport.children) observer?.observe(child);
    viewport.addEventListener('scroll', measure);
    return () => { observer?.disconnect(); viewport.removeEventListener('scroll', measure); };
  }, [children]);
  const move = (direction: number) => { const viewport = list.current; if (viewport) viewport.scrollBy({ left: direction * viewport.clientWidth * .75 }); };
  return <div ref={strip} className={`example-tab-strip${edges.overflow ? ' is-overflowing' : ''}${edges.overflow && edges.left ? ' has-left' : ''}${edges.overflow && edges.right ? ' has-right' : ''}`}>
    {edges.overflow && edges.left && <Button type="button" variant="ghost" size="icon" className="stroke-tabs-collapse example-tab-arrow example-tab-arrow-left" aria-label="Scroll tabs left" onClick={() => move(-1)}><ChevronLeft size={18} aria-hidden="true"/></Button>}
    <div ref={list} className="example-tab-viewport">{children}</div>
    {edges.overflow && edges.right && <Button type="button" variant="ghost" size="icon" className="stroke-tabs-collapse example-tab-arrow example-tab-arrow-right" aria-label="Scroll tabs right" onClick={() => move(1)}><ChevronRight size={18} aria-hidden="true"/></Button>}
  </div>;
}

/** THE section tab row: In a…, Trace | Recall, Search kinds, Finder and Collections all
 * render through this one component, so the rule under the tabs, the selected underline
 * and the row height cannot drift apart. Tabs stay on one line inside the shared chevron
 * strip; `trailing` controls (Print sheet, Find similar, Secondary entries) sit outside
 * that strip and are therefore never scrolled away or hidden by it. */
export function ExampleTabBar<Id extends string>({ sections, active, panelId, waiting = false, onSelect, trailing, below, label = 'Examples', className, mode }: { sections: { id: Id; label: string; icon: ComponentType<LucideProps>; count?: number | undefined; emphasized?: boolean; hint?: string | undefined; /** Single-key shortcut shown as the shared muted keycap. */ shortcut?: string }[]; active: Id | undefined; /** Omit when the row controls no single tabpanel. */ panelId?: string; waiting?: boolean; onSelect: (id: Id) => void; trailing?: ReactNode; /** Filter pills (Secondary entries) shown left-aligned on their own line under the rule. */ below?: ReactNode; label?: string; className?: string; /** Exposed as data-practice-mode for the Recall overlay rule. */ mode?: string }) {
  const tabs = <div className="stroke-tab-list" role="tablist" aria-label={label}>
    {sections.map(({ id, label: name, icon: Icon, count, emphasized, hint, shortcut }) => {
      const disabled = waiting || count === 0;
      return <span className="stroke-tab-item" key={id}>
        <Button type="button" variant="ghost" role="tab" id={panelId ? `${panelId}-${id}` : undefined} className={`stroke-tab${emphasized ? ' record-parent-emphasis' : ''}`} disabled={disabled} aria-disabled={disabled || undefined} aria-selected={active === id} aria-controls={panelId && active === id ? panelId : undefined} aria-keyshortcuts={shortcut} title={shortcut ? `${name} (${shortcut})` : undefined} onClick={() => { if (!disabled && active !== id) onSelect(id); }}><Icon size={13} aria-hidden="true"/>{formatTabLabel(name, count)}{shortcut && <kbd className="detail-shortcut-key" aria-hidden="true">{shortcut}</kbd>}</Button>
        {hint && <SourceInfo inline className="detail-footnote" label={`About ${name.toLowerCase()}`}>{hint}</SourceInfo>}
      </span>;
    })}
  </div>;
  return <div className={`stroke-guide example-tabs${active ? ' is-open' : ''}${className ? ` ${className}` : ''}`} data-practice-mode={mode}>
    <div className="stroke-tabs">
      <ScrollableTabStrip>{tabs}</ScrollableTabStrip>
      {trailing}
    </div>
    {below && <div className="example-tabs-below">{below}</div>}
  </div>;
}

/** Shared non-collapsible example tabs for glyph, vocabulary and sound details. Sections
 * register availability after exact source loading; only the selected body mounts.
 * URL selection preserves browser Back and exact record links. Legacy off selections
 * fall back to the first available section instead of hiding all content. */
export function ExampleTabs({ children, below }: { children: ReactNode; /** Optional filter pill under the tab rule, left-aligned (Secondary entries). */ below?: ReactNode }) {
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
  const waiting = sections.length > 0 && sections.some(section => section.count === undefined);
  // Empty sections (count === 0) stay visible as disabled tabs so learners know the
  // card is complete.
  const enabledSections = sections.filter(section => typeof section.count === 'number' && section.count > 0);
  const chosen = enabledSections.find(section => section.id === selected)?.id ?? enabledSections[0]?.id;
  const active = waiting ? undefined : chosen;
  const value = useMemo(() => ({ active, panelId, register, loading }), [active, panelId, register, loading]);
  // Show feedback before the URL update mounts and measures a potentially large
  // phrase/idiom list. Re-selecting the active tab is a no-op.
  const select = (next: ExampleTab) => {
    const action = () => navigate({ to: '.', search: prev => ({ ...prev, examples: next }), resetScroll: false });
    void loading.run('', action);
  };
  return <Context.Provider value={value}>
    {sections.length > 0 && <ExampleTabBar sections={sections} active={active} panelId={panelId} waiting={waiting} onSelect={select} below={below}/>}
    {waiting && <SectionPlaceholder heading={null} label="Examples" shape={sections.some(section => section.id === 'phrase' || section.id === 'idiom') ? 'cards' : 'tiles'} rows={2}/>}
    {children}
  </Context.Provider>;
}

/** Reuses the original standalone heading outside an examples drawer (fixtures
 * and other consumers). In a drawer, availability registers one tab, avoiding
 * duplicate headings and keeping empty optional source sections hidden. */
export function ExampleSection({ id, label, icon: Icon, available = true, count, emphasized = false, hint, className = 'glyph-usage-section', sectionRef, children }: { id: ExampleTab; label: string; icon: LucideIcon; available?: boolean; count?: number | undefined; /** Rare contextual tabs may use the shared green italic emphasis. */ emphasized?: boolean; hint?: string; className?: string; sectionRef?: Ref<HTMLElement>; children: ReactNode }) {
  const context = useContext(Context);
  const register = context?.register;
  useEffect(() => {
    if (!available || !register) return;
    return register({ id, label, icon: Icon, count, emphasized, hint });
  }, [register, available, count, emphasized, hint, id, label, Icon]);
  if (!available || (context && context.active !== id)) return null;
  return <section ref={sectionRef} className={`${className}${context ? ' stroke-drawer example-tab-panel' : ''}`} aria-label={label} {...(context ? { id: context.panelId, role: 'tabpanel', 'aria-labelledby': `${context.panelId}-${id}` } : {})}>
    {!context && <h3 className="eyebrow"><Icon size={13} aria-hidden="true"/>{formatTabLabel(label, count).toUpperCase()}{hint && <SourceInfo inline className="detail-footnote" label={`About ${label.toLowerCase()}`}>{hint}</SourceInfo>}</h3>}
    {context ? <DetailLoading loading={context.loading} variant="examples">{children}</DetailLoading> : children}
  </section>;
}
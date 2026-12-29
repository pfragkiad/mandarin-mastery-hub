import { SquareDashedMousePointer } from 'lucide-react';
import { SourceInfo } from '@/components/tutor/source-info';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { DecompositionNode } from '@/lib/character-library';
import { visibleGSourceDecompositions, resolveEnrichment, recordedLayoutDifferences, type CharacterEnrichment } from '@/lib/character-enrichment';
import { hasKnownDecomposition, modifiedIdsDisplayTree } from '@/lib/ids-tree';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { DecompositionTree, DecompositionRevealContext } from './decomposition-tree';
import { useHanziStandIns, useIdentifiedHanziForms } from './graphical-relationship';
import { useSharedLabelColumn } from './decomposition-labels';
import { comparisonTree, decompositionResolver, extendDecomposition, type ExtendedNode } from '@/lib/decomposition-extension';
import { SectionPlaceholder } from './section-placeholder';
import { componentInk } from '@/lib/practice-stroke-groups';

/** Source notation keeps its brackets, operators and separators plain; every hanzi inside it gets
 *  the same thin box the breakdown rows use, so a raw expression reads like the tree it stands in for. */
// Han script includes supplementary recorded forms without a versioned block cutoff;
// retain the existing radical-symbol range for raw source notation.
const HANZI = /^[\p{Script=Han}\u2E80-\u2FDF\u3005]$/u;
export function SourceGlyphs({ text }: { text: string }) {
  return <>{Array.from(text, (char, index) => HANZI.test(char)
    ? <span key={index} lang="zh-CN" className="source-glyph-box">{char}</span>
    : <span key={index}>{char}</span>)}</>;
}

export function useCharacterEnrichment(character: string, tree?: DecompositionNode) {
  const [result, setResult] = useState<{ character: string; tree: DecompositionNode; record: CharacterEnrichment } | null>(null);
  useEffect(() => {
    let active = true;
    if (tree) void resolveEnrichment(character, tree).then(record => {
      if (active) setResult(record ? { character, tree, record } : null);
    });
    return () => { active = false; };
  }, [character, tree]);
  return result?.character === character && result.tree === tree ? result.record : null;
}

export function CharacterDecomposition({ character, tree, source, status }: { character: string; tree: DecompositionNode; source: string; status?: string | undefined }) {
  const record = useCharacterEnrichment(character, tree);
  return <RecordedDecomposition character={character} tree={tree} source={source} status={status} record={record}/>;
}
/** Display priority never changes the original tree or the geometry-bound stroke mapping.
 *  When known recorded parts agree with G-source (including explicit missing-part gaps),
 *  the duplicate is not repeated; the original source and bindings remain unchanged.
 *  `character` owns the breakdown: its declared radical resolves shared forms such as 阝.
 *  All trees shown here share one position-label column (useSharedLabelColumn on a
 *  display:contents wrapper, so the surrounding layout is untouched), keeping long labels
 *  out of their tiles and same-depth tiles left-aligned across both breakdowns. */
export function RecordedDecomposition({ character, tree, status, record }: { character?: string | undefined; tree: DecompositionNode; source: string; status?: string | undefined; record: CharacterEnrichment | null }) {
  const baseAlternatives = useMemo(() => visibleGSourceDecompositions(record).map(alternative => ({
    ...alternative, displayTree: alternative.tree ?? modifiedIdsDisplayTree(alternative.expression),
  })), [record]);
  const hanziResolve = useMemo(() => decompositionResolver('hanzi'), [character, tree]);
  const babelstoneResolve = useMemo(() => decompositionResolver('babelstone'), [character, record]);
  const [fullTree, setFullTree] = useState<ExtendedNode | null>(null);
  const [fullAlternatives, setFullAlternatives] = useState<Record<number, ExtendedNode>>({});
  const [loading, setLoading] = useState<string | null>(null);
  // One presentation choice controls all sources; Minimal also hides structure names.
  const [minimal, setMinimal] = useState(true);
  // The top tile repeats the card's own Hanzi; hiding it leaves the parts and their settings untouched.
  const [rootTile, setRootTile] = useState(true);
  const [hanziOnly, setHanziOnly] = useState(false);
  const [audioOnReveal, setAudioOnReveal] = useState(true);
  // Exact row instances, not glyph text: repeated parts and the two sources stay independent.
  const [revealed, setRevealed] = useState<ReadonlySet<string>>(() => new Set());
  const toggleReveal = useCallback((id: string) => setRevealed(previous => {
    const next = new Set(previous);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  }), []);
  const forgetReveal = useCallback((id: string) => setRevealed(previous => {
    if (!previous.has(id)) return previous;
    const next = new Set(previous); next.delete(id); return next;
  }), []);
  useEffect(() => { setRevealed(new Set()); }, [character, tree, record, hanziOnly]);
  const generation = useRef(0);
  useEffect(() => { generation.current++; setFullTree(null); setFullAlternatives({}); setLoading(null); }, [character, tree, record]);
  const displayTree = fullTree ?? tree;
  const alternatives = baseAlternatives.map((alternative, index) => ({ ...alternative,
    displayTree: fullAlternatives[index] ?? alternative.displayTree,
  }));
  const hasHanziStructure = hasKnownDecomposition(tree);
  // Agreement with any G-source tree: the same parts in the same order count as a match even when
  // only the layout operator differs (止 ⿽上丨 vs ⿻上丨), so the G-source tree shows alone with the
  // usual "matches" line (owner's choice); a real part difference (null) keeps both trees.
  // Compare the tree actually displayed, including a source-modified display tree. This
  // suppresses duplicate presentation only; strict identities and bindings still use tree.
  const matchesGSource = alternatives.some(alternative => recordedLayoutDifferences(alternative.displayTree ? comparisonTree(alternative.displayTree) : undefined, comparisonTree(displayTree), character) !== null);
  // Where the G-source part at the same slot is identified (approved, combined reason or
  // etymology alone), the Hanzi tile presents that radical too: 王 in 顼 reads as jade.
  const identified = useIdentifiedHanziForms(character, hasHanziStructure && !matchesGSource ? tree : undefined, alternatives);
  // A look-alike that only stands in for another shape (王 in 聽) drops its own reading and meaning.
  const standIns = useHanziStandIns(character, hasHanziStructure && !matchesGSource ? tree : undefined, alternatives);
  const treesRef = useRef<HTMLDivElement | null>(null);
  const presentationClass = [minimal ? 'hide-structure-names decomposition-minimal' : '', hanziOnly ? 'decomposition-hanzi-only' : ''].filter(Boolean).join(' ');
  useSharedLabelColumn(treesRef, `${character}|${record ? 'enriched' : 'plain'}|${alternatives.length}|${matchesGSource}|${Boolean(fullTree)}|${Object.keys(fullAlternatives).join(",")}`);
  if (!hasHanziStructure && !alternatives.length) return null;
  // One (i) per breakdown (owner-requested merge): the first heading's note also carries what
  // used to sit in a separate corner (i) — source order and where the tiles lead.
  const sharedNote = <><br/>BabelStone G-source comes first; the recorded Hanzi structure is added when it differs<br/>Components link to their library cards</>;
  // Expand each source independently, then compare; never copy a source's expansion.
  async function changeDepth(reset = false) {
    const run = ++generation.current;
    const includeHanzi = hasHanziStructure;
    const indices = baseAlternatives.map((_, index) => index);
    if (reset) {
      if (includeHanzi) setFullTree(null);
      setFullAlternatives(previous => {
        const next = { ...previous };
        for (const index of indices) delete next[index];
        return next;
      });
      setLoading(null);
      return;
    }
    setLoading('all');
    await new Promise<void>(done => requestAnimationFrame(() => requestAnimationFrame(() => done())));
    try {
      const expandedTree = includeHanzi ? await extendDecomposition(tree, hanziResolve, character ? [character] : []) : null;
      const expanded: Record<number, ExtendedNode> = {};
      for (const index of indices) {
        const alternative = baseAlternatives[index];
        if (alternative?.tree) expanded[index] = await extendDecomposition(alternative.tree, babelstoneResolve, character ? [character] : []);
      }
      if (run === generation.current) {
        if (expandedTree) setFullTree(expandedTree);
        setFullAlternatives(previous => ({ ...previous, ...expanded }));
      }
    } finally { if (run === generation.current) setLoading(null); }
  }
  function depthControls() {
    const expanded = Boolean(fullTree || Object.keys(fullAlternatives).length);
    return <span className="decomposition-extension-tools">
      <span className="writer-speed-options decomposition-depth-options" role="group" aria-label="Decomposition depth">
        <Button type="button" variant="ghost" size="sm" className={expanded ? '' : 'active'} aria-pressed={!expanded} disabled={loading !== null} onClick={() => { if (expanded) void changeDepth(true); }}>Base depth</Button>
        <Button type="button" variant="ghost" size="sm" className={expanded ? 'active' : ''} aria-pressed={expanded} disabled={loading !== null} onClick={() => { if (!expanded) void changeDepth(); }}>Full depth</Button>
      </span>
      <span className="inline-flex items-center gap-4"><label className="decomposition-structure-switch" title="Hide structure names and extra reading, meaning, Radical and Traditional pills; keep text, audio and corner badges"><Switch checked={minimal} onCheckedChange={setMinimal} aria-label="Minimal"/><span>Minimal</span></label><label className="decomposition-structure-switch" title="Show the card’s own character as the top tile of each breakdown"><Switch checked={rootTile} onCheckedChange={setRootTile} aria-label="Root tile"/><span>Root tile</span></label><Separator orientation="vertical" className="h-6"/></span>
      <label className="decomposition-structure-switch" title="Blur translations, pinyin and audio in place; click a tile’s content to reveal or hide only that tile"><Switch checked={hanziOnly} onCheckedChange={setHanziOnly} aria-label="Hide translation and pinyin"/><span>Hide translation and pinyin</span></label>
      <label className="decomposition-structure-switch" title="Play the tile’s available pronunciation when its hidden content is revealed"><Switch checked={audioOnReveal} onCheckedChange={setAudioOnReveal} aria-label="Audio on reveal"/><span>Audio on reveal</span></label>
      {hanziOnly && revealed.size > 0 && <Button type="button" variant="outline" size="sm" onClick={() => setRevealed(new Set())}>{revealed.size} revealed · Hide again</Button>}
    </span>;
  }
  return <DecompositionRevealContext.Provider value={{ revealed, toggle: toggleReveal, forget: forgetReveal, autoPlay: audioOnReveal }}><div ref={treesRef} className="decomposition-trees">
    {depthControls()}

    {/* Keep the old tree mounted while resolving; feedback overlays it only after a
        short delay, so cached expansion neither flashes nor shrinks the form. */}
    <div className="decomposition-loading-stage" aria-busy={loading !== null}>
    {loading && <div className="decomposition-wait-overlay"><SectionPlaceholder heading={null} label="Extending decomposition" shape="text" rows={2}/></div>}
    <div className="decomposition-trees">
    {alternatives.map((alternative, index) => <div key={`${alternative.expression}-${index}`} className={`etymology-entry ${presentationClass}`}>
      <div className="etymology-entry-head"><h4 className="etymology-source-name">BabelStone · G-source</h4><SourceInfo inline className="detail-footnote">IDS source qualifiers · {alternative.qualifiers}<br/>Graphical structure only · not verified etymology or stroke geometry{!alternative.tree && alternative.displayTree && <><br/>Recorded with the 〾 source modifier; retained expression: {alternative.expression}</>}{index === 0 && sharedNote}</SourceInfo></div>
      {/* Modified source trees are presentation only: duplicate display may be suppressed,
          but no contextual identity propagation, strict source agreement or geometry is established. */}
      {alternative.displayTree ? <ul className="decomposition-tree" aria-label={`BabelStone G-source ${index + 1}`}><DecompositionTree showRoot={rootTile} structureNames={!minimal} hideContent={hanziOnly} key={fullAlternatives[index] ? 'full' : 'base'} node={alternative.displayTree} resolve={alternative.tree ? babelstoneResolve : undefined} owner={character} scope={character && alternative.tree ? { parent: character, expression: alternative.expression, qualifiers: alternative.qualifiers, hanziTree: hasHanziStructure ? tree : undefined, gTree: alternative.tree } : undefined}/></ul> : <p className="enrichment-expression"><span lang="zh-CN"><SourceGlyphs text={alternative.expression}/></span><small>Source notation retained; tree unavailable.</small></p>}
    </div>)}
    {hasHanziStructure && (matchesGSource
      ? <p className="enrichment-expression"><small>The recorded graphical structure matches the G-source breakdown above.</small></p>
      : <div className={`etymology-entry ${presentationClass}`}>
        <div className="etymology-entry-head"><h4 className="etymology-source-name">Hanzi graphical structure</h4><SourceInfo inline className="detail-footnote">{status ?? 'Imported graphical structure · not verified etymology'}{!alternatives.length && sharedNote}</SourceInfo></div>
        <ul className="decomposition-tree" aria-label="Hanzi graphical structure"><DecompositionTree showRoot={rootTile} structureNames={!minimal} hideContent={hanziOnly} key={fullTree ? 'full' : 'base'} node={displayTree} resolve={hanziResolve} owner={character} identified={identified} standIns={standIns}/></ul>
      </div>)}
    </div></div>
  </div></DecompositionRevealContext.Provider>;
}
export function ComponentPicker({ record, selected, onSelect }: { groupingSource?: string; onGroupingSourceChange?: ((source: string) => void) | undefined; record: CharacterEnrichment; selected: string; onSelect: (path: string) => void }) {
  return <div className="enrichment-note"><h4 className="eyebrow"><SquareDashedMousePointer size={13} aria-hidden="true"/>COMPONENT STROKES<SourceInfo inline className="detail-footnote">Colours group this character's own strokes by component. The grouping is automatic and not yet checked.<br/>Stroke order loads online.</SourceInfo></h4>
    {record.mapping.groups.length ? <><div className="component-picker">{record.mapping.groups.map((group, palette) => {
      const path = JSON.stringify(group.path);
      return <Button key={path} variant="outline" size="sm" aria-pressed={selected === path} aria-label={`Highlight ${group.glyph} strokes ${group.strokeIndices.map(i => i + 1).join(', ')}`} onClick={() => onSelect(selected === path ? '' : path)}><span className="component-color-marker" style={{ background: componentInk(palette) }}/><span lang="zh-CN">{group.glyph}</span><span>{group.strokeIndices.map(i => i + 1).join(', ')}</span></Button>;
    })}</div>{record.mapping.unknownStrokeIndices.length > 0 && <p>{record.mapping.unknownStrokeIndices.length} source strokes remain unassigned.</p>}</> : <div className="record-gap"><p>No recorded stroke-to-component mapping is available.</p></div>}
  </div>;
}

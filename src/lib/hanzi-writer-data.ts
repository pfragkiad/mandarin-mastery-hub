/**
 * Fetches one character's recorded Hanzi Writer Data file (version-pinned).
 *
 * The same published package file is served by several public hosts. A single
 * host can be unreachable on a learner's network (blocked, filtered or down),
 * which used to leave Trace/Recall permanently on "couldn't load". We therefore
 * try the hosts in order and return the first real answer.
 *
 * Tricky bits:
 * - Every host serves the identical bytes of hanzi-writer-data@2.0.1, so the
 *   SHA-256 that binds enrichment sidecars to this geometry stays valid.
 * - A 404 is a definitive "no outline recorded" and is returned as-is: we never
 *   keep searching for, or substitute, another glyph's geometry.
 * - Only network failures and server errors (5xx) move on to the next host.
 */
const VERSION = '2.0.1';
const HOSTS = [
  `https://cdn.jsdelivr.net/npm/hanzi-writer-data@${VERSION}/`,
  `https://unpkg.com/hanzi-writer-data@${VERSION}/`,
  `https://fastly.jsdelivr.net/npm/hanzi-writer-data@${VERSION}/`,
];
/** The host that last answered, tried first next time so later glyphs don't wait on a dead one. */
let preferred = 0;

export async function fetchHanziWriterData(character: string): Promise<Response> {
  const file = `${encodeURIComponent(character)}.json`;
  let failure: unknown = new Error('Stroke data unavailable');
  for (let step = 0; step < HOSTS.length; step += 1) {
    const index = (preferred + step) % HOSTS.length;
    try {
      const response = await fetch(`${HOSTS[index]}${file}`);
      if (response.status < 500) { preferred = index; return response; }
      failure = new Error('Stroke data unavailable');
    } catch (error) { failure = error; }
  }
  throw failure;
}

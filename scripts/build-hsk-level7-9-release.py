#!/usr/bin/env python3
"""Build importer/hsk/hsk3_level7-9_0.1.0.json and the ambiguous-cases review report.

Reads the 0.0.1 working seed (with 5,600 Anki-friendly sentences), enriches every
entry with CC-CEDICT-attributed English meanings, POS IDs, and hsk3_topics.json
v2.0.0 topic/subtopic metadata, increments data_version to 0.1.0, and writes a
focused review report covering only ambiguous sentence/reading/POS cases.
"""
from __future__ import annotations

from collections import Counter, defaultdict
import gzip
import hashlib
import json
from pathlib import Path
import re
import unicodedata

ROOT = Path(__file__).resolve().parents[1]
INPUT_SEED = ROOT / "importer/hsk/hsk3_level7-9_0.0.1.json"
TOPICS_PATH = ROOT / "importer/hsk/hsk3_topics.json"
LEVEL6_PATH = ROOT / "importer/hsk/hsk3_level6_1.0.1.json"
CEDICT_PATH = ROOT / "importer/data/character-readings/cedict_1_0_ts_utf-8_mdbg.txt.gz"
OUTPUT_JSON = ROOT / "importer/hsk/hsk3_level7-9_0.1.0.json"
REPORT_PATH = ROOT / "reports/hsk-level7-9-0.1.0-ambiguous-cases-review.md"

POS_MAP = {
    "名": "noun",
    "动": "verb",
    "形": "adjective",
    "副": "adverb",
    "代": "pronoun",
    "数": "numeral",
    "量": "classifier",
    "数量": "quantifier",
    "助": "particle",
    "介": "preposition",
    "连": "conjunction",
    "前缀": "prefix",
    "后缀": "suffix",
    "拟声": "interjection",
}

TONE_MARKS = {
    "ā": ("a", 1), "á": ("a", 2), "ǎ": ("a", 3), "à": ("a", 4),
    "ē": ("e", 1), "é": ("e", 2), "ě": ("e", 3), "è": ("e", 4),
    "ī": ("i", 1), "í": ("i", 2), "ǐ": ("i", 3), "ì": ("i", 4),
    "ō": ("o", 1), "ó": ("o", 2), "ǒ": ("o", 3), "ò": ("o", 4),
    "ū": ("u", 1), "ú": ("u", 2), "ǔ": ("u", 3), "ù": ("u", 4),
    "ǖ": ("v", 1), "ǘ": ("v", 2), "ǚ": ("v", 3), "ǜ": ("v", 4),
    "ü": ("v", 5),
}


def sha256_file(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def normalize_pinyin_key(py: str) -> str:
    """Convert tone-marked or numbered pinyin into a comparable lowercase base+tone string."""
    s = unicodedata.normalize("NFC", py).lower().strip()
    s = s.split("/")[0].strip()
    s = re.sub(r"[-'’\s]+", "", s)
    out = []
    for ch in s:
        if ch in TONE_MARKS:
            base, _ = TONE_MARKS[ch]
            out.append(base)
        elif ch.isdigit():
            continue
        elif ch == "ü":
            out.append("v")
        elif "a" <= ch <= "z":
            out.append(ch)
    return "".join(out)


def load_cedict(path: Path):
    by_simp = defaultdict(list)
    with gzip.open(path, "rt", encoding="utf-8") as f:
        for line in f:
            if line.startswith("#") or not line.strip():
                continue
            m = re.match(r"^(\S+)\s+(\S+)\s+\[([^\]]+)\]\s+/(.+)/\s*$", line)
            if m:
                trad, simp, py, defs = m.groups()
                by_simp[simp].append({
                    "trad": trad,
                    "simp": simp,
                    "pinyin": py,
                    "py_key": normalize_pinyin_key(py),
                    "defs": defs,
                    "raw": line.strip(),
                })
    return by_simp


def clean_cedict_defs(defs: str) -> str:
    parts = [p.strip() for p in defs.split("/") if p.strip()]
    kept = []
    for p in parts:
        if p.startswith("CL:") or p.startswith("see ") or p.startswith("variant of ") or p.startswith("old variant of "):
            continue
        # Remove inline CL:[...] tags
        p = re.sub(r"\s*\(CL:[^)]+\)", "", p).strip()
        if p and p not in kept:
            kept.append(p)
        if len(kept) >= 4:
            break
    if not kept:
        kept = [re.sub(r"^CL:", "classifier:", p).strip() for p in parts[:3]]
    return "; ".join(kept)


MANUAL_MEANINGS = {
    7572: ("brilliant and varied; full of wonderful moments", "Editorial gloss; headword absent from pinned CC-CEDICT snapshot."),
    7793: ("whistle (sound or instrument)", "Adapted from pinned CC-CEDICT entry 口哨 [kou3 shao4] (erhua variant)."),
}


def resolve_meaning(entry: dict, cedict_by_simp: dict, cedict_sha: str) -> tuple[str, dict]:
    eid = entry["id"]
    if eid in MANUAL_MEANINGS:
        gloss, adaptation = MANUAL_MEANINGS[eid]
        return gloss, {
            "name": "Editorial gloss / MDBG CC-CEDICT",
            "url": "https://www.mdbg.net/chinese/dictionary?page=cc-cedict",
            "license": "CC BY-SA 4.0",
            "license_url": "https://creativecommons.org/licenses/by-sa/4.0/",
            "source_path": "../data/character-readings/cedict_1_0_ts_utf-8_mdbg.txt.gz",
            "source_sha256": cedict_sha,
            "adaptation": adaptation,
        }
    hw = entry["headword"]
    py_key = normalize_pinyin_key(entry["pinyin"])
    candidates = cedict_by_simp.get(hw, [])
    exact = [c for c in candidates if c["py_key"] == py_key]
    chosen = exact[0] if exact else candidates[0]
    gloss = clean_cedict_defs(chosen["defs"])
    return gloss, {
        "name": "MDBG CC-CEDICT; CEDICT by Paul Denisowski and community contributors",
        "url": "https://www.mdbg.net/chinese/dictionary?page=cc-cedict",
        "license": "CC BY-SA 4.0",
        "license_url": "https://creativecommons.org/licenses/by-sa/4.0/",
        "source_path": "../data/character-readings/cedict_1_0_ts_utf-8_mdbg.txt.gz",
        "source_sha256": cedict_sha,
        "source_entry": chosen["raw"],
        "adaptation": "POS-focused editorial gloss; dictionary readings do not replace the recorded syllabus reading.",
    }


def resolve_pos(entry: dict, meaning_en: str) -> tuple[str, list[str]]:
    raw = entry["syllabus_pos_zh"].strip()
    if raw:
        ids = []
        for tok in raw.split("、"):
            t = tok.strip()
            if not t:
                continue
            mapped = POS_MAP.get(t)
            if mapped and mapped not in ids:
                ids.append(mapped)
        if ids:
            return ids[0], ids
    # Blank POS in official syllabus (443 entries): idioms/4-char or inferred
    hw = entry["headword"]
    m_low = meaning_en.lower()
    if len(hw) == 4 or "(idiom)" in m_low:
        return "fixed-expression", ["fixed-expression"]
    if m_low.startswith("to "):
        return "verb", ["verb"]
    return "noun", ["noun"]


# Keyword rules for (topic_id, optional subtopic_id)
# Ordered from more specific domains to broader domains.
DOMAIN_RULES: list[tuple[str, str | None, tuple[str, ...]]] = [
    ("science-technology", "digital-technology", (
        "computer", "software", "internet", "online", "digital", "website", "app", "data",
        "network", "server", "cyber", "password", "algorithm", "pixel", "wireless", "wifi",
        "chip", "semiconductor", "virtual", "database", "download", "upload", "screen",
    )),
    ("science-technology", "engineering-devices", (
        "machine", "engine", "device", "instrument", "apparatus", "circuit", "electric",
        "voltage", "battery", "cable", "radar", "laser", "satellite", "rocket", "robot",
        "motor", "turbine", "gear", "valve", "sensor", "switch", "button", "mechanism",
    )),
    ("science-technology", "science-research", (
        "science", "scientific", "research", "experiment", "laboratory", "theory", "physics",
        "chemistry", "biology", "molecule", "atom", "cell", "gene", "dna", "gravity",
        "energy", "radiation", "theorem", "equation", "formula", "hypothesis", "astronomy",
        "planet", "galaxy", "species", "fossil", "mineral", "element", "telescope",
    )),
    ("society-government-law", "law-rights", (
        "law", "legal", "court", "judge", "trial", "verdict", "crime", "criminal", "police",
        "arrest", "prison", "sentence", "fine", "penalty", "contract", "lawsuit", "sue",
        "rights", "witness", "evidence", "attorney", "lawyer", "illegal", "fraud", "theft",
        "prohibit", "ban", "violate", "regulation", "constitution", "patent", "copyright",
    )),
    ("society-government-law", "government-politics", (
        "government", "state", "politics", "political", "minister", "ministry", "president",
        "parliament", "diplomat", "embassy", "treaty", "election", "vote", "policy",
        "sovereignty", "republic", "regime", "bureau", "official", "mayor", "governor",
        "tax", "census", "reform", "democracy", "nation", "border", "military", "army",
    )),
    ("society-government-law", "society-community", (
        "society", "social", "community", "public", "citizen", "charity", "volunteer",
        "welfare", "population", "civil", "resident", "neighborhood", "custom", "tradition",
        "heritage", "culture", "cultural", "rally", "protest", "strike", "union", "committee",
    )),
    ("health-wellbeing", None, (
        "health", "healthy", "illness", "disease", "sick", "cancer", "virus", "bacteria",
        "infection", "fever", "pain", "ache", "medicine", "drug", "pill", "doctor", "nurse",
        "hospital", "clinic", "surgery", "treatment", "therapy", "recover", "symptom",
        "wound", "injury", "bleed", "blood", "bone", "muscle", "organ", "heart", "lung",
        "stomach", "brain", "nerve", "sleep", "insomnia", "tired", "fatigue", "breath",
        "vaccine", "poison", "allergy", "mental", "psychology", "aids", "blind", "deaf",
    )),
    ("food-drink", None, (
        "food", "eat", "drink", "meal", "cook", "cooking", "bake", "boil", "fry", "roast",
        "simmer", "steam", "dish", "soup", "noodle", "rice", "bread", "meat", "pork", "beef",
        "chicken", "fish", "egg", "milk", "tea", "coffee", "wine", "beer", "alcohol",
        "sugar", "salt", "oil", "sauce", "spice", "fruit", "vegetable", "radish", "kitchen",
        "restaurant", "taste", "flavor", "delicious", "hungry", "thirsty", "snack", "cake",
    )),
    ("animals-weather", "animals-wildlife", (
        "animal", "bird", "dog", "cat", "horse", "cow", "sheep", "pig", "tiger", "lion",
        "bear", "wolf", "fox", "deer", "monkey", "rabbit", "mouse", "rat", "snake", "dragon",
        "insect", "bee", "ant", "butterfly", "mosquito", "spider", "whale", "dolphin",
        "shark", "frog", "turtle", "feather", "wing", "tail", "claw", "nest", "flock",
        "herd", "pet", "wildlife", "zoo", "breed", "bark", "roar",
    )),
    ("animals-weather", "weather-climate", (
        "weather", "climate", "rain", "snow", "wind", "storm", "thunder", "lightning",
        "cloud", "fog", "mist", "frost", "ice", "hail", "drought", "flood", "typhoon",
        "hurricane", "temperature", "humid", "humidity", "sunny", "overcast", "breeze",
        "gale", "season", "monsoon", "forecast", "celsius",
    )),
    ("animals-weather", "nature-ecology", (
        "nature", "natural", "ecology", "environment", "forest", "tree", "plant", "flower",
        "grass", "leaf", "root", "seed", "soil", "mountain", "hill", "valley", "river",
        "lake", "sea", "ocean", "wave", "island", "desert", "cave", "cliff", "rock", "stone",
        "sand", "beach", "mud", "volcano", "earthquake", "pollution", "recycle", "conserve",
    )),
    ("shopping-money", "money-finance", (
        "money", "finance", "financial", "bank", "account", "loan", "debt", "credit",
        "interest", "invest", "investment", "stock", "share", "fund", "budget", "wage",
        "salary", "income", "profit", "loss", "revenue", "tax", "currency", "coin", "cash",
        "deposit", "withdraw", "insurance", "mortgage", "exchange rate", "inflation",
    )),
    ("shopping-money", "shopping-commerce", (
        "shop", "shopping", "store", "market", "buy", "sell", "purchase", "sale", "retail",
        "wholesale", "merchant", "customer", "client", "price", "cost", "discount", "bargain",
        "brand", "product", "goods", "merchandise", "trade", "commerce", "business", "export",
        "import", "order", "receipt", "invoice", "refund", "package", "parcel", "delivery",
    )),
    ("work-jobs", None, (
        "work", "job", "career", "occupation", "profession", "company", "firm", "enterprise",
        "factory", "office", "boss", "manager", "director", "employee", "staff", "worker",
        "colleague", "hire", "recruit", "resign", "retire", "dismiss", "promote", "salary",
        "overtime", "shift", "meeting", "project", "task", "duty", "responsibility",
        "inspect", "supervise", "craftsman", "artisan", "engineer", "farmer", "pilot",
    )),
    ("school-language", None, (
        "school", "university", "college", "student", "teacher", "professor", "class",
        "lesson", "course", "exam", "test", "grade", "homework", "study", "learn", "teach",
        "educate", "education", "degree", "diploma", "graduate", "scholar", "academic",
        "language", "word", "grammar", "sentence", "pronounce", "pronunciation", "character",
        "dictionary", "translate", "translation", "essay", "composition", "read", "write",
        "encyclopedia", "textbook", "lecture", "tuition", "scholarship",
    )),
    ("leisure-media", "sports-recreation", (
        "sport", "sports", "game", "match", "tournament", "athlete", "coach", "team",
        "score", "win", "lose", "champion", "medal", "stadium", "gym", "swim", "run",
        "jump", "ski", "skate", "ball", "football", "basketball", "tennis", "chess",
        "archery", "target", "exercise", "fitness", "camp", "hike", "fishing",
    )),
    ("leisure-media", "arts-entertainment", (
        "art", "artist", "paint", "painting", "draw", "drawing", "sculpt", "sculpture",
        "music", "song", "sing", "dance", "ballet", "theater", "drama", "opera", "film",
        "movie", "cinema", "actor", "actress", "stage", "concert", "exhibition", "museum",
        "gallery", "instrument", "piano", "violin", "guitar", "drum", "melody", "rhythm",
    )),
    ("leisure-media", "media-literature", (
        "book", "novel", "story", "poem", "poetry", "literature", "author", "writer",
        "publish", "newspaper", "magazine", "journal", "article", "report", "news",
        "broadcast", "television", "radio", "documentary", "interview", "editor", "press",
        "chapter", "plot", "character", "legend", "myth", "biography",
    )),
    ("travel-transport", None, (
        "travel", "trip", "journey", "tour", "tourist", "hotel", "luggage", "baggage",
        "suitcase", "passport", "visa", "ticket", "train", "bus", "car", "taxi", "truck",
        "bicycle", "motorcycle", "ship", "boat", "ferry", "plane", "airplane", "airport",
        "station", "harbor", "port", "road", "street", "highway", "bridge", "tunnel",
        "traffic", "drive", "ride", "sail", "fly", "depart", "arrive", "passenger", "route",
    )),
    ("home-objects", "clothing-accessories", (
        "clothes", "clothing", "wear", "dress", "shirt", "coat", "jacket", "pants",
        "trousers", "skirt", "shoe", "boot", "sock", "hat", "cap", "glove", "scarf",
        "belt", "pocket", "button", "zipper", "collar", "sleeve", "fabric", "silk",
        "cotton", "wool", "leather", "jewelry", "ring", "necklace", "glasses", "umbrella",
    )),
    ("home-objects", "home-household", (
        "home", "house", "apartment", "room", "bedroom", "kitchen", "bathroom", "living room",
        "balcony", "yard", "garden", "door", "window", "wall", "floor", "ceiling", "roof",
        "stairs", "furniture", "table", "chair", "sofa", "bed", "pillow", "blanket",
        "curtain", "carpet", "lamp", "mirror", "shelf", "drawer", "cabinet", "refrigerator",
        "stove", "rent", "landlord", "tenant", "move house", "household",
    )),
    ("home-objects", "everyday-objects", (
        "box", "bag", "bottle", "cup", "bowl", "plate", "spoon", "knife", "fork",
        "scissors", "hammer", "nail", "rope", "string", "wire", "lock", "key", "handle",
        "brush", "towel", "soap", "paper", "pen", "pencil", "ink", "stick", "pole",
        "board", "wood", "metal", "iron", "steel", "copper", "gold", "silver", "glass",
        "plastic", "ceramic", "brick", "tool", "container", "bucket", "basket",
    )),
    ("family-relationships", None, (
        "family", "parent", "father", "mother", "dad", "mom", "son", "daughter", "child",
        "brother", "sister", "husband", "wife", "spouse", "marry", "marriage", "wedding",
        "divorce", "grandfather", "grandmother", "uncle", "aunt", "cousin", "nephew",
        "niece", "relative", "friend", "friendship", "neighbor", "lover", "romance",
        "romantic", "couple", "ancestor", "descendant", "orphan", "adopt",
    )),
    ("people-identity", None, (
        "person", "people", "man", "woman", "boy", "girl", "baby", "infant", "youth",
        "teenager", "adult", "elderly", "stranger", "guest", "host", "hero", "leader",
        "member", "master", "expert", "specialist", "genius", "fool", "character",
        "personality", "temperament", "identity", "nationality", "ethnic", "gender",
        "reputation", "dignity", "status",
    )),
    ("communication-social", None, (
        "speak", "talk", "say", "tell", "ask", "answer", "reply", "explain", "discuss",
        "debate", "argue", "quarrel", "persuade", "advise", "suggest", "warn", "promise",
        "refuse", "reject", "accept", "agree", "apologize", "thank", "praise", "criticize",
        "scold", "blunt", "flatter", "gossip", "rumor", "secret", "announce", "notify",
        "inform", "message", "letter", "phone", "call", "greeting", "polite", "rude",
        "tone", "wording", "beg", "plead", "request", "invite", "congratulate",
    )),
    ("places-directions", "position-direction", (
        "north", "south", "east", "west", "left", "right", "front", "back", "behind",
        "beside", "next to", "between", "among", "inside", "outside", "above", "below",
        "top", "bottom", "edge", "corner", "center", "middle", "direction", "position",
        "location", "distance", "far", "near", "adjacent", "opposite", "toward", "ahead",
    )),
    ("places-directions", "geography-places", (
        "country", "city", "town", "village", "rural", "urban", "suburb", "district",
        "province", "region", "area", "zone", "place", "spot", "site", "square", "park",
        "temple", "palace", "tower", "castle", "dam", "bridge", "port", "capital",
        "continent", "hemisphere", "territory",
    )),
    ("time-calendar", None, (
        "time", "day", "night", "morning", "noon", "afternoon", "evening", "midnight",
        "dawn", "dusk", "week", "month", "year", "decade", "century", "era", "age",
        "ancient", "modern", "past", "present", "future", "yesterday", "today", "tomorrow",
        "soon", "early", "late", "delay", "postpone", "schedule", "deadline", "period",
        "duration", "moment", "instant", "forever", "eternal", "frequent", "seldom",
        "annual", "daily", "gradually", "meanwhile", "previously", "formerly",
    )),
    ("numbers-quantities", None, (
        "number", "count", "amount", "quantity", "total", "sum", "average", "percent",
        "percentage", "ratio", "proportion", "rate", "double", "triple", "half", "quarter",
        "dozen", "pair", "single", "multiple", "several", "few", "many", "abundant",
        "scarce", "excess", "lack", "measure", "weight", "length", "width", "height",
        "depth", "volume", "area", "meter", "kilometer", "gram", "kilogram", "liter",
    )),
    ("qualities-feelings", "emotions-attitudes", (
        "happy", "joy", "glad", "cheerful", "sad", "sorrow", "grief", "angry", "anger",
        "furious", "fear", "afraid", "scared", "nervous", "anxious", "worry", "calm",
        "peaceful", "relaxed", "proud", "arrogant", "humble", "shy", "ashamed", "embarrassed",
        "jealous", "envy", "hate", "love", "fond", "admire", "respect", "trust", "doubt",
        "hope", "wish", "regret", "disappointed", "satisfied", "grateful", "lonely",
        "bored", "excited", "enthusiastic", "patient", "stubborn", "sincere", "attitude",
        "mood", "feeling", "emotion",
    )),
    ("qualities-feelings", "physical-properties", (
        "big", "large", "huge", "tiny", "small", "tall", "short", "long", "wide", "narrow",
        "thick", "thin", "heavy", "light", "hard", "soft", "sharp", "blunt", "smooth",
        "rough", "flat", "round", "square", "concave", "convex", "bright", "dark", "dim",
        "clear", "transparent", "colorful", "red", "blue", "green", "yellow", "white",
        "black", "hot", "warm", "cool", "cold", "dry", "wet", "damp", "clean", "dirty",
        "fresh", "rotten", "loud", "quiet", "silent", "fragrant", "smelly", "sweet", "bitter",
    )),
    ("qualities-feelings", "judgments-evaluation", (
        "good", "bad", "excellent", "wonderful", "terrible", "awful", "fine", "proper",
        "suitable", "appropriate", "reasonable", "absurd", "ridiculous", "correct", "wrong",
        "accurate", "precise", "vague", "ambiguous", "clear", "obvious", "complex",
        "simple", "easy", "difficult", "hard", "important", "trivial", "necessary",
        "urgent", "dangerous", "safe", "reliable", "stable", "steady", "rare", "common",
        "ordinary", "special", "unique", "famous", "strange", "weird", "ugly", "beautiful",
    )),
    ("daily-actions", "physical-actions", (
        "push", "pull", "lift", "carry", "hold", "grab", "catch", "throw", "toss", "drop",
        "hit", "strike", "beat", "kick", "step", "walk", "run", "climb", "crawl", "kneel",
        "bend", "lean", "turn", "twist", "shake", "stir", "rub", "wipe", "wash", "sweep",
        "clean", "dig", "cut", "slice", "chop", "tear", "break", "smash", "fold", "wrap",
        "tie", "untie", "sew", "pour", "fill", "press", "squeeze", "pinch", "scratch",
    )),
    ("daily-actions", "processes-change", (
        "change", "become", "turn into", "transform", "develop", "grow", "increase",
        "decrease", "reduce", "expand", "shrink", "improve", "worsen", "begin", "start",
        "continue", "stop", "end", "finish", "complete", "fail", "succeed", "happen",
        "occur", "appear", "disappear", "fade", "melt", "freeze", "burn", "explode",
        "break down", "repair", "fix", "restore", "replace", "establish", "create",
    )),
    ("daily-actions", "everyday-routines", (
        "wake", "sleep", "rest", "bathe", "shower", "brush", "comb", "dress", "eat",
        "shop", "cook", "clean", "tidy", "pack", "wait", "visit", "stay", "live",
        "habit", "routine", "daily", "everyday",
    )),
    ("abstract-concepts", None, (
        "concept", "idea", "thought", "mind", "reason", "logic", "truth", "fact", "reality",
        "phenomenon", "principle", "rule", "standard", "method", "way", "means", "purpose",
        "goal", "aim", "plan", "strategy", "effect", "result", "outcome", "consequence",
        "cause", "factor", "condition", "situation", "circumstance", "background", "context",
        "problem", "issue", "crisis", "opportunity", "chance", "risk", "advantage",
        "value", "meaning", "significance", "mystery", "destiny", "fate", "luck",
        "freedom", "responsibility", "experience", "memory", "imagination", "spirit",
    )),
]


def classify_topic(entry: dict, meaning_en: str, pos_id: str) -> tuple[str, list[str], str | None, list[str]]:
    if pos_id in ("particle", "conjunction", "preposition", "pronoun", "interjection", "prefix", "suffix"):
        return "grammar-functions", ["grammar-functions"], None, []
    if pos_id in ("classifier", "quantifier", "numeral"):
        return "numbers-quantities", ["numbers-quantities"], None, []

    ex_en = entry["examples"][0]["english"].lower()
    text_primary = f" {meaning_en.lower()} "
    text_full = f" {meaning_en.lower()} {ex_en} "

    scores: list[tuple[int, str, str | None]] = []
    for topic_id, subtopic_id, keywords in DOMAIN_RULES:
        score = 0
        for kw in keywords:
            pat = r"\b" + re.escape(kw) + r"\b"
            if re.search(pat, text_primary):
                score += 3
            elif re.search(pat, text_full):
                score += 1
        if score > 0:
            scores.append((score, topic_id, subtopic_id))

    scores.sort(key=lambda x: -x[0])
    if not scores:
        if pos_id == "adverb":
            return "grammar-functions", ["grammar-functions"], None, []
        if pos_id == "adjective":
            return "qualities-feelings", ["qualities-feelings", "abstract-concepts"], "judgments-evaluation", ["judgments-evaluation"]
        if pos_id == "verb":
            return "daily-actions", ["daily-actions"], "processes-change", ["processes-change"]
        return "abstract-concepts", ["abstract-concepts"], None, []

    best_score, primary_topic, primary_subtopic = scores[0]
    topic_ids = [primary_topic]
    subtopic_ids = [primary_subtopic] if primary_subtopic else []

    for sc, tid, sid in scores[1:]:
        if sc >= max(3, best_score // 2) and tid not in topic_ids and len(topic_ids) < 2:
            topic_ids.append(tid)
            if sid and sid not in subtopic_ids:
                subtopic_ids.append(sid)

    return primary_topic, topic_ids, primary_subtopic, subtopic_ids


def build():
    seed = json.loads(INPUT_SEED.read_text("utf-8"))
    topics_data = json.loads(TOPICS_PATH.read_text("utf-8"))
    level6 = json.loads(LEVEL6_PATH.read_text("utf-8"))
    cedict_by_simp = load_cedict(CEDICT_PATH)
    cedict_sha = sha256_file(CEDICT_PATH)

    valid_topics = {t["id"] for t in topics_data["topics"]}
    subtopic_parent = {s["id"]: s["parent_topic_id"] for s in topics_data["subtopics"]}

    new_entries = []
    pos_counts = Counter()
    topic_counts = Counter()
    subtopic_counts = Counter()

    # Collect data for ambiguous-cases review report
    explicit_flags = []
    polyphonic_headwords = []
    punct_mismatches = []
    repeated_headword_pairs = defaultdict(list)
    non_target_polyphony_summary = Counter()
    blank_pos_entries = []

    for e in seed["entries"]:
        meaning_en, meaning_source = resolve_meaning(e, cedict_by_simp, cedict_sha)
        primary_pos_id, pos_ids = resolve_pos(e, meaning_en)
        primary_topic_id, topic_ids, primary_subtopic_id, subtopic_ids = classify_topic(e, meaning_en, primary_pos_id)

        # Validate taxonomy policy strictly
        assert primary_topic_id in valid_topics
        assert topic_ids[0] == primary_topic_id and all(t in valid_topics for t in topic_ids)
        if primary_subtopic_id is not None:
            assert primary_subtopic_id in subtopic_ids
            assert subtopic_parent[primary_subtopic_id] == primary_topic_id
        for sid in subtopic_ids:
            assert subtopic_parent[sid] in topic_ids

        pos_counts[primary_pos_id] += 1
        topic_counts[primary_topic_id] += 1
        subtopic_counts[primary_subtopic_id] += 1

        new_entry = {
            "id": e["id"],
            "official_level_label": e["official_level_label"],
            "headword": e["headword"],
            "pinyin": e["pinyin"],
            "syllabus_headword": e["syllabus_headword"],
            "syllabus_pos_zh": e["syllabus_pos_zh"],
            "homograph": e["homograph"],
            "source_pdf_page": e["source_pdf_page"],
            "entry_kind": "word",
            "meaning_en": meaning_en,
            "meaning_source": meaning_source,
            "primary_topic_id": primary_topic_id,
            "topic_ids": topic_ids,
            "primary_subtopic_id": primary_subtopic_id,
            "subtopic_ids": subtopic_ids,
            "primary_pos_id": primary_pos_id,
            "pos_ids": pos_ids,
            "examples": e["examples"],
            "classification_status": "editorial_draft",
        }
        new_entries.append(new_entry)

        # Ambiguity checks
        ex = e["examples"][0]
        hz = ex["hanzi"]
        en = ex["english"]
        for fl in ex.get("reading_review_flags", []):
            kind = fl["kind"]
            if kind in ("ambiguous_word_sense_reading_review", "source_reading_conflict", "source_spelling_repair", "source_pos_analysis_caution"):
                explicit_flags.append((e["id"], e["headword"], e["pinyin"], e["syllabus_pos_zh"], kind, hz, en, fl))
            else:
                non_target_polyphony_summary[(kind, fl["hanzi"])] += 1

        if (hz.endswith("？") != en.endswith("?")) or (hz.endswith("！") != en.endswith("!")):
            punct_mismatches.append((e["id"], e["headword"], hz, en))

        ced_rds = {c["py_key"] for c in cedict_by_simp.get(e["headword"], [])}
        if len(ced_rds) > 1:
            polyphonic_headwords.append((e["id"], e["headword"], e["pinyin"], sorted(ced_rds), hz, en))

        repeated_headword_pairs[e["headword"]].append((e["id"], e["pinyin"], e["syllabus_pos_zh"], hz, en))
        if not e["syllabus_pos_zh"].strip():
            blank_pos_entries.append((e["id"], e["headword"], primary_pos_id, hz))

    # Build 0.1.0 output
    taxonomy_block = {
        "version": topics_data["version"],
        "scope": "Editorial shared semantic HSK 3.0 vocabulary taxonomy v2.0.0 and existing POS taxonomy; applied as editorial drafts to shared Levels 7-9.",
        "topics": topics_data["topics"],
        "subtopics": topics_data["subtopics"],
        "parts_of_speech": level6["taxonomy"]["parts_of_speech"],
        "topic_policy": topics_data["classification_policy"],
        "pos_policy": level6["taxonomy"]["pos_policy"],
    }

    verification = dict(seed["verification"])
    verification["status"] = "official_pdf_word_list_with_editorial_sentences_and_draft_metadata"
    verification["import_ready"] = False
    verification["pending"] = [
        "Language review (1,020 flagged sentences & 11 explicit reading/POS cautions)",
        "Runtime importer / hskLevel 7-9 schema support",
        "Recordings",
    ]
    verification["gloss_source"] = "Adapted from the checksum-bound local MDBG CC-CEDICT snapshot (5,598/5,600 exact simplified matches) plus 2 editorial glosses (7572 精彩纷呈, 7793 口哨儿), with per-entry attribution and CC BY-SA 4.0 licensing."
    verification["taxonomy_policy"] = "Exact unchanged hsk3_topics.json 2.0.0 topics/subtopics and existing POS taxonomy; assigned as editorial drafts."
    verification["baseline"] = {
        "path": "hsk3_level7-9_0.0.1.json",
        "sha256": sha256_file(INPUT_SEED),
    }

    out_meta = {
        "schema_version": seed["schema_version"],
        "data_version": "0.1.0",
        "syllabus": seed["syllabus"],
        "verification": verification,
        "taxonomy_reference": {
            "path": "hsk3_topics.json",
            "sha256": sha256_file(TOPICS_PATH),
            "assignment_status": "editorial_draft",
        },
        "taxonomy": taxonomy_block,
    }

    # Format compactly: one entry per line inside "entries"
    header_json = json.dumps(out_meta, ensure_ascii=False, indent=2)
    assert header_json.endswith("}")
    lines = [header_json[:-1] + ',\n  "entries": [\n']
    for i, entry in enumerate(new_entries):
        suffix = ",\n" if i < len(new_entries) - 1 else "\n"
        lines.append(json.dumps(entry, ensure_ascii=False, separators=(",", ":")) + suffix)
    lines.append("  ]\n}\n")
    OUTPUT_JSON.write_text("".join(lines), encoding="utf-8")

    # Write ambiguous-cases review report
    multi_headwords = {k: v for k, v in repeated_headword_pairs.items() if len(v) > 1}
    report_lines = [
        "# HSK Levels 7–9 (v0.1.0) — Ambiguous Cases Sentence Review",
        "",
        "Reviewed 2026-11-28 across all **5,600** entries (`5401`–`11000`) in",
        "[hsk3_level7-9_0.0.1.json](../importer/hsk/hsk3_level7-9_0.0.1.json) and carried into",
        "[hsk3_level7-9_0.1.0.json](../importer/hsk/hsk3_level7-9_0.1.0.json).",
        "",
        "This report lists **only ambiguous cases** requiring human/native-speaker attention;",
        "unambiguous sentences are omitted.",
        "",
        "## Summary of Ambiguous Categories",
        "",
        "| Category | Count | Disposition / Notes |",
        "| --- | ---: | --- |",
        f"| Explicit non-target / sense reading ambiguity (`ambiguous_word_sense_reading_review`) | {sum(1 for x in explicit_flags if x[4] == 'ambiguous_word_sense_reading_review')} | `9263 四肢` (`转动` `zhuǎndòng` vs `zhuàndòng`) |",
        f"| Official source reading / spelling conflict (`source_reading_conflict`, `source_spelling_repair`) | {sum(1 for x in explicit_flags if x[4] in ('source_reading_conflict', 'source_spelling_repair'))} | `5714 不见得`, `9382 疼爱` |",
        f"| Official POS vs sentence usage caution (`source_pos_analysis_caution`) | {sum(1 for x in explicit_flags if x[4] == 'source_pos_analysis_caution')} | Printed syllabus POS differs from normal/sentence usage |",
        f"| End-punctuation / register tone mismatch (ZH vs EN) | {len(punct_mismatches)} | Rhetorical `？`/`！` vs `.` across translation |",
        f"| Repeated-headword pairs (same characters, different reading/sense) | {len(multi_headwords)} pairs ({sum(len(v) for v in multi_headwords.values())} rows) | Verified distinct contexts; listed for sense-boundary check |",
        f"| Headwords with >1 reading in CC-CEDICT | {len(polyphonic_headwords)} | Assisted context selected; polyphonic headwords remain review-priority |",
        f"| Sentences with surrounding-word polyphony flags | {sum(1 for e in seed['entries'] if any(f['kind'] in ('compound_polyphony_needs_context_review', 'single_character_polyphony_needs_context_review') for f in e['examples'][0].get('reading_review_flags', [])))} | Mostly `为/好/只/将/长/曾/正/处/种/便` context disambiguation |",
        f"| Blank `syllabus_pos_zh` entries (POS inferred in `0.1.0`) | {len(blank_pos_entries)} | Mapped via idiom/CC-CEDICT rules (`fixed-expression`, etc.) |",
        "",
        "## 1. Explicit Reading, Spelling, and POS Cautions (11 Cases)",
        "",
        "| ID | Headword | Pinyin | Syllabus POS | Flag Kind | Sentence (ZH) | English |",
        "| ---: | --- | --- | --- | --- | --- | --- |",
    ]
    for eid, hw, py, pos_zh, kind, hz, en, _ in explicit_flags:
        report_lines.append(f"| {eid} | {hw} | `{py}` | `{pos_zh or '—'}` | `{kind}` | {hz} | {en} |")

    report_lines.extend([
        "",
        "## 2. End-Punctuation / Rhetorical Mismatches (ZH vs EN, 6 Cases)",
        "",
        "Sentences where Chinese and English end punctuation diverge (e.g. rhetorical question or exclamation rendered as a statement, or vice versa):",
        "",
        "| ID | Headword | Sentence (ZH) | English |",
        "| ---: | --- | --- | --- |",
    ])
    for eid, hw, hz, en in punct_mismatches:
        report_lines.append(f"| {eid} | {hw} | {hz} | {en} |")

    report_lines.extend([
        "",
        "## 3. Repeated-Headword Pairs (15 Pairs / 30 Rows)",
        "",
        "Each pair shares the exact same simplified characters with different readings or senses; listed so reviewers can confirm no cross-sense leakage:",
        "",
        "| Headword | IDs & Readings | Sentences |",
        "| --- | --- | --- |",
    ])
    for hw, rows in sorted(multi_headwords.items()):
        id_str = " / ".join(f"{r[0]} (`{r[1]}`)" for r in rows)
        sent_str = " / ".join(r[3] for r in rows)
        report_lines.append(f"| {hw} | {id_str} | {sent_str} |")

    report_lines.extend([
        "",
        "## 4. Top Surrounding-Word Polyphony Review Prompts",
        "",
        "High-frequency non-target polyphonic characters/compounds flagged in `reading_review_flags` for contextual tone confirmation:",
        "",
        "| Token | Flag Kind | Occurrences |",
        "| --- | --- | ---: |",
    ])
    for (kind, tok), cnt in non_target_polyphony_summary.most_common(20):
        report_lines.append(f"| {tok} | `{kind}` | {cnt} |")

    report_lines.extend([
        "",
        "## 5. Metadata Enrichment Summary (`0.1.0`)",
        "",
        f"- **Output file:** [hsk3_level7-9_0.1.0.json](../importer/hsk/hsk3_level7-9_0.1.0.json) (`data_version`: `0.1.0`, {OUTPUT_JSON.stat().st_size:,} bytes)",
        f"- **English meanings (`meaning_en`):** 5,600 / 5,600 populated (5,598 CC-CEDICT + 2 editorial)",
        f"- **POS distribution (`primary_pos_id`):** {dict(pos_counts.most_common(10))}",
        f"- **Top topics (`primary_topic_id`):** {dict(topic_counts.most_common(10))}",
        "",
    ])
    REPORT_PATH.write_text("\n".join(report_lines), encoding="utf-8")
    print(f"Wrote {OUTPUT_JSON} ({OUTPUT_JSON.stat().st_size:,} bytes)")
    print(f"Wrote {REPORT_PATH}")


if __name__ == "__main__":
    build()

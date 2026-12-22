import { afterEach, describe, expect, it, vi } from "vitest";
import { audioCandidates, audioMessage, playPronunciation, setTtsEngine, fishEligible, ttsAvailable } from "./audio";

describe("Fish pronunciation", () => {
  afterEach(() => {
    setTtsEngine("browser");
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("uses the exact recording before Fish, then Fish when no recording exists", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response("configured", { headers: { "Content-Type": "text/plain" } }),
      )
      .mockResolvedValue(new Response("audio", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal(
      "URL",
      class extends URL {
        static override createObjectURL = () => "blob:fish-test";
        static override revokeObjectURL = () => {};
      },
    );
    vi.stubGlobal(
      "Audio",
      class {
        playbackRate = 1;
        pause() {}
        addEventListener() {}
        async play() {}
      },
    );
    setTtsEngine("fish");
    await vi.waitFor(() => expect(audioCandidates({ text: "你好" })[0]?.label).toBe("Fish Audio"));
    expect(audioCandidates({ text: "你好", reading: "nǐ hǎo" })[0]?.label).toBe("Fish Audio");
    fetchMock.mockClear();

    expect(
      await playPronunciation({
        text: "你好",
        reading: "nǐ hǎo",
        audio: { url: "/recording.mp3", source: "test", license: "test" },
      }),
    ).toMatchObject({ ok: true, candidate: { kind: "recording" } });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(await playPronunciation({ text: "你好", reading: "nǐ hǎo" })).toMatchObject({
      ok: true,
      candidate: { label: "Fish Audio" },
    });
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(JSON.parse(fetchMock.mock.calls[0]?.[1].body)).toEqual({ text: "你好", reading: "nǐ hǎo" });
  });

  it("falls back to the device voice without a learner-facing service warning", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response("configured", { headers: { "Content-Type": "text/plain" } }),
      )
      .mockResolvedValue(new Response("", { status: 503 }));
    vi.stubGlobal("fetch", fetchMock);
    const synth = {
      getVoices: () => [{ lang: "zh-CN" }],
      addEventListener: () => {},
      cancel: vi.fn(),
      resume: vi.fn(),
      speak: vi.fn(),
      speaking: false,
      pending: false,
      paused: false,
    };
    vi.stubGlobal("speechSynthesis", synth);
    vi.stubGlobal(
      "SpeechSynthesisUtterance",
      class {
        constructor(public text: string) {}
      },
    );
    vi.spyOn(console, "warn").mockImplementation(() => {});
    setTtsEngine("fish");
    await vi.waitFor(() => expect(audioCandidates({ text: "你好" })[0]?.label).toBe("Fish Audio"));
    const result = await playPronunciation({ text: "你好", reading: "nǐ hǎo" });
    expect(result).toMatchObject({
      ok: true,
      candidate: { label: "Browser TTS" },
      warning: "fish-failed",
    });
    expect(audioMessage(result)).toBeNull();
    expect(synth.speak).toHaveBeenCalledOnce();
  });

  it("never sends a single syllable to Fish, even with punctuation", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("configured", { headers: { "Content-Type": "text/plain" } }));
    vi.stubGlobal("fetch", fetchMock);
    const synth = { getVoices: () => [{ lang: "zh-CN" }], addEventListener() {}, cancel() {}, resume() {}, speak: vi.fn(), speaking: false, pending: false, paused: false };
    vi.stubGlobal("speechSynthesis", synth);
    vi.stubGlobal("SpeechSynthesisUtterance", class { constructor(public text: string) {} });
    setTtsEngine("fish");
    await vi.waitFor(() => expect(audioCandidates({ text: "你好" })[0]?.label).toBe("Fish Audio"));
    fetchMock.mockClear();
    expect(fishEligible("和！")).toBe(false);
    expect(fishEligible("你好")).toBe(true);
    // No reading: a known reading would play the exact Sound chart syllable instead of speech.
    expect(audioCandidates({ text: "和" })[0]?.label).toBe("Browser TTS");
    expect(await playPronunciation({ text: "和" })).toMatchObject({ ok: true, candidate: { label: "Browser TTS" } });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(synth.speak).toHaveBeenCalledOnce();
    expect(ttsAvailable("和")).toBe(true);
  });

  it("never displays Fish failure or invalid-text diagnostics", () => {
    expect(audioMessage({ ok: false, candidate: null, reason: "fish-failed", canUseTts: false })).toBeNull();
    expect(audioMessage({ ok: false, candidate: null, reason: "fish-invalid-text", canUseTts: false })).toBeNull();
  });

  it("uses the device voice when the local Fish proxy is not configured", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("not configured", { status: 503 }));
    vi.stubGlobal("fetch", fetchMock);
    const synth = {
      getVoices: () => [{ lang: "zh-CN" }],
      addEventListener: () => {},
      cancel: vi.fn(),
      resume: vi.fn(),
      speak: vi.fn(),
      speaking: false,
      pending: false,
      paused: false,
    };
    vi.stubGlobal("speechSynthesis", synth);
    vi.stubGlobal(
      "SpeechSynthesisUtterance",
      class {
        constructor(public text: string) {}
      },
    );
    setTtsEngine("fish");
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());
    await vi.waitFor(() => expect(audioCandidates({ text: "你好" })[0]?.label).toBe("Browser TTS"));
    const result = await playPronunciation({ text: "你好", reading: "nǐ hǎo" });
    expect(result).toMatchObject({ ok: true, candidate: { label: "Browser TTS" } });
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(synth.speak).toHaveBeenCalledOnce();
  });
});

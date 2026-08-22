// The about page is dated, and the slider changes the date. Everything that
// differs between the three -- the shell at the prompt, the command that opens
// each section, the label on the slider -- is collected here so a new era is
// one entry rather than a search through the page.

export type Era = 'early' | 'retro' | 'modern'

// Slider order: oldest on the left.
export const ERAS: Era[] = ['early', 'retro', 'modern']

// Written out in full because Tailwind strips rules in @layer components whose
// class never appears literally in the source. A template literal such as
// `era-${era}` is invisible to that scan, which silently removed the standalone
// .era-retro block holding the beige palette -- the compound rules survived,
// so the page looked half-styled rather than unstyled, which is worse.
export const ERA_CLASS: Record<Era, string> = {
  early: 'era-early',
  retro: 'era-retro',
  modern: 'era-modern',
}

// `shell` is what the switch is labelled with, in preference to the operating
// system: it is the thing that actually prints the prompt above, so the label
// names what you are looking at rather than the era it belongs to. `label` is
// left for the screen-reader announcement, where "Unix" carries more than "sh".
export const SHELL: Record<
  Era,
  { prompt: string; read: string; shell: string; label: string; year: string }
> = {
  // A glass teletype on the network that became the internet.
  early: { prompt: '$', read: 'cat', shell: 'sh', label: 'Unix', year: '1969' },
  // The beige box. type is DOS's cat.
  retro: { prompt: 'C:\\>', read: 'type', shell: 'COMMAND.COM', label: 'Windows', year: '1994' },
  // zsh, which is what a Mac hands you, sitting on the host this is served from.
  modern: { prompt: 'mason@dill.digital ~ %', read: 'cat', shell: 'zsh', label: 'macOS', year: 'now' },
}

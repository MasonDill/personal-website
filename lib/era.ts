// The site is dated, and the switch in the header changes the date. Everything
// that differs between the three -- the shell at the prompt, the command that
// opens each page, the extension a script would carry -- is collected here so
// a new era is one entry rather than a search through the app.

export type Era = 'early' | 'retro' | 'modern'

// Switch order: oldest on the left.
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

// Everything that differs between the eras.
//
// `shell` names the thing that prints the prompt, and it is what the about
// panel's head is labelled with; `ext` is the extension a script for that
// shell would carry, so the head can read ABOUT.sh rather than ABOUT.TXT.
//
// `name` is what the switch calls the era out loud. Each one names the thing
// its interface is physically made of rather than the system it is quoting:
// naming the systems turns the site into a list of other people's products,
// and a year is a fact about the machine rather than about what is on the
// screen. `label` and `year` stay for the screen reader, where the concrete
// referent is worth more than the evocative one.
export const SHELL: Record<
  Era,
  {
    prompt: string
    read: string
    shell: string
    ext: string
    name: string
    label: string
    year: string
  }
> = {
  // A glass teletype on the network that became the internet. The screen is
  // the point: everything here is a coating that glows when struck.
  early: {
    prompt: '$',
    read: 'cat',
    shell: 'sh',
    ext: 'sh',
    name: 'Phosphor',
    label: 'Unix',
    year: '1969',
  },
  // The beige box. type is DOS's cat, and a script is a .bat. Every control
  // in it is a raised or sunken edge; take those away and nothing is left.
  retro: {
    prompt: 'C:\\>',
    read: 'type',
    shell: 'COMMAND.COM',
    ext: 'bat',
    name: 'Bevel',
    label: 'Windows',
    year: '1994',
  },
  // zsh, which is what a Mac hands you, sitting on the host this is served
  // from. A single hairline is doing the work the bevels used to.
  modern: {
    prompt: 'mason@dill.digital ~ %',
    read: 'cat',
    shell: 'zsh',
    ext: 'zsh',
    name: 'Hairline',
    label: 'macOS',
    year: 'now',
  },
}

// The command that opens each page, so a page can announce itself the way its
// era would have. Kept here rather than in the pages for the same reason the
// prompts are: an era is one entry, not a search through the app.
export const COMMANDS: Record<Era, { projects: string; photos: string; contact: string }> = {
  early: {
    projects: 'ls -l ~/src',
    photos: 'ls -l ~/photos',
    contact: 'mail mason@dill.digital',
  },
  retro: {
    projects: 'dir C:\\SRC',
    photos: 'dir C:\\PHOTOS',
    contact: 'mail mason@dill.digital',
  },
  modern: {
    projects: 'ls -l ~/src',
    photos: 'ls -l ~/photos',
    contact: 'mail mason@dill.digital',
  },
}

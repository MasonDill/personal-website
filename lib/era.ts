// The site is dated, and the switch in the header changes the date. Everything
// that differs between the four -- the shell at the prompt, the command that
// opens each page, the extension a script would carry -- is collected here so
// a new era is one entry rather than a search through the app.

export type Era = 'early' | 'retro' | 'modern' | 'parallax'

// Switch order: oldest on the left.
export const ERAS: Era[] = ['early', 'retro', 'modern', 'parallax']

// Written out in full because Tailwind strips rules in @layer components whose
// class never appears literally in the source. A template literal such as
// `era-${era}` is invisible to that scan, which silently removed the standalone
// .era-retro block holding the beige palette -- the compound rules survived,
// so the page looked half-styled rather than unstyled, which is worse.
export const ERA_CLASS: Record<Era, string> = {
  early: 'era-early',
  retro: 'era-retro',
  modern: 'era-modern',
  parallax: 'era-modern era-parallax',
}

// Everything that differs between the eras.
//
// `shell` names the thing that prints the prompt, and it is what the about
// panel's head is labelled with; `ext` is the extension a script for that
// shell would carry, so the head can read ABOUT.sh rather than ABOUT.TXT.
//
// `name` is what the switch calls the era out loud, and every one of them is a
// surface rather than a period: the coating that glows, the colour of the
// case plastic, the grey of the next case, the material the panes are cut
// from. "Modern"
// was the odd one, a date pretending to be a material, and it dated badly the
// moment a newer era arrived to its right. `label` and `year` stay for the
// screen reader, where the concrete referent is useful alongside it.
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
  // The beige box on its teal desktop -- named for what the box was moulded
  // from, the way Graphite is named for what the next one was milled from.
  // The desktop behind it stays teal; that is the colour, not the era. type is
  // DOS's cat, and a script is a .bat.
  retro: {
    prompt: 'C:\\>',
    read: 'type',
    shell: 'COMMAND.COM',
    ext: 'bat',
    name: 'Plastic',
    label: 'Windows',
    year: '1994',
  },
  // zsh, which is what a Mac hands you, sitting on the host this is served
  // from.
  modern: {
    prompt: 'mason@dill.digital ~ %',
    read: 'cat',
    shell: 'zsh',
    ext: 'zsh',
    name: 'Graphite',
    label: 'macOS',
    year: 'now',
  },
  parallax: {
    prompt: 'mason@dill.digital spatial %',
    read: 'open',
    shell: 'spatial',
    ext: 'glass',
    name: 'Glass',
    label: 'Spatial interface',
    year: 'beyond',
  },
}

// The command that opens each page, so a page can announce itself the way its
// era would have. Kept here rather than in the pages for the same reason the
// prompts are: an era is one entry, not a search through the app.
export const COMMANDS: Record<
  Era,
  { projects: string; photos: string; contact: string; createComponent: string }
> = {
  early: {
    projects: 'ls -l ~/src',
    photos: 'ls -l ~/photos',
    contact: 'mail mason@dill.digital',
    createComponent: 'cat ~/writing/create-component',
  },
  retro: {
    projects: 'dir C:\\SRC',
    photos: 'dir C:\\PHOTOS',
    contact: 'mail mason@dill.digital',
    createComponent: 'type C:\\WRITING\\CREATE~1.TXT',
  },
  modern: {
    projects: 'ls -l ~/src',
    photos: 'ls -l ~/photos',
    contact: 'mail mason@dill.digital',
    createComponent: 'cat ~/writing/create-component.md',
  },
  parallax: {
    projects: 'open projects.space',
    photos: 'open photos.space',
    contact: 'open contact.space',
    createComponent: 'open create-component.space',
  },
}

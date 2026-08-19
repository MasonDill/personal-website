// Shared so the attribution on the home page can never drift out of sync with
// the model that actually generates the remarks.
export const RIFF_MODEL = 'claude-haiku-4-5'

// The button that asks for a remark picks one of these at random per quote.
// A fixed label made the feature look like a single fixed trick; the verbs
// vary, so the invitation reads a little differently each time.
//
// Three registers on purpose: the mystical ones play the feature straight, the
// deflating ones admit what is actually behind the curtain, and the
// philosophical ones take the whole business far too seriously. Drawing from
// all three means the button regularly undercuts its own ceremony.
export const SCRY_LABELS = [
  // Oracular.
  'Scry for wisdom',
  'Consult the oracle',
  'Divine its meaning',
  'Read the omens',
  'Pontificate',
  'Ask the augur',
  'Seek counsel',
  'Interpret the signs',
  'Hazard a reading',
  'Cast the bones',
  'Solicit commentary',
  // Deflationary.
  'Ask a computer',
  'Automate insight',
  'Predict the next token',
  'Outsource the thinking',
  'Summon a stochastic parrot',
  'Compute a witticism',
  'Defer to the machine',
  'Multiply some matrices',
  'Interpolate a joke',
  'Ask the weights',
  'Commune with the dataset',
  // Existential, and rationalist about it.
  'Ponder the ineffable',
  'Contemplate the absurd',
  'Stare into the abyss',
  'Interrogate the premise',
  'Examine the unexamined',
  'Seek first principles',
  'Update your priors',
  'Doubt',
] as const

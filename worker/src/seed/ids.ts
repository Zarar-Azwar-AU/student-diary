export const IDS = {
  claire: 'user_claire',
  jenkins: 'user_jenkins',
  noah: 'user_noah',
  leo: 'user_leo',
  maya: 'user_maya',
  aarav: 'user_aarav',
  chloe: 'user_chloe',
  daniel: 'user_daniel',
  emily: 'user_emily',
  marcus: 'user_marcus',
  priya: 'user_priya',
  owen: 'user_owen',
  samira: 'user_samira',
  sarah: 'user_sarah',
  mark: 'user_mark',
  vikram: 'user_vikram',
  linda: 'user_linda',
  meera: 'user_meera',
  helene: 'user_helene',
  nina: 'user_nina',
  joon: 'user_joon',
  principal: 'user_principal',
  admin: 'user_admin',
  jordan: 'user_jordan',
  class5b: 'class_5b',
  class2a: 'class_2a',
  class6b: 'class_6b',
  hwGarden: 'hw_garden',
  hwRivers: 'hw_rivers',
  hwFractions: 'hw_fractions',
  hwGrammar: 'hw_grammar',
  hwMaya: 'hw_maya_reading',
  hwOwen: 'hw_owen_essay',
  noteLeo: 'note_leo_science',
  noteMaya: 'note_maya_reading',
  noteAarav: 'note_aarav_math',
  noteOwen: 'note_owen',
  meetLeo: 'meet_leo',
  meetPriya: 'meet_priya',
  meetMaya: 'meet_maya',
  meetAarav: 'meet_aarav',
  annMidterm: 'ann_midterm',
  annSports: 'ann_sports',
  annLibrary: 'ann_library',
  ann2a: 'ann_2a_reading',
} as const

export function utcDay(base: Date, offsetDays: number): string {
  const d = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate() + offsetDays))
  return d.toISOString().slice(0, 10)
}

export function utcStamp(base: Date, offsetDays: number, hours = 15, minutes = 0): string {
  return new Date(
    Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate() + offsetDays, hours, minutes, 0),
  ).toISOString()
}

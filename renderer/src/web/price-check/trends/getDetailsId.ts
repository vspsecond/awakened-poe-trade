import { ParsedItem, ItemRarity, ItemCategory, ItemInfluence } from '@/parser'
import { SPECIAL_SUPPORT_GEM, floorToBracket } from '../filters/create-item-filters'
import { JEWELLERY, ARMOUR, WEAPON } from '@/parser/meta'

export function isValuableBasetype (item: ParsedItem): boolean {
  if (
    !(item.rarity === ItemRarity.Normal || item.rarity === ItemRarity.Magic || item.rarity === ItemRarity.Rare) ||
    !item.category
  ) return false

  return (
    JEWELLERY.has(item.category) ||
    ARMOUR.has(item.category) ||
    WEAPON.has(item.category) ||
    item.category === ItemCategory.Quiver
  )
}

export function getDetailsId (item: ParsedItem) {
  if (item.category === ItemCategory.Gem) {
    return forSkillGem(item)
  }
  if (item.category === ItemCategory.Map) {
    return forMap(item)
  }
  if (item.rarity === ItemRarity.Unique) {
    return forUniqueItem(item)
  }
  if (isValuableBasetype(item)) {
    return forBasetype(item)
  }
  if (item.info.refName === 'Filled Coffin') {
    const stat = item.statsByType[0]
    const t = {
      ns: item.info.namespace,
      name: stat.stat.ref.replace('#', String(stat.sources[0].contributes?.value)),
      variant: floorToBracket(item.itemLevel!, [1, 70, 80, 84]).toString()
    }
    console.log(t)
    return t
  }
  return {
    ns: item.info.namespace,
    name: item.info.refName,
    variant: undefined
  }
}

// Exile Lens: poe.ninja has "Drox Map (Tier 16)" since maps lost their area name
function forMap (item: ParsedItem) {
  const { namespace: ns, refName } = item.info
  if (item.rarity === ItemRarity.Unique) return { ns, name: refName, variant: 'T0' }

  const boss = item.statsByType
    .map(({ stat }) => /^Map (?:is occupied by (.+)|contains (.+)'s Citadel)$/.exec(stat.ref))
    .find(match => match)
  return {
    ns,
    name: [
      boss && (boss[1] ?? boss[2]),
      refName,
      item.mapTier && `(Tier ${item.mapTier})`
    ].filter(Boolean).join(' '),
    variant: variant(['T0', (refName === 'Vaal Temple Map') ? 'Atlas' : 'Gen-24'])
  }
}

function forSkillGem (item: ParsedItem) {
  let variant = ''
  // Exile Lens: every level counts for a gem with few of them ("Empower Support")
  if (item.info.gem!.maxLevel < 20 || item.gemLevel! >= 20) {
    variant += `${item.gemLevel}`
  } else {
    variant += '1'
  }
  if (
    item.quality &&
    !SPECIAL_SUPPORT_GEM.includes(item.info.refName) &&
    !(item.info.refName === 'Brand Recall' && item.isCorrupted)
    // @TODO(poe.ninja blocking): !(item.info.refName === 'Blood and Sand' && item.isCorrupted)
  ) {
    // Gem Q20 with up to 4xGCP (TODO: should this rule apply to corrupted gems?)
    const q = (item.quality >= 16 && item.quality <= 20) ? 20 : item.quality
    variant += `/${q}`
  }
  if (item.isCorrupted && item.info.refName !== 'Portal') {
    variant += 'c'
  }

  let name = item.info.refName
  if (item.vaalGem) {
    // Exile Lens: "Vaal Arc" or "Vaal Arc (Arc of Surging)"
    name = item.info.gem!.transfigured
      ? `${item.vaalGem.refName} (${name})`
      : item.vaalGem.refName
  }
  return { ns: item.info.namespace, name, variant }
}

// Exile Lens: the order poe.ninja names them in
const INFLUENCES = ['Shaper', 'Elder', 'Crusader', 'Redeemer', 'Warlord', 'Hunter'] as ItemInfluence[]

function forBasetype (item: ParsedItem) {
  const influences = INFLUENCES.filter(name =>
    // its implicit: "Has Elder, Shaper and all Conqueror Influences"
    item.influences.includes(name) || item.info.refName === 'Astrolabe Amulet')

  return {
    ns: item.info.namespace,
    name: item.info.refName,
    variant: variant([
      (item.itemLevel! >= 86) ? '86+' : String(item.itemLevel!),
      (influences.length) ? influences.join('/') : null
    ])
  }
}

function forUniqueItem (item: ParsedItem) {
  if (!item.uniqueBase) return
  // Exile Lens: these cost much more or less than the ordinary one
  if (item.isFoulborn) return

  return {
    ns: item.info.namespace,
    name: item.info.refName,
    variant: variant([
      getUniqueVariant(item),
      (item.category === ItemCategory.Flask) ? null
        : (item.category === ItemCategory.SanctumRelic) ? 'Relic'
            : (item.category === ItemCategory.Tincture) ? 'Tincture'
                : item.uniqueBase.refName,
      (item.sockets?.linked) ? `${item.sockets.linked}L` : null
    ])
  }
}

function variant (props: Array<string | null>): string | undefined {
  props = props.filter(p => p != null)
  if (!props.length) return undefined
  return props.join(', ')
}

const GRAND_SPECTRUM = {
  'Endurance': '+# to Minimum Endurance Charges',
  'Frenzy': '+# to Minimum Frenzy Charges',
  'Power': '+# to Minimum Power Charges',
  'Life': '#% increased Maximum Life',
  'Critical Strike Chance': '#% increased Critical Strike Chance',
  'Minion Critical Strike Multiplier': 'Minions have +#% to Critical Strike Multiplier',
  'Elemental Damage': '#% increased Elemental Damage',
  'Elemental Resistances': '+#% to all Elemental Resistances',
  'Avoid Elemental Ailments': '#% chance to Avoid Elemental Ailments'
}

function getUniqueVariant (item: ParsedItem) {
  function hasStat (item: ParsedItem, stat: string) {
    return item.statsByType.some(m => m.stat.ref === stat)
  }

  const uniqueName = item.info.refName

  if (uniqueName === 'Vessel of Vinktar') {
    if (hasStat(item, 'Adds # to # Lightning Damage to Attacks during Flask effect')) {
      return 'Added Attacks'
    } else if (hasStat(item, 'Adds # to # Lightning Damage to Spells during Flask effect')) {
      return 'Added Spells'
    } else if (hasStat(item, 'Damage Penetrates #% Lightning Resistance during Flask effect')) {
      return 'Penetration'
    } else if (hasStat(item, '#% of Physical Damage Converted to Lightning during Flask effect')) {
      return 'Conversion'
    }
  } else if (uniqueName === "Atziri's Splendour") {
    if (hasStat(item, '#% increased Armour, Evasion and Energy Shield')) {
      return 'Armour/Evasion/ES'
    } else if (hasStat(item, '#% increased Evasion and Energy Shield') && hasStat(item, '+# to maximum Energy Shield')) {
      return 'Evasion/ES'
    } else if (hasStat(item, '#% increased Evasion and Energy Shield') && hasStat(item, '+# to maximum Life')) {
      return 'Evasion/ES/Life'
    } else if (hasStat(item, '#% increased Armour and Energy Shield') && hasStat(item, '+# to maximum Energy Shield')) {
      return 'Armour/ES'
    } else if (hasStat(item, '#% increased Armour and Energy Shield') && hasStat(item, '+# to maximum Life')) {
      return 'Armour/ES/Life'
    } else if (hasStat(item, '#% increased Armour and Evasion') && hasStat(item, '+# to maximum Life')) {
      return 'Armour/Evasion'
    } else if (hasStat(item, '+# to maximum Energy Shield') && hasStat(item, '#% increased Energy Shield')) {
      return 'ES'
    } else if (hasStat(item, '#% increased Evasion Rating') && hasStat(item, '+# to maximum Life')) {
      return 'Evasion'
    } else if (hasStat(item, '#% increased Armour') && hasStat(item, '+# to maximum Life')) {
      return 'Armour'
    }
  } else if (uniqueName === 'Bubonic Trail' || uniqueName === 'Lightpoacher' || uniqueName === 'Shroud of the Lightless' || uniqueName === 'Tombfist') {
    const sockets = item.statsByType.find(m => m.type === 'explicit' && m.stat.ref === 'Has # Abyssal Sockets')!
    const roll = sockets.sources[0].contributes!.value
    if (roll === 2) {
      return '2 Jewels'
    } else if (roll === 1) {
      return '1 Jewel'
    }
  } else if (uniqueName === "Volkuur's Guidance") {
    if (hasStat(item, 'Adds # to # Cold Damage to Spells and Attacks')) {
      return 'Cold'
    } else if (hasStat(item, 'Adds # to # Fire Damage to Spells and Attacks')) {
      return 'Fire'
    } else if (hasStat(item, 'Adds # to # Lightning Damage to Spells and Attacks')) {
      return 'Lightning'
    }
  } else if (uniqueName === "Yriel's Fostering") {
    if (hasStat(item, 'Projectiles from Attacks have #% chance to Maim on Hit while\nyou have a Bestial Minion')) {
      return 'Maim'
    } else if (hasStat(item, 'Projectiles from Attacks have #% chance to Poison on Hit while\nyou have a Bestial Minion')) {
      return 'Poison'
    } else if (hasStat(item, 'Projectiles from Attacks have #% chance to inflict Bleeding on Hit while\nyou have a Bestial Minion')) {
      return 'Bleeding'
    }
  } else if (uniqueName === "Doryani's Invitation") {
    if (hasStat(item, '#% increased Global Physical Damage')) {
      return 'Physical'
    } else if (hasStat(item, '#% increased Fire Damage')) {
      return 'Fire'
    } else if (hasStat(item, '#% increased Cold Damage')) {
      return 'Cold'
    } else if (hasStat(item, '#% increased Lightning Damage')) {
      return 'Lightning'
    }
  } else if (uniqueName === 'Impresence') {
    if (hasStat(item, 'Adds # to # Cold Damage')) {
      return 'Cold'
    } else if (hasStat(item, 'Adds # to # Chaos Damage')) {
      return 'Chaos'
    } else if (hasStat(item, 'Adds # to # Fire Damage')) {
      return 'Fire'
    } else if (hasStat(item, 'Adds # to # Lightning Damage')) {
      return 'Lightning'
    } else if (hasStat(item, 'Adds # to # Physical Damage')) {
      return 'Physical'
    }
  } else if (uniqueName === 'Voices') {
    const passives = item.statsByType.find(m => m.stat.ref === 'Adds # Small Passive Skills which grant nothing')!
    const roll = passives.sources[0].contributes!.value
    if (roll === 7) {
      return '7 passives'
    } else if (roll === 5) {
      return '5 passives'
    } else if (roll === 3) {
      return '3 passives'
    }
  } else if (uniqueName === 'The First Crest') {
    if (hasStat(item, 'Aureus Coins are converted to Experience upon defeating the Herald of the Scourge')) {
      return 'Experience'
    } else if (hasStat(item, 'Aureus Coins are converted to Relics upon defeating the Herald of the Scourge')) {
      return 'Relics'
    } else if (hasStat(item, 'Aureus Coins are converted to Tainted Currency upon defeating the Herald of the Scourge')) {
      return 'Tainted Currency'
    }
  // Exile Lens: from here on
  } else if (uniqueName === 'Mageblood') {
    const flasks = item.statsByType.find(m => m.stat.ref === 'Leftmost # Magic Utility Flask constantly applies its Flask Effect to you')
    if (flasks) return `${flasks.sources[0].contributes!.value} Flasks`
  } else if (uniqueName === "Ralakesh's Impatience") {
    return ['Endurance', 'Frenzy', 'Power'].find(charge =>
      hasStat(item, `Count as having maximum number of ${charge} Charges`)) ?? null
  } else if (uniqueName === 'Grand Spectrum') {
    return Object.entries(GRAND_SPECTRUM).find(([, stat]) =>
      hasStat(item, `${stat} per Grand Spectrum`))?.[0] ?? null
  }
  return null
}

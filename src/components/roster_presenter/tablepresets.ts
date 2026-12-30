import { ITablePreset } from './model';

export const CREW_TABLE_PRESETS: ITablePreset[] = [
	{	/* Toplines */
		preset: 'toplines',
		image: `${process.env.VITE_ASSETS_URL}/atlas/starfleet_icon.png`,
		columns: [
			'max_rarity',
			'_skillset',
			'ranks.scores.overall',
			'cab_ov',
			'ranks.voyRank',
			'ranks.gauntletRank',
			'ranks.scores.ship.overall',
			'quipment_grade',
			'collections.length',
			'unique_polestar_combos.length',
			'date_added'
		]
	},
	{	/* Core / Shuttle Skills */
		preset: 'core',
		image: '/media/shuttle_icon.png',
		columns: [
			'max_rarity',
			'ranks.shuttleRank',
			'ranks.scores.shuttle',
			'ranks.scores.shuttle_plus',
			'_skillsum:core',
			'__skillslots',
			'__skills:core',
			'__skillpairs:core',
			'__skillpairs:shuttle'
		]
	},
	{	/* Proficiency / Gauntlet Skills */
		preset: 'proficiency',
		image: '/media/gauntlet.png',
		columns: [
			'max_rarity',
			'ranks.gauntletRank',
			'ranks.scores.gauntlet',
			'ranks.scores.gauntlet_plus',
			'_skillsum:min',
			'_skillsum:max',
			'_skillsum:avg',
			'__skillslots:min',
			'__skillslots:max',
			'__skillslots:avg',
			'__skillproficiency',
			'__skillpairs:avg'
		]
	},
	{	/* Voyage Skills */
		preset: 'voyage',
		image: '/media/voyage.png',
		columns: [
			'max_rarity',
			'ranks.voyRank',
			'ranks.scores.voyage',
			'ranks.scores.voyage_plus',
			'_skillsum:voyage',
			'__skillslots:voyage',
			'antimatter_bonus',
			'__skills:voyage',
			'__skillpairs:voyage'
		]
	},
	{	/* Ship Abilities */
		preset: 'ship',
		image: '/media/ship_icon.png',
		columns: [
			'max_rarity',
			'ranks.scores.ship.overall',
			'ranks.scores.ship.arena',
			'ranks.scores.ship.fbb',
			'ranks.scores.ship.bosses.borgcube_fbb_boss_ship',
			'ranks.scores.ship.bosses.doomsday_machine_ship',
			'action.bonus_type',
			'action.bonus_amount',
			'action.penalty.type',
			'action.initial_cooldown',
			'action.cycle_time',
			'action.cooldown',
			'action.duration',
			'action.limit',
			'action.ability.amount',
			'action.ability.condition',
			'action.charge_phases.length',
			'ship_battle.accuracy',
			'ship_battle.crit_bonus',
			'ship_battle.crit_chance',
			'ship_battle.evasion'
		]
	},
	{	/* Traits and Collections */
		preset: 'traits',
		image: '/media/vault.png',
		columns: [
			'max_rarity',
			'markup.variant_traits',
			'_series_traits',
			'traits_hidden',
			'traits',
			'collections'
		]
	},
	{	/* Retrieval and Build */
		preset: 'retrieval',
		image: '/media/retrieval.png',
		columns: [
			'max_rarity',
			'unique_polestar_combos.length',
			'unique_polestar_combos_later',
			'markup.retrieval.minimum.price',
			'factionOnlyTotal',
			'totalChronCost',
			'craftCost'
		]
	},
	{	/* Ranking and Scoring */
		preset: 'rankings',
		image: '/media/crew_icon.png',
		columns: [
			'max_rarity',
			'ranks.scores.overall',
			'cab_ov',
			'ranks.scores.rarity_overall',
			'ranks.scores.voyage',
			'ranks.scores.voyage_plus',
			'ranks.scores.shuttle',
			'ranks.scores.shuttle_plus',
			'ranks.scores.gauntlet',
			'ranks.scores.gauntlet_plus',
			'ranks.scores.greatness',
			'ranks.scores.donut',
			'ranks.scores.crit',
			'ranks.scores.ship.overall',
			'ranks.scores.quipment',
			'ranks.scores.collections',
			'ranks.scores.trait',
			'ranks.scores.main_cast',
			'ranks.scores.variant',
			'ranks.scores.potential_cols',
			'ranks.scores.skill_positions',
			'ranks.scores.skill_rarity',
			'ranks.scores.am_seating',
			'ranks.scores.primary_rarity',
			'ranks.scores.tertiary_rarity',
			'ranks.scores.velocity',
			'ranks.scores.sko_absolute',
			'ranks.scores.sko_ambivalent',
			'ranks.scores.adv_crit'
		]
	}
];

export const MISC_COLUMNS: string[] = [
	'archetype_id',
	'flavor',
	'short_name',
	'symbol',
	'__skills'
];

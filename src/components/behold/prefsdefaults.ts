import { IStoredData, IStoredPrefs } from '../../model/storage';

export const DEFAULT_COLUMNS: string[] = [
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
];

export const DEFAULT_USER_DATA: IStoredData = {

};

export const DEFAULT_USER_PREFS: IStoredPrefs = {
	behold: {
		layout: 'classic',
		tableColumns: DEFAULT_COLUMNS
	}
};

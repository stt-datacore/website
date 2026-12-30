import { IDefinedSchemas } from '../model';

import { BasicSchemas } from './basics';
import { CollectionSchemas } from './collections';
import { RankSchemas } from './ranks';
import { RetrievalSchemas } from './retrieval';
import { ShipSchemas } from './ship';
import { SkillSchemas } from './skills';
import { StickySchemas } from './sticky';
import { TraitSchemas } from './traits';

export function getAllSchemas(types: string[] = []): IDefinedSchemas {
	const defined: IDefinedSchemas[] = [
		BasicSchemas,
		CollectionSchemas,
		RankSchemas,
		RetrievalSchemas,
		ShipSchemas,
		SkillSchemas,
		StickySchemas,
		TraitSchemas
	];
	const mergeSchemas = (schema: string) => {
		return defined.reduce((prev, curr) =>
			curr[schema] ? {...prev, ...curr[schema]} : prev, {}
		);
	};
	const definedSchemas: IDefinedSchemas = {};
	['columns', 'sorts', 'filters', 'controls'].forEach(type => {
		if (types.includes(type) || types.length === 0) {
			definedSchemas[type] = mergeSchemas(type);
		}
	});
	return definedSchemas;
}

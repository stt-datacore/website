import React from 'react';
import {
	Label
} from 'semantic-ui-react';

import { CrewMember } from '../../../model/crew';
import { GlobalContext } from '../../../context/globalcontext';
import { crewVariantIgnore, getVariantTraits } from '../../../utils/crewutils';

import CONFIG from '../../CONFIG';

import { crewMatchesVariantFilter, getCrewVariantMap, VariantFilter } from '../../dataset_presenters/options/variantfilter';

import { TMarkupMethod, IColumnSchemas, ISortFieldSchemas, IDefinedSchemas, IFilterSchemas, IControlSchemas, ISchemaContext } from '../model';
import { sortCrewByTiebreaker } from '../utils';

interface IVariantMap {
	[trait: string]: string;
}

const TraitColumns: IColumnSchemas = {
	/* Hidden Traits */
	'traits_hidden': (context) => {
		const { id, t } = context;
		const title: string = 'Hidden Traits';
		return {
			id,
			title,
			align: 'center',
			sortField: { id: 'traits_hidden.length', title, firstSort: 'descending' },
			renderCell: (datum) => {
				return (
					<Label.Group style={{ gap: '.5em' }}>
						{(datum as CrewMember).traits_hidden.map(trait => (
							<Label key={trait}>
								{trait}
							</Label>
						))}
					</Label.Group>
				);
			}
		};
	},
	/* Hidden Traits [Count] */
	'traits_hidden.length': (context) => {
		const { id, t } = context;
		const title: string = 'Hidden Traits';
		return {
			id,
			title,
			align: 'center',
			sortField: { id: 'traits_hidden.length', title, firstSort: 'descending' }
		};
	},
	/* Named Traits */
	'traits': (context) => {
		const { id, t } = context;
		const title: string = 'Named Traits';
		return {
			id,
			title,
			align: 'center',
			sortField: { id: 'traits.length', title, firstSort: 'descending' },
			renderCell: (datum) => {
				return (
					<NamedTraits
						traits={(datum as CrewMember).traits.sort((a, b) => a.localeCompare(b))}
					/>
				);
			}
		};
	},
	/* Named Traits [Count] */
	'traits.length': (context) => {
		const { id, t } = context;
		const title: string = 'Named Traits';
		return {
			id,
			title,
			align: 'center',
			sortField: { id, title, firstSort: 'descending' }
		};
	},
	/* Series */
	'_series_traits': (context) => {
		const { id, t } = context;
		const title: string = 'Series';
		const sortId: string = `_sort:${id}`;
		return {
			id,
			title,
			align: 'center',
			sortField: TraitSorts[sortId]({...context, id: sortId}),
			renderCell: (datum) => {
				const traits: string[] = getSeriesTraits(datum as CrewMember).sort(sortSeriesTraits);
				return <NamedTraits traits={traits} />;
			}
		};
	},
	/* Variants */
	'markup.variant_traits': (context) => {
		const { id, t, f, setF } = context;
		const title: string = 'Variants';
		const sortId: string = `_sort:${id}`;
		return {
			id,
			title,
			align: 'center',
			sortField: TraitSorts[sortId]({...context, id: sortId}),
			renderCell: (datum) => (
				<Variants
					crew={datum as CrewMember}
					filter={f.variant}
					setFilter={(filter: string) => setF({...f, variant: filter})}
				/>
			),
			demands: [
				{ id, onDemand: DemandVariants }
			]
		};
	}
};

const TraitSorts: ISortFieldSchemas = {
	/* Series */
	'_sort:_series_traits': (context) => {
		const { id, t } = context;
		return {
			id,
			title: 'Series',
			customSort: (a, b, sortDirection) => {
				const aTraits: string[] = getSeriesTraits(a as CrewMember);
				const bTraits: string[] = getSeriesTraits(b as CrewMember);
				if (aTraits.length === bTraits.length) {
					if (aTraits.length === 0 && bTraits.length === 0)
						return sortCrewByTiebreaker(a as CrewMember, b as CrewMember);
					else if (aTraits.length === 0)
						return -1;
					else if (bTraits.length === 0)
						return 1;
					const aIndex: number = CONFIG.SERIES.indexOf(aTraits[0]);
					const bIndex: number = CONFIG.SERIES.indexOf(bTraits[0]);
					if (aIndex === bIndex)
						return sortCrewByTiebreaker(a as CrewMember, b as CrewMember);
					if (sortDirection === 'descending')
						return bIndex - aIndex;
					return aIndex - bIndex;
				}
				if (sortDirection === 'descending')
					return bTraits.length - aTraits.length;
				return aTraits.length - bTraits.length;
			}
		}
	},
	/* Variants */
	'_sort:markup.variant_traits': (context) => {
		const { id, t } = context;
		return {
			id,
			title: 'Variants',
			customSort: (a, b, sortDirection) => {
				const aCrew: CrewMember = a as CrewMember;
				const bCrew: CrewMember = b as CrewMember;
				const aVariants = aCrew.markup?.variants ?? {};
				const bVariants = bCrew.markup?.variants ?? {};
				const aTraits: string[] = Object.keys(aVariants);
				const bTraits: string[] = Object.keys(bVariants);
				if (aTraits.length === 0 && bTraits.length === 0)
					return sortCrewByTiebreaker(aCrew, bCrew);
				else if (aTraits.length !== bTraits.length) {
					if (sortDirection === 'descending')
						return bTraits.length - aTraits.length;
					return aTraits.length - bTraits.length;
				}
				const aFirst: string = aTraits.sort((a, b) => aVariants[a].localeCompare(bVariants[b]))[0];
				const bFirst: string = bTraits.sort((a, b) => bVariants[b].localeCompare(aVariants[a]))[0];
				if (aFirst === bFirst)
					return sortCrewByTiebreaker(aCrew, bCrew);
				if (sortDirection === 'descending')
					return bFirst.localeCompare(aFirst);
				return aFirst.localeCompare(bFirst);
			}
		};
	}
};

const TraitFilters: IFilterSchemas = {
	'variant': (context) => {
		const { id } = context;
		return {
			id,
			crewMatches: (crew, filters) => crewMatchesVariantFilter(crew, filters.variant ?? ''),
			control: 'variants_dropdown'
		};
	}
};

const TraitControls: IControlSchemas = {
	'variants_dropdown': (context) => {
		const { id, t } = context;
		const title: string = 'Variants';
		return {
			id,
			title,
			renderControl: (filters, setFilters) => {
				return (
					<VariantFilter
						value={filters.variant ?? ''}
						setValue={(variant) => setFilters({ variant })}
					/>
				);
			}
		};
	}
};

export const TraitSchemas: IDefinedSchemas = {
	columns: TraitColumns,
	sorts: TraitSorts,
	filters: TraitFilters,
	controls: TraitControls
};

const DemandVariants = (context: ISchemaContext): Promise<TMarkupMethod> => {
	const { g } = context;
	return new Promise<TMarkupMethod>(resolve => {
		const variantMap: IVariantMap = getCrewVariantMap(g.core.crew);
		resolve(crew => markUpCrew(crew, variantMap));
	});

	function markUpCrew(crew: CrewMember, variantMap: IVariantMap): void {
		const traits: string[] = crewVariantIgnore.includes(crew.symbol) ? [] : getVariantTraits(crew.traits_hidden);
		const variants: { [key: string]: string } = {};
		traits.forEach(trait => {
			variants[trait] = variantMap[trait];
		});
		crew.markup = {...crew.markup, variants};
	}
};

type NamedTraitsProps = {
	traits: string[];
};

const NamedTraits = (props: NamedTraitsProps) => {
	const globalContext = React.useContext(GlobalContext);
	const { TRAIT_NAMES } = globalContext.localized;
	const { traits } = props;
	return (
		<Label.Group style={{ gap: '.5em' }}>
			{traits.map(trait => (
				<Label key={trait} style={{ whiteSpace: 'nowrap' }}>
					{TRAIT_NAMES[trait]}
				</Label>
			))}
		</Label.Group>
	);
};

type VariantsProps = {
	crew: CrewMember;
	filter: string | undefined;
	setFilter: (filter: string) => void;
};

const Variants = (props: VariantsProps) => {
	const { crew, filter, setFilter } = props;
	if (!crew.markup || !crew.markup.variants) return <></>;

	const variants: { [key: string]: string } = crew.markup.variants;
	const sortedTraits: string[] = Object.keys(variants).sort((a, b) =>
		variants[a].localeCompare(variants[b])
	);

	return (
		<Label.Group style={{ gap: '.5em' }}>
			{sortedTraits.map(trait => renderLabel(trait))}
		</Label.Group>
	);

	function renderLabel(trait: string): React.ReactNode {
		const filterMatch: boolean = trait === filter;
		return (
			<Label key={trait}
				onClick={() => toggleFilter(trait)}
				color={filterMatch ? 'blue' : undefined}
				style={{ cursor: 'pointer' }}
			>
				{variants[trait]}
			</Label>
		);
	}

	function toggleFilter(trait: string): void {
		const filterMatch: boolean = trait === filter;
		setFilter(filterMatch ? '' : trait);
	}
};

function getSeriesTraits(crew: CrewMember): string[] {
	return crew.traits_hidden.filter(trait =>
		CONFIG.SERIES.includes(trait)
	);
}

function sortSeriesTraits(aTrait: string, bTrait: string): number {
	const aIndex: number = CONFIG.SERIES.indexOf(aTrait);
	const bIndex: number = CONFIG.SERIES.indexOf(bTrait);
	return aIndex - bIndex;
}

import React from 'react';
import {
	Dropdown,
	DropdownItemProps
} from 'semantic-ui-react';

import { CrewMember } from '../../../model/crew';
import { GlobalContext } from '../../../context/globalcontext';
import { crewVariantIgnore, getVariantTraits } from '../../../utils/crewutils';

interface IVariantMap {
	[trait: string]: string;
}

interface IVariantCounts {
	[key: string]: {
		ids: number[];
		shortnames: IShortNameCounts;
	};
}

interface IShortNameCounts {
	[key: string]: number[];
}

enum LoadState {
	Idle,
	Loading,
	Loaded
}

type VariantFilterProps = {
	value: string;
	setValue: (value: string) => void;
	ignoreSingleVariants?: boolean;
};

export const VariantFilter = (props: VariantFilterProps) => {
	const globalContext = React.useContext(GlobalContext);
	const { value, setValue } = props;

	const [loadState, setLoadState] = React.useState<LoadState>(LoadState.Idle);
	const [filterOptions, setFilterOptions] = React.useState<DropdownItemProps[]>([]);

	React.useEffect(() => {
		if (value !== '' && filterOptions.length === 0)
			initializeOptions();
	}, [value]);

	return (
		<Dropdown /* Filter by variant */
			placeholder='Filter by variant'
			control={Dropdown}
			search
			selection
			clearable
			options={filterOptions}
			value={value}
			onFocus={initializeOptions}
			onChange={(e, { value }) => setValue(value as string)}
		/>
	);

	function initializeOptions(): void {
		if (loadState === LoadState.Loading) return;
		setLoadState(LoadState.Loading);
		getOptions().then(options => {
			setFilterOptions(options);
			setLoadState(LoadState.Loaded);
		});
	}

	function getOptions(): Promise<DropdownItemProps[]> {
		return new Promise<DropdownItemProps[]>(resolve => {
			const options: DropdownItemProps[] = [
				{	/* Any variant */
					key: 'none',
					value: '',
					text: 'Any variant'
				}
			];
			const variantMap: IVariantMap = getCrewVariantMap(globalContext.core.crew, true);
			Object.keys(variantMap).sort((a, b) =>
				variantMap[a].localeCompare(variantMap[b])
			).forEach(trait => {
				options.push({
					key: trait,
					value: trait,
					text: variantMap[trait]
				});
			});
			resolve(options);
		});
	}
};

export function crewMatchesVariantFilter(crew: CrewMember, variantFilter: string): boolean {
	if (variantFilter === '') return true;
	return !crewVariantIgnore.includes(crew.symbol) && crew.traits_hidden.includes(variantFilter);
}

export function getCrewVariantMap(crewList: CrewMember[], ignoreSingleVariants: boolean = false): IVariantMap {
	const variantCounts: IVariantCounts = {};
	crewList.forEach(crew => {
		const traits: string[] = crewVariantIgnore.includes(crew.symbol) ? [] : getVariantTraits(crew.traits_hidden);
		traits.forEach(variant => {
			variantCounts[variant] ??= { ids: [], shortnames: {} };
			variantCounts[variant].ids.push(crew.id);
			variantCounts[variant].shortnames[crew.short_name] ??= [];
			variantCounts[variant].shortnames[crew.short_name].push(crew.id);
		});
	});
	const variantMap: IVariantMap = {};
	const usedNames: Set<string> = new Set<string>();
	// If multiple crew share the same short name, the crew with the most variants will get preference
	Object.keys(variantCounts).sort((a, b) =>
		variantCounts[b].ids.length - variantCounts[a].ids.length
	).forEach(trait => {
		// Optional: ignore crew with a single variant
		if (!ignoreSingleVariants || variantCounts[trait].ids.length > 1) {
			// Prefer the short name used most often by this crew
			const shortCounts: IShortNameCounts = variantCounts[trait].shortnames;
			const sortedShorts: string[] = Object.keys(shortCounts).sort((a, b) =>
				shortCounts[b].length - shortCounts[a].length
			).map(short => short);
			let bestName: string = '';
			for (let i = 0; i < sortedShorts.length; i++) {
				// Only use short name if no crew has claimed it yet
				const short: string = sortedShorts[i];
				if (bestName === '' && !usedNames.has(short)) {
					bestName = short;
					break;
				}
			}
			// If no best name is identified, use `[most used short name] (trait)`
			if (bestName === '') bestName = `${sortedShorts[0]} (${trait})`;
			usedNames.add(bestName);
			variantMap[trait] = bestName;
		}
	});
	return variantMap;
}

import React from 'react';
import {
	Label,
	Rating
} from 'semantic-ui-react';

import { CrewMember } from '../../../model/crew';
import { PlayerCrew } from '../../../model/player';
import { GlobalContext } from '../../../context/globalcontext';

type TRatingSize = 'mini' | 'tiny' | 'small' | 'large' | 'huge' | 'massive';

interface IOwnedCounts {
	total: number;
	fullyFused: number;
	highestNonFF: number;
};

type CrewOwnedRaritiesProps = {
	crew: CrewMember;
	label?: boolean;
};

export const CrewOwnedRarities = (props: CrewOwnedRaritiesProps) => {
	const globalContext = React.useContext(GlobalContext);
	const { playerData } = globalContext.player;
	const { crew } = props;

	if (!playerData) {
		return <RarityAsRating rarity={crew.max_rarity} size='large' />;
	}

	return <PlayerCrewRarity {...props} />;
};

const PlayerCrewRarity = (props: CrewOwnedRaritiesProps) => {
	const globalContext = React.useContext(GlobalContext);
	const { playerData } = globalContext.player;
	const { crew, label } = props;

	const ownedCounts = React.useMemo<IOwnedCounts>(() => {
		const ownedCounts: IOwnedCounts = {
			total: 0,
			fullyFused: 0,
			highestNonFF: 0
		};

		if (playerData) {
			const owned: PlayerCrew[] = playerData.player.character.crew.filter(mc => mc.symbol === crew.symbol);
			ownedCounts.total = owned.reduce((prev, curr) => prev + (curr.immortal > 0 ? curr.immortal : 1), 0);
			ownedCounts.fullyFused = owned.filter(mc => mc.rarity === crew.max_rarity).length;
			ownedCounts.highestNonFF = owned.filter(mc => mc.rarity !== crew.max_rarity)
				.reduce((prev, curr) => Math.max(curr.rarity, prev), 0);
		}

		return ownedCounts;
	}, [playerData]);

	if (ownedCounts.total === 0) {
		if (label) {
			return (
				<Label>
					Unowned <RarityAsRating rarity={crew.max_rarity} ownedRarity={0} size='small' />
				</Label>
			);
		}
		return (
			<React.Fragment>
				Unowned <RarityAsRating rarity={crew.max_rarity} ownedRarity={0} size='large' />
			</React.Fragment>
		);
	}

	if (label) {
		return (
			<Label>
				<CountSummary
					crew={crew}
					ownedCounts={ownedCounts}
					size='small'
				/>
			</Label>
		);
	}

	return (
		<CountSummary
			crew={crew}
			ownedCounts={ownedCounts}
			size='large'
		/>
	);
};

type CountSummaryProps = {
	crew: CrewMember;
	ownedCounts: IOwnedCounts;
	size: TRatingSize;
};

const CountSummary = (props: CountSummaryProps) => {
	const { crew, ownedCounts, size } = props;
	if (ownedCounts.fullyFused > 0 && ownedCounts.highestNonFF === 0) {
		return (
			<React.Fragment>
				{ownedCounts.fullyFused > 1 && <>{ownedCounts.fullyFused}{` `}</>}
				Owned <RarityAsRating rarity={crew.max_rarity} ownedRarity={crew.max_rarity} size={size} />
			</React.Fragment>
		);
	}
	return (
		<React.Fragment>
			Owned <RarityAsRating rarity={crew.max_rarity} ownedRarity={ownedCounts.highestNonFF} size={size} />
			{(ownedCounts.total > 1 || ownedCounts.fullyFused > 0) && (
				<React.Fragment>
					<br/>({ownedCounts.total} owned
					{ownedCounts.fullyFused > 0 && (
						<React.Fragment>
							, {ownedCounts.fullyFused} already <RarityAsRating rarity={crew.max_rarity} ownedRarity={crew.max_rarity} size={size} />
						</React.Fragment>
					)})
				</React.Fragment>
			)}
		</React.Fragment>
	);
};

type RarityAsRatingProps = {
	rarity: number;
	ownedRarity?: number;
	size?: TRatingSize;
};

const RarityAsRating = (props: RarityAsRatingProps) => {
	const { rarity, ownedRarity, size } = props;
	return (
		<Rating
			maxRating={rarity}
			rating={ownedRarity ?? rarity}
			icon='star'
			size={size}
			disabled
		/>
	);
};
